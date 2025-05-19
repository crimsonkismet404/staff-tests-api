<?php

namespace StaffTests\Models;

class Client {
	public static function isClientLoggedIn() {
		if(is_user_logged_in() and in_array('client', wp_get_current_user()->roles)) {
			return true;
		}
		return false;
	}
}