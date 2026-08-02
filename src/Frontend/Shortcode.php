<?php

declare(strict_types=1);

namespace WFBP\Frontend;

final class Shortcode
{
    public function register(): void
    {
        add_shortcode('wfbp_search', [$this, 'renderSearch']);
        add_shortcode('wfbp_checkout', [$this, 'renderSearch']);
        add_shortcode('wfbp_currency_switcher', [$this, 'renderCurrencySwitcher']);
    }

    /**
     * @param array<string,mixed> $atts
     */
    public function renderSearch(array $atts = []): string
    {
        $atts = shortcode_atts(
            [
                'layout' => 'horizontal',
                'trip_type' => 'oneway',
                'show_header' => 'yes',
            ],
            $atts,
            'wfbp_search'
        );

        $layout = in_array((string) $atts['layout'], ['horizontal', 'vertical'], true) ? (string) $atts['layout'] : 'horizontal';
        $tripType = in_array((string) $atts['trip_type'], ['oneway', 'roundtrip'], true) ? (string) $atts['trip_type'] : 'oneway';
        $showHeader = (string) $atts['show_header'] !== 'no';

        ob_start();
        include WFBP_PATH . 'templates/search-form.php';
        return (string) ob_get_clean();
    }

    public function renderCurrencySwitcher(): string
    {
        ob_start();
        include WFBP_PATH . 'templates/currency-switcher.php';
        return (string) ob_get_clean();
    }
}
