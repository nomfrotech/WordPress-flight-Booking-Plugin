<?php

declare(strict_types=1);

namespace WFBP\Core;

use WFBP\Repository\Schema;

final class Activator
{
    public static function activate(): void
    {
        (new Schema())->createTables();
        add_option('wfbp_version', WFBP_VERSION, '', false);

        if (! get_option(Settings::OPTION_KEY)) {
            $settings = new Settings();
            $settings->update($settings->all());
        }

        self::ensurePages();
        flush_rewrite_rules();
    }

    private static function ensurePages(): void
    {
        $pages = [
            'wfbp_search_page_id' => [
                'slug' => 'flights',
                'title' => __('Flights', 'wfbp'),
                'content' => '[wfbp_search]',
            ],
            'wfbp_checkout_page_id' => [
                'slug' => 'flight-checkout',
                'title' => __('Flight Checkout', 'wfbp'),
                'content' => '[wfbp_checkout]',
            ],
        ];

        foreach ($pages as $option => $page) {
            $existingId = (int) get_option($option, 0);
            if ($existingId > 0 && get_post($existingId)) {
                continue;
            }

            $found = get_page_by_path($page['slug']);
            if ($found instanceof \WP_Post) {
                update_option($option, (int) $found->ID, false);
                continue;
            }

            $pageId = wp_insert_post([
                'post_name' => $page['slug'],
                'post_title' => $page['title'],
                'post_content' => $page['content'],
                'post_status' => 'publish',
                'post_type' => 'page',
                'comment_status' => 'closed',
                'ping_status' => 'closed',
            ], true);

            if (! is_wp_error($pageId)) {
                update_option($option, (int) $pageId, false);
            }
        }
    }
}
