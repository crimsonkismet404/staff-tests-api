<?php

namespace StaffTests\DB;

class Tables {
	const ST_PREFIX = 'stafftests_';
	
	public static function getTestSubmissionsTablename() {
		global $wpdb;
		return $wpdb->prefix . self::ST_PREFIX . 'test_submissions';
	}

	public static function getTestsTablename() {
		global $wpdb;
		return $wpdb->prefix . self::ST_PREFIX . 'tests';
	}

	public static function getTestPreSubmissionsTablename() {
		global $wpdb;
		return $wpdb->prefix . self::ST_PREFIX . 'test_pre_submissions';
	}
}