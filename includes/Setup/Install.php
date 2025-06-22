<?php

namespace StaffTests\Setup;

use StaffTests\DB\Tables;

class Install {
	public static function register($pluginMainFilePath) {
		register_activation_hook($pluginMainFilePath, fn() => self::createTables());
		register_activation_hook($pluginMainFilePath, fn() => self::addClientRole());
	}
	
	public static function addClientRole() {
		add_role('client', 'Client', [
			'read' => true,
			'upload_files' => true,
			// Add custom caps if needed later
    	]);
	}
	
	public static function createTables() {
		// Include the WordPress database class and run the query
    	require_once(ABSPATH . 'wp-admin/includes/upgrade.php');
		
		self::createTestSubmissionsTable();
		self::createTestsTable();
		self::createTestPreSubmissionsTable();
	}
	
	public static function createTestSubmissionsTable() {
		$tableName = Tables::getTestSubmissionsTablename();

		$sql = "
		CREATE TABLE IF NOT EXISTS `$tableName` (
			`id` INT AUTO_INCREMENT PRIMARY KEY,
			`test_id` VARCHAR(255) NOT NULL,
			`submission_id` VARCHAR(255) NOT NULL UNIQUE,
			`applicant_name` VARCHAR(255) NOT NULL,
			`applicant_email` VARCHAR(255) NOT NULL,
			`created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
			`sections` JSON NOT NULL,
			`ip_address` VARCHAR(45) NOT NULL,
			`country` VARCHAR(255) NOT NULL,
			INDEX(`test_id`),
			INDEX(`applicant_email`)
		) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_520_ci;
		";

		dbDelta($sql);
	}
	
	public static function createTestsTable() {
		$tableName = Tables::getTestsTablename();
	
		$sql = "
		CREATE TABLE IF NOT EXISTS `$tableName` (
			`id` INT AUTO_INCREMENT PRIMARY KEY,
			`test_id` VARCHAR(255) NOT NULL UNIQUE,
			`client_id` BIGINT UNSIGNED NOT NULL,
			`title` VARCHAR(255) NOT NULL,
			`config_code` LONGTEXT,
			`created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
			`last_modified_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
		) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_520_ci;
		";
	
    	dbDelta($sql);
	}

	public static function createTestPreSubmissionsTable() {
		$tableName = Tables::getTestPreSubmissionsTablename();
	
		$sql = "
		CREATE TABLE `$tableName` (
			`id` INT AUTO_INCREMENT PRIMARY KEY,
			`test_id` VARCHAR(255) NOT NULL,
			`applicant_name` VARCHAR(255) NOT NULL,
			`applicant_email` VARCHAR(255) NOT NULL,
			`ip_address` VARCHAR(45) NOT NULL,
			`country` VARCHAR(255) NOT NULL,
			`created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
			INDEX(`test_id`),
			INDEX(`applicant_email`)
		) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_520_ci;
		";
	
    	dbDelta($sql);
	}
}