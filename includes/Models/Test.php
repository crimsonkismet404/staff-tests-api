<?php

namespace StaffTests\Models;

use StaffTests\DB\Tables;

class Test {
    public static function createTest($request) {
        $params = $request->get_json_params();

        // Required to insert data:
        // test_id, client_id, title(params), config_code(params - configCode)
        $userId = get_current_user_id();
		if ($userId === 0) {
			error_log('Test creationg failed: userId is 0');
			return array(
				'success' => false,
				'message' => 'Not authenticated properly.'
			);
		}

        $insertResult = self::insertTest($userId, $params['title'], $params['configCode']);

        if (is_wp_error($insertResult)) {
			error_log('Insert failed: ' . $insertResult->get_error_message());
			return array(
				'success' => false,
				'message' => 'Test creation failed.',
			);
		}

        return array(
			'success' => true,
			'message' => 'Test created successfully',
			'testId' => $insertResult['testId'],
		);
    }

    public static function insertTest($clientId, $title, $configCode, $maxAttempts=5) {
        global $wpdb;
		$table = Tables::getTestsTablename();

		for ($i = 0; $i < $maxAttempts; $i++) {
			$testId = self::generateTestId();

			if (!self::testIdExists($testId)) {
				$inserted = $wpdb->insert(
					$table,
					[
						'test_id'     => $testId,
						'client_id'   => $clientId,
						'title'       => $title,
						'config_code' => $configCode,
					],
					['%s', '%s', '%s', '%s']
				);

				if ($inserted !== false) {
					return [
						'id' => $wpdb->insert_id,
						'testId' => $testId
					];
				} else {
					return new \WP_Error('db_insert_error', 'Insert failed.', $wpdb->last_error);
				}
			}
		}

		return new \WP_Error('unique_id_failure', 'Unable to generate a unique test_id after multiple attempts.');
    }

    private static function generateTestId() {
		// Generate cryptographically secure random bytes
		$randomBytes = random_bytes(7);  // 7 bytes = ~10 base64 chars

		// Convert to URL-safe base64
		$base64 = rtrim(strtr(base64_encode($randomBytes), '+/', '-_'), '=');

		// Trim to exactly 10 characters
		return substr($base64, 0, 10);
	}

    public static function testIdExists($testId) {
		global $wpdb;
		$table = Tables::getTestsTablename();
		$exists = $wpdb->get_var(
			$wpdb->prepare("SELECT COUNT(*) FROM $table WHERE test_id = %s", $testId)
		);
		return $exists > 0;
	}
}