<?php

//TODO: Figure out if it's correct to have a dedicated actions file or simply place this code alongside relevant code.
namespace StaffTests\Actions;

use StaffTests\Models\Client;

class ActionManager {
	public static function register() {
		add_action('send_headers', fn() => self::disableCacheForLoggedInUsers());
	}

	public static function disableCacheForLoggedInUsers() {
		if (is_user_logged_in()) {
			header('Cache-Control: no-store, no-cache, must-revalidate, private, max-age=0');
			header('Pragma: no-cache');
			header('Expires: 0');
		}
	}
}