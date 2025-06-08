<?php

namespace StaffTests\Models;

use WP_REST_Response;
use WP_Error;
use WP_Http;

use StaffTests\DB\Tables;
use StaffTests\Helpers;

class Test {
    public static function createTest($request) {
        $params = $request->get_json_params();
        $userId = get_current_user_id();

        $insertResult = self::insertTest($userId, $params['title'], $params['configCode']);

        if (is_wp_error($insertResult)) {
			$error_msg = $insertResult->get_error_message();
			error_log($error_msg);
			return new WP_REST_Response(array(
				'message' => $error_msg,
			), WP_Http::INTERNAL_SERVER_ERROR);
		}

        return new WP_REST_Response(array(
			'message' => 'Test created successfully',
			'testId' => $insertResult['testId'],
		), WP_Http::OK);
    }

    public static function insertTest($clientId, $title, $configCode, $maxAttempts=5) {
        global $wpdb;
		$table = Tables::getTestsTablename();

		for ($i = 0; $i < $maxAttempts; $i++) {
			$testId = Helpers::generateRandomCharsForId();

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
					return new WP_Error('db_insert_error', 'Insert failed.', $wpdb->last_error);
				}
			}
		}

		return new WP_Error('unique_id_failure', 'Unable to generate a unique test_id after multiple attempts.');
    }

	public static function readTest($request) {
		global $wpdb;
		$table = Tables::getTestsTablename();
		$testId = $request->get_param('testId');

		$row = $wpdb->get_row(
    		$wpdb->prepare("SELECT * FROM $table WHERE test_id = %d", $testId)
		);

		if ($row) {
			// Access data: $row->column_name
			return new WP_REST_Response(array(
				'message' => "Got the request for test with testId: $testId",
				'title' => $row->title,
				'configCode' => $row->config_code,
			), WP_Http::OK);
		} else {
			return new WP_REST_Response(array(
				'message' => "Test with id: $testId not found.",
			), WP_Http::NOT_FOUND);
		}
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