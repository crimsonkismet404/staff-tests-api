<?php

//TODO: Figure out if it's correct to have a dedicated actions file or simply place this code alongside relevant code.
namespace StaffTests\Actions;

use StaffTests\Models\Client;

class ActionManager {
	public static function register() {
		add_action('wp_enqueue_scripts', fn() => self::loadCodeMirrorScripts());
		add_action('wp_enqueue_scripts', fn() => self::loadTest());

		add_action('send_headers', fn() => self::disableCacheForLoggedInUsers());
	}

	public static function loadTest() {
		if (is_page('__testing_test_core')) {
			$js_core_path = STAFFTESTS_HOME . 'assets/js/test-core.js';
			$js_config_path = STAFFTESTS_HOME . 'assets/js/test-config.js';
			wp_enqueue_script(
				'test-core.js',
				$js_core_path,
				array(),        // dependencies (e.g., array('jquery') if needed)
				'1.0.0',// filemtime($js_core_file),         // version
				true             // in footer
			);
			wp_enqueue_script(
				'test-config.js',
				$js_config_path,
				array(),
				'1.0.0',
				true
			);
		}
	}
	
	public static function loadCodeMirrorScripts() {
		if (is_page('create-test') && Client::isClientLoggedIn()) {
			$settings = wp_enqueue_code_editor([
				'type' => 'application/javascript',
				'codemirror' => [
					'lineNumbers' => true,
				]
			]);

			if ($settings) {
				wp_enqueue_script('wp-theme-plugin-editor'); // this is required
				wp_enqueue_style('wp-codemirror');
				wp_add_inline_style('wp-codemirror', '
					.CodeMirror {
						font-size: 14px;
						min-height: 600px;
						outline: 1px solid black;
					}
					.CodeMirror-focused {
						outline: 1px solid #00a0d2;
					}
				');
				wp_add_inline_script(
					'wp-theme-plugin-editor',
					'jQuery(function() {
						wp.codeEditor.initialize("test_js_editor", ' . json_encode($settings) . ');
					});'
				);
			}
		}
	}
	
	public static function disableCacheForLoggedInUsers() {
		if (is_user_logged_in()) {
			header('Cache-Control: no-store, no-cache, must-revalidate, private, max-age=0');
			header('Pragma: no-cache');
			header('Expires: 0');
		}
	}
}