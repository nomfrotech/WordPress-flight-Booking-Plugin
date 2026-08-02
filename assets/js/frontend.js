(() => {
  if (typeof wfbpConfig === 'undefined') return;

  const globalCurrencySelect = document.querySelector('[data-wfbp-global-currency]');
  const currencyStoreKey = 'wfbp_selected_currency';

  const currencies = Object.keys(wfbpConfig.currency.rates || {});
  const currentCurrency = () => localStorage.getItem(currencyStoreKey) || wfbpConfig.currency.display;

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));

  function initCurrencySwitcher() {
    if (!globalCurrencySelect) return;

    currencies.forEach((currency) => {
      const option = document.createElement('option');
      option.value = currency;
      option.textContent = currency;
      option.selected = currency === currentCurrency();
      globalCurrencySelect.appendChild(option);
    });

    globalCurrencySelect.addEventListener('change', () => {
      localStorage.setItem(currencyStoreKey, globalCurrencySelect.value);
      window.dispatchEvent(new CustomEvent('wfbp:currencyChanged', { detail: globalCurrencySelect.value }));
    });
  }

  async function request(path, method = 'GET', body) {
    try {
      const response = await fetch(`${wfbpConfig.restBase}${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'X-WP-Nonce': wfbpConfig.nonce,
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      const json = await response.json().catch(() => ({}));
      if (!response.ok && !json.error) json.error = response.statusText || 'Request failed.';
      return json;
    } catch (error) {
      return { error: error?.message || 'Network request failed.' };
    }
  }

  function renderTemplate(scope, id, values, rawKeys = []) {
    const el = scope.querySelector(id);
    if (!el) return '';
    let html = el.innerHTML;
    Object.entries(values).forEach(([key, value]) => {
      const shouldEscape = !rawKeys.includes(key);
      html = html.replaceAll(`{{${key}}}`, shouldEscape ? escapeHtml(value) : String(value));
    });
    return html;
  }

  function formatConverted(eur, currency) {
    const rate = wfbpConfig.currency.rates[currency] || 1;
    return (eur * rate).toFixed(2);
  }

  function mountAutocomplete(input, list) {
    let timer;

    input.addEventListener('focus', () => {
      if (!input.value) {
        list.innerHTML = `<div class="wfbp-suggest__hint">${wfbpConfig.i18n.airportHint}</div>`;
      }
    });

    input.addEventListener('input', () => {
      clearTimeout(timer);
      const keyword = input.value.trim();
      if (keyword.length < 2) {
        list.innerHTML = '';
        return;
      }

      timer = setTimeout(async () => {
        const json = await request(`/airports?q=${encodeURIComponent(keyword)}`);
        const items = Array.isArray(json.data) ? json.data : [];

        if (!items.length) {
          list.innerHTML = '<div class="wfbp-suggest__hint">No airports found.</div>';
          return;
        }

        list.innerHTML = items
          .map((airport) => {
            const code = escapeHtml(airport.iata_code || airport.id || '');
            const city = escapeHtml(airport.city_name || '');
            const name = escapeHtml(airport.name || '');
            const country = escapeHtml(airport.country_name || '');
            return `<button type="button" class="wfbp-suggest__item" data-iata="${code}"><strong>${code}</strong> ${city} - ${name}<small>${country}</small></button>`;
          })
          .join('');
      }, 200);
    });

    list.addEventListener('click', (event) => {
      const target = event.target.closest('[data-iata]');
      if (!target) return;
      input.value = target.getAttribute('data-iata');
      list.innerHTML = '';
    });

    document.addEventListener('click', (event) => {
      if (!event.target.closest('.wfbp-field')) {
        list.innerHTML = '';
      }
    });
  }

  function mountSearchFlow(app) {
    const form = app.querySelector('[data-wfbp-form]');
    const results = app.querySelector('[data-wfbp-results]');
    const travelerBox = app.querySelector('[data-wfbp-traveler]');
    const status = app.querySelector('[data-wfbp-status]');
    const returnField = app.querySelector('[data-return-field]');

    if (!form || !results || !travelerBox) return;

    const syncTripType = () => {
      const tripType = form.querySelector('[name="trip_type"]:checked')?.value || 'oneway';
      if (returnField) returnField.hidden = tripType !== 'roundtrip';
      const returnInput = form.querySelector('[name="return_date"]');
      if (returnInput) returnInput.required = tripType === 'roundtrip';
    };
    form.querySelectorAll('[name="trip_type"]').forEach((el) => el.addEventListener('change', syncTripType));
    syncTripType();

    app.querySelectorAll('[data-airport-input]').forEach((input) => {
      const key = input.getAttribute('data-airport-input');
      const list = app.querySelector(`[data-airport-list="${key}"]`);
      if (list) mountAutocomplete(input, list);
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const values = Object.fromEntries(new FormData(form).entries());
      const adults = Math.min(Math.max(parseInt(values.adults, 10) || 1, 1), 9);
      const children = Math.min(Math.max(parseInt(values.children, 10) || 0, 0), 8);
      const slices = [{ origin: values.origin, destination: values.destination, departure_date: values.departure_date }];
      if (values.trip_type === 'roundtrip' && values.return_date) {
        slices.push({ origin: values.destination, destination: values.origin, departure_date: values.return_date });
      }

      const offerRequestPayload = {
        data: {
          slices,
          passengers: [
            ...Array.from({ length: adults }, () => ({ type: 'adult' })),
            ...Array.from({ length: children }, () => ({ type: 'child' })),
          ],
          cabin_class: values.cabin_class,
        },
      };

      status.innerHTML = `<div class="wfbp-alert wfbp-alert--info">${escapeHtml(wfbpConfig.i18n.loading)}</div>`;
      results.innerHTML = '';
      travelerBox.hidden = true;
      travelerBox.innerHTML = '';

      const response = await request('/offers', 'POST', offerRequestPayload);
      if (response.error) {
        status.innerHTML = `<div class="wfbp-alert">${escapeHtml(response.error)}</div>`;
        return;
      }

      const offers = Array.isArray(response?.offers) ? response.offers : [];

      if (!offers.length) {
        status.innerHTML = `<div class="wfbp-alert">${escapeHtml(wfbpConfig.i18n.noOffers)}</div>`;
        return;
      }

      status.innerHTML = '';
      const currency = currentCurrency();
      results.innerHTML = offers.slice(0, 8).map((offer) => {
        const eur = parseFloat(offer.total_amount || '0');
        const airline = offer?.owner?.name || 'Airline';

        return renderTemplate(app, '#wfbp-offer-card-template', {
          airline,
          trip: slices.length > 1 ? `${values.origin} ↔ ${values.destination}` : `${values.origin} → ${values.destination}`,
          stops: offer.slices?.map((slice) => `${slice.origin?.iata_code || ''}-${slice.destination?.iata_code || ''}`).join(' / ') || '',
          currency,
          converted: formatConverted(eur, currency),
          eur: eur.toFixed(2),
          offer_id: offer.id,
          total_eur: eur.toFixed(2),
        });
      }).join('');
    });

    results.addEventListener('click', (event) => {
      const trigger = event.target.closest('[data-select-offer]');
      if (!trigger) return;

      const offerId = trigger.getAttribute('data-select-offer');
      const totalEur = parseFloat(trigger.getAttribute('data-total-eur') || '0');
      const providersHtml = Object.entries(wfbpConfig.providers)
        .filter(([, cfg]) => cfg.enabled)
        .map(([provider]) => `<option value="${escapeHtml(provider)}">${escapeHtml(provider.replace('_', ' ').toUpperCase())}</option>`)
        .join('');

      travelerBox.hidden = false;
      travelerBox.innerHTML = renderTemplate(app, '#wfbp-traveler-template', { providers: providersHtml }, ['providers']);

      const checkoutForm = travelerBox.querySelector('[data-wfbp-checkout]');
      checkoutForm.addEventListener('submit', async (submitEvent) => {
        submitEvent.preventDefault();
        const traveler = Object.fromEntries(new FormData(checkoutForm).entries());

        if (traveler.password !== traveler.password_confirm) {
          alert(wfbpConfig.i18n.passwordMismatch);
          return;
        }

        const customerResponse = await request('/customers', 'POST', {
          first_name: traveler.first_name,
          last_name: traveler.last_name,
          email: traveler.email,
          password: traveler.password,
        });

        if (customerResponse.error) {
          alert(customerResponse.error);
          return;
        }

        const orderResponse = await request('/orders', 'POST', {
          order: {
            type: 'instant',
            selected_offers: [offerId],
            passengers: [{
              type: 'adult',
              family_name: traveler.last_name,
              given_name: traveler.first_name,
              email: traveler.email,
              phone_number: traveler.phone,
            }],
          },
        });

        if (!orderResponse.order) {
          alert(orderResponse.error || 'Order could not be created.');
          return;
        }

        const localOrderId = orderResponse.order.meta?.local_order_id || 0;
        const checkoutResponse = await request('/checkout', 'POST', {
          local_order_id: localOrderId,
          total_eur: totalEur,
          provider: traveler.provider,
          currency: currentCurrency(),
        });

        if (checkoutResponse.error) {
          alert(checkoutResponse.error);
          return;
        }

        const checkout = checkoutResponse.checkout;
        if (checkout.provider === 'bank_transfer') {
          travelerBox.insertAdjacentHTML('beforeend', `<div class="wfbp-bank-box"><h4>Bank Transfer Instructions</h4><p>${escapeHtml(checkout.instructions)}</p><p><strong>Reference:</strong> ${escapeHtml(checkout.reference)}</p></div>`);
          return;
        }

        window.location.href = checkout.checkout_url;
      }, { once: true });
    });
  }

  initCurrencySwitcher();
  document.querySelectorAll('[data-wfbp-app]').forEach(mountSearchFlow);
})();
