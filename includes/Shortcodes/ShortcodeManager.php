<?php

namespace StaffTests\Shortcodes;

use StaffTests\Models\Client;

class ShortcodeManager {
	public static function register() {
		add_shortcode('testLoader', fn() => self::testLoader());

		add_shortcode('client_portal', fn() => self::clientPortal());
        add_shortcode('client_portal_new_test', fn() => self::clientPortalNewTest());
	}

	public static function testLoader() {
		$js_core_path = STAFFTESTS_HOME . 'assets/js/test-core.js';
		$js_loader_path = STAFFTESTS_HOME . 'assets/js/test-loader.js';
		wp_enqueue_script(
			'test-core.js',
			$js_core_path,
			array(),        // dependencies (e.g., array('jquery') if needed)
			'1.0.0',// filemtime($js_core_file),         // version
			true             // in footer
		);
		wp_enqueue_script(
			'test-loader.js',
			$js_loader_path,
			array(),
			'1.0.0',
			true
		);

		ob_start();
		?>
		<div id="test-flow-container"></div>
		<?php
		return ob_get_clean();
	}
	
	public static function clientPortal() {
		$result = self::checkClientLoggedIn();
		if (!$result['success']) {
			return $result['msg'];
		}

		wp_enqueue_script(
			'client-portal',
			STAFFTESTS_HOME . 'assets/js/client-portal.js',
			array(),
			'1.0.0',
			true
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
	
	public static function clientPortalNewTest() {
		$result = self::checkClientLoggedIn();
		if (!$result['success']) {
			return $result['msg'];
		}

		if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['new-test-submit'])) {
			ob_start();
			?>
			<p>Test created with name <?php echo esc_html($_POST['test_title']); ?></p>
			<?php
			return ob_get_clean();
		}
		else {
			ob_start();
			?>
			<form method="post" action="<?php echo esc_url(get_permalink()); ?>">
				<label for="test_title">Test Title:</label><br>
				<input type="text" name="test_title" id="test_title" style="width: 100%;"><br><br>

				<label for="test_js_editor">JavaScript Code:</label><br>
				<textarea id="test_js_editor" name="test_js"></textarea><br><br>

				<input type="hidden" name="new-test-submit" value="1">
				<button type="submit">Create Test</button>
			</form>
			<?php
			return ob_get_clean();
		}

		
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