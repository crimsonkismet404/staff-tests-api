<?php
/**
 * Plugin Name: Staff Tests API
 * Description: REST API for the Staff Tests platform.
 * Version: 1.0.0
 * Author: Staff Tests Inc.
 */

// Exit if accessed directly
if (!defined('ABSPATH')) {
    exit;
}

define('STAFFTESTS_HOME_URL', plugin_dir_url(__FILE__)); // For URLs (JS, CSS, images)
define('STAFFTESTS_HOME_PATH', plugin_dir_path(__FILE__)); // For file includes

// This code is neccesary for autoloading the project structure.
spl_autoload_register(function ($class) {
    // Only load classes from our plugin's namespace
    $prefix = 'StaffTests\\';
    $base_dir = __DIR__ . '/includes/';

    // Check if the class uses our namespace prefix
    if (strpos($class, $prefix) === 0) {
        // Get the relative class name (strip namespace)
        $relative_class = substr($class, strlen($prefix));

        // Replace namespace separators with directory slashes
        $file = $base_dir . str_replace('\\', '/', $relative_class) . '.php';

        // Load the file if it exists
        if (file_exists($file)) {
            require_once $file;
        }
    }
});

use StaffTests\Setup\Install;
use StaffTests\Shortcodes\ShortcodeManager;
use StaffTests\Actions\ActionManager;
use StaffTests\API\REST;

// Install must be called like this because of wordpress lifecycle, 
// plugin activation must be run IMMEDIATELY because it's being loaded.
Install::register(__FILE__);

// These can run after the plugin has been loaded and all "dependencies" within your plugin are ok. 
// Wordpress has a different "init" event for that.
add_action('init', fn() => ShortcodeManager::register());
add_action('init', fn() => ActionManager::register());
add_action('init', fn() => REST::register());

