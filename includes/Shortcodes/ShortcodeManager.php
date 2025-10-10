<?php

namespace StaffTests\Shortcodes;

use StaffTests\DB\Tables;
use StaffTests\Models\Client;
use StaffTests\Helpers;

class ShortcodeManager {
	public static function register() {
		add_shortcode('test_loader', fn() => self::testLoader());
		add_shortcode('client_portal', fn() => self::clientPortal());
	}

	public static function testLoader() {
		// $js_core_path = STAFFTESTS_HOME_URL . 'assets/js/assembl/test-core.js'; //DEV
		$js_core_path = STAFFTESTS_HOME_URL . 'assets/js/dist/test-core-1.0.0.min.js'; //DIST
		$js_core_style_path = STAFFTESTS_HOME_URL . 'assets/css/test-core.css';
		wp_enqueue_script(
			'test-core.js',
			$js_core_path,
			array(),        // dependencies (e.g., array('jquery') if needed)
			'1.0.0',// filemtime($js_core_file),         // version
			true             // in footer
		);

		wp_enqueue_style(
            'test-core.css',
            $js_core_style_path,
            array(),
            '1.0.0'
        );

		//NOTE: Instead of loading the test config dynamically, it's baked into the html.
		//This was done in the hopes of better caching and avoid contacting the server
		//needlessly. Can't avoid contacting the server to send test results though. 
		global $wpdb;
		$table = Tables::getTestsTablename();
		$testId = isset($_GET['testId']) ? sanitize_text_field($_GET['testId']) : '';
		$row = $wpdb->get_row(
    		$wpdb->prepare("SELECT * FROM $table WHERE test_id = %s", $testId)
		);
		
		$bakedInConfig = array();
		if ($row) {
			$user = get_userdata($row->client_id);

			$bakedInConfig['testId']      = $testId;
			$bakedInConfig['title']       = $row->title;
			$bakedInConfig['configCode']  = $row->config_code;
			$bakedInConfig['companyName'] = $user->display_name;
			//Size of logo roughly 3x the regular size of 96x96
			$bakedInConfig['avatarUrl']   = get_avatar_url($user->id, array("size" => 300));

			wp_localize_script('test-core.js', 'BAKED_IN_TEST_CONFIG', $bakedInConfig);

			ob_start();
			?>
			<div id="test-root-container"></div>
			<p style="margin-top: 10px;">Test hosted by <a href="https://www.stafftests.com">StaffTests.com</a></p>
			<?php
			return ob_get_clean();
		} else {
			ob_start();
			?>
			<h4 style="text-align: center;">Test with ID: <?php echo $testId ?> does not exist or has expired.</h4>
			<?php
			return ob_get_clean();
		}	
	}
	
	public static function clientPortal() {
		$result = self::checkClientLoggedIn();
		if (!$result['success']) {
			return $result['msg'];
		}

		wp_enqueue_script(
			'client-portal',
			STAFFTESTS_HOME_URL . 'assets/js/assembl/client-portal.js',
			array(),
			'1.0.0',
			true
    	);

		wp_enqueue_script(
			'Chart-4.5.0.min.js',
			STAFFTESTS_HOME_URL . 'assets/js/dist/Chart-4.5.0.min.js',
			array(),        // dependencies (e.g., array('jquery') if needed)
			'1.0.0',// filemtime($js_core_file),         // version
			true             // in footer
		);

		// --- CODEMIRROR SCRIPTS ---
		$settings = wp_enqueue_code_editor([
			'type' => 'application/javascript',
			'codemirror' => [
				'lineNumbers' => true,
			]
		]);

		if ($settings) {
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
		}
		// --- END CODEMIRROR SCRIPTS ---

		$user = wp_get_current_user();
		$portalData = array(
			'userDisplayName' => $user->display_name,
			'userAvatarUrl' => get_avatar_url($user->id),
			'nonce' => wp_create_nonce('wp_rest'),
		);

		wp_localize_script('client-portal', 'portalData', $portalData);
		
		// Add a root element for javascript to render into.
		ob_start();
		?>
		<div id="client-portal-root"></div>
		<?php
		return ob_get_clean();
	}
	
// ---- HELPER FUNCTIONS, NOT SHORTCODES TO REGISTER ----
	private static function checkClientLoggedIn() {
		$result = ['success' => true, 'msg' => ''];
		if(!Client::isClientLoggedIn()) {
			$link_to_login = site_url('/login/');
			// Using heredocs notation because I need to surround the link with ""
			$login_link_html = <<<HTML
			<a href="$link_to_login">click here</a>
HTML;

			$msg = "
			<p>You must be logged in as a Client to view this page.</p>
			<p>To login $login_link_html</p>
			<p>If you still don't see your portal after you log in, please refresh the page.</p>
			";

			$result['success'] = false;
			$result['msg'] = $msg;
		}
		return $result;
	}
}