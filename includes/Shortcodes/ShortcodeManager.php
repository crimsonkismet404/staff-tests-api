<?php

namespace StaffTests\Shortcodes;

use StaffTests\Models\Client;

class ShortcodeManager {
	public static function register() {
		add_shortcode('base_test_element', fn() => self::baseTestElement());

		add_shortcode('client_portal', fn() => self::clientPortal());
        add_shortcode('client_portal_new_test', fn() => self::clientPortalNewTest());
	}

	public static function baseTestElement() {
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

		$user = wp_get_current_user();
		ob_start();
		?>
		<h2>Welcome, <?php echo esc_html($user->display_name); ?></h2>
		<p>This is your client portal.</p>
		<ul>
			<li><a href="/create-test">Create New Test</a></li>
			<li><a href="/edit-test">Edit Existing Test</a></li>
			<li><a href="/view-submissions">View Submissions</a></li>
		</ul>
		<?php
		return ob_get_clean();
	}
	
	public static function clientPortalNewTest() {
		$result = self::checkClientLoggedIn();
		if (!$result['success']) {
			return $result['msg'];
		}

		ob_start();
		?>
		<form method="post" action="">
			<label for="test_title">Test Title:</label><br>
			<input type="text" name="test_title" id="test_title" style="width: 100%;"><br><br>

			<label for="test_code">JavaScript Code:</label><br>
			<textarea id="test_js_editor" name="test_js"></textarea><br><br>

			<input type="submit" value="Save Test">
		</form>
		<?php
		return ob_get_clean();
	}
	
// ---- HELPER FUNCTIONS, NOT SHORTCODES TO REGISTER ----
	private static function checkClientLoggedIn() {
		$result = ['success' => true, 'msg' => ''];
		if(!Client::isClientLoggedIn()) {
			$link_to_login = site_url('/login/');
			// Using heredocs notation because i need to surround the link with ""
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