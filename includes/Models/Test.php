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
    		$wpdb->prepare("SELECT * FROM $table WHERE test_id = %s", $testId)
		);

		if ($row) {
			$user = get_userdata($row->client_id);
			// Access data: $row->column_name
			return new WP_REST_Response(array(
				'message' => "Got the request for test with testId: $testId",
				'title'       => $row->title,
				'configCode'  => $row->config_code,
				'companyName' => $user->display_name,
			), WP_Http::OK);
		} else {
			return new WP_REST_Response(array(
				'message' => "Test with id: $testId not found.",
			), WP_Http::NOT_FOUND);
		}
	}

	public static function readTestDataOnly($request) {
		//TODO: Figure out a way to decouple the REST responses from actually getting
		// stuff from the database. Wrapper functions might work alright. Shit.

		global $wpdb;
		$table = Tables::getTestsTablename();
		$testId = $request['testId'];

		$row = $wpdb->get_row(
    		$wpdb->prepare("SELECT * FROM $table WHERE test_id = %s", $testId)
		);

		return $row;
	}

	public static function updateTest($request) {
		global $wpdb;
		$table = Tables::getTestsTablename();
		$params = $request->get_json_params();
		$testId = $params["testId"];

		if (!self::testIdExists($testId)) {
			return new WP_REST_Response(array(
				'message' => "Test not found, unable to update",
			), WP_Http::NOT_FOUND);
		}

		$result = $wpdb->update(
			$table,
			array(
				'title' => $params['title'],
				'config_code' => $params['configCode']
			), // data to update
			array('test_id' => $testId), // where clause
			array('%s', '%s'), // data format
			array('%s') // where format
    	);

		$url = array("https://stafftests.com/test/?testId=$testId");
		$purgeResult = self::purgeCloudflareFiles($url);
		$errorPurging = false;
		if (is_wp_error($purgeResult)) {
        	$errorPurging = true;
    	}

		if ($result === false) {
			return new WP_REST_Response(array(
				'message' => "Test update failed: $wpdb->last_error",
			), WP_Http::INTERNAL_SERVER_ERROR);
		} else {
			$msg = "Test updated successfully";
			if($errorPurging === true) {
				$msg = "Test updated successfully, but purging cache failed.";
			}
			return new WP_REST_Response(array(
				'message' => $msg,
			), WP_Http::OK);
		}
	}

	public static function deleteTest($request) {
		global $wpdb;
		$table = Tables::getTestsTablename();
		$params = $request->get_json_params();
		$testId = $params['testId'];

		$result = $wpdb->delete(
			$table,
			array('test_id' => $testId), // where
			array('%s') // where format
    	);

		$url = array("https://stafftests.com/test/?testId=$testId");
		$purgeResult = self::purgeCloudflareFiles($url);
		$errorPurging = false;
		if (is_wp_error($purgeResult)) {
        	$errorPurging = true;
    	}

		if ($result === false) {
			return new WP_REST_Response(array(
				'message' => "Test deletion failed: $wpdb->last_error",
			), WP_Http::INTERNAL_SERVER_ERROR);
		} elseif ($result === 0) {
			return new WP_REST_Response(array(
				'message' => 'Could not find test to delete with id: ' . $params['testId'],
			), WP_Http::NOT_FOUND);
		} else {
			$msg = 'Test deleted successfully';
			if($errorPurging === true) {
				$msg = 'Test deleted successfully, but purging cache failed.';
			}
			return new WP_REST_Response(array(
				'message' => $msg,
			), WP_Http::OK);
		}
	}

	public static function getAllTests($request) {
		global $wpdb;
		$table = Tables::getTestsTablename();
		
		$fields = $request->get_param('fields');
		$clientId = get_current_user_id();

		if ($fields !== '*') {
			$allowed_columns = array('title', 'config_code', 'test_id', 'created_at', 'last_modified_at'); // Define your allowed columns
			$requested_fields = array_map('trim', explode(',', $fields));
			$safe_fields = array_intersect($requested_fields, $allowed_columns);
			
			if (empty($safe_fields)) {
				return new WP_REST_Response(
					array('error' => 'No valid fields specified'),
					400
				);
			}
			
			$select_clause = implode(', ', $safe_fields);
		} else {
			$select_clause = '*';
		}
		
		$results = $wpdb->get_results(
			$wpdb->prepare("SELECT $select_clause FROM $table WHERE client_id = %d", $clientId)
		);

		return new WP_REST_Response($results, WP_Http::OK);
	}

    public static function testIdExists($testId) {
		global $wpdb;
		$table = Tables::getTestsTablename();
		$exists = $wpdb->get_var(
			$wpdb->prepare("SELECT COUNT(*) FROM $table WHERE test_id = %s", $testId)
		);
		return $exists > 0;
	}

	public static function purgeCloudflareFiles($urls) {
		// Your Cloudflare credentials
		$zoneId = '2023022c037678987510be4529fcc2d3';
		$apiToken = 'DadEN7UhHmVmsWo2Bs_xtxmKlXGqwTs74jX3EXgs';
		
		$cloudflareUrl = "https://api.cloudflare.com/client/v4/zones/{$zoneId}/purge_cache";
		
		$body = array(
			'files' => $urls
		);
		
		$args = array(
			'method' => 'POST',
			'headers' => array(
				'Authorization' => 'Bearer ' . $apiToken, // For API tokens
				// OR for API keys, use:
				// 'X-Auth-Email' => 'your-email@example.com',
				// 'X-Auth-Key' => $api_token,
				'Content-Type' => 'application/json'
			),
			'body' => json_encode($body),
			'timeout' => 30
		);
		
		$response = wp_remote_post($cloudflareUrl, $args);

		if (is_wp_error($response)) {
			return new WP_Error('cloudflare_request_failed', 'Failed to connect to Cloudflare', array('status' => 500));
		}
		
		$responseCode = wp_remote_retrieve_response_code($response);
		$responseBody = wp_remote_retrieve_body($response);
		$data = json_decode($responseBody, true);
		
		if ($responseCode !== 200 || !$data['success']) {
			$errorMessage = isset($data['errors'][0]['message']) ? $data['errors'][0]['message'] : 'Unknown Cloudflare error';
			return new WP_Error('cloudflare_api_error', $errorMessage, array('status' => $responseCode));
		}
		
		return $data;
	}
}