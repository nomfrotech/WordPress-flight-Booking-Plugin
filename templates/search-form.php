<section class="wfbp-booking wfbp-booking--<?php echo esc_attr($layout ?? 'horizontal'); ?>" data-wfbp-app data-default-trip-type="<?php echo esc_attr($tripType ?? 'oneway'); ?>">
  <?php if (! empty($showHeader)) : ?>
  <div class="wfbp-booking__head">
    <span class="wfbp-eyebrow"><?php esc_html_e('Duffel powered booking engine', 'wfbp'); ?></span>
    <h2><?php esc_html_e('Search and book flights', 'wfbp'); ?></h2>
    <p><?php esc_html_e('Compare live offers, collect traveler details, create Duffel orders, and hand off to your configured payment provider.', 'wfbp'); ?></p>
  </div>
  <?php endif; ?>

  <form class="wfbp-search-card" data-wfbp-form autocomplete="off">
    <div class="wfbp-trip-tabs" role="radiogroup" aria-label="<?php esc_attr_e('Trip type', 'wfbp'); ?>">
      <label><input type="radio" name="trip_type" value="oneway" <?php checked(($tripType ?? 'oneway'), 'oneway'); ?>> <?php esc_html_e('One way', 'wfbp'); ?></label>
      <label><input type="radio" name="trip_type" value="roundtrip" <?php checked(($tripType ?? 'oneway'), 'roundtrip'); ?>> <?php esc_html_e('Round trip', 'wfbp'); ?></label>
    </div>

    <div class="wfbp-grid">
      <label class="wfbp-field"><?php esc_html_e('From', 'wfbp'); ?>
        <input type="text" name="origin" data-airport-input="origin" placeholder="<?php esc_attr_e('City or airport e.g. LOS', 'wfbp'); ?>" required />
        <div class="wfbp-suggest" data-airport-list="origin"></div>
      </label>

      <label class="wfbp-field"><?php esc_html_e('To', 'wfbp'); ?>
        <input type="text" name="destination" data-airport-input="destination" placeholder="<?php esc_attr_e('City or airport e.g. LHR', 'wfbp'); ?>" required />
        <div class="wfbp-suggest" data-airport-list="destination"></div>
      </label>

      <label class="wfbp-field"><?php esc_html_e('Departure', 'wfbp'); ?>
        <input type="date" name="departure_date" required />
      </label>

      <label class="wfbp-field" data-return-field><?php esc_html_e('Return', 'wfbp'); ?>
        <input type="date" name="return_date" />
      </label>

      <label class="wfbp-field"><?php esc_html_e('Adults', 'wfbp'); ?>
        <input type="number" min="1" max="9" name="adults" value="1" required />
      </label>

      <label class="wfbp-field"><?php esc_html_e('Children', 'wfbp'); ?>
        <input type="number" min="0" max="8" name="children" value="0" />
      </label>

      <label class="wfbp-field"><?php esc_html_e('Cabin Class', 'wfbp'); ?>
        <select name="cabin_class">
          <option value="economy"><?php esc_html_e('Economy', 'wfbp'); ?></option>
          <option value="premium_economy"><?php esc_html_e('Premium Economy', 'wfbp'); ?></option>
          <option value="business"><?php esc_html_e('Business', 'wfbp'); ?></option>
          <option value="first"><?php esc_html_e('First', 'wfbp'); ?></option>
        </select>
      </label>
    </div>

    <div class="wfbp-actions">
      <button type="submit" class="wfbp-btn-primary"><?php esc_html_e('Search Live Flights', 'wfbp'); ?></button>
      <span class="wfbp-secure-note"><?php esc_html_e('Live availability and pricing from Duffel.', 'wfbp'); ?></span>
    </div>
  </form>

  <div class="wfbp-status" data-wfbp-status aria-live="polite"></div>
  <div class="wfbp-results" data-wfbp-results></div>
  <div class="wfbp-traveler" data-wfbp-traveler hidden></div>

  <?php include WFBP_PATH . 'templates/partials/offer-card.php'; ?>
  <?php include WFBP_PATH . 'templates/partials/traveler-form.php'; ?>
</section>
