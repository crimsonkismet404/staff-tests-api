<?php

namespace StaffTests\Models;

use WP_REST_Response;
use WP_Error;
use WP_Http;

use StaffTests\Models\Test;
use StaffTests\DB\Tables;
use StaffTests\Helpers;

class TestSubmission {
	public static function createTestSubmission($request) {
		// Get the submitted data. params should have been pre-sanitized before.
		$params = $request->get_json_params();

		// Had to re-encode the json into a string, since the WP REST API parses it automatically and puts it inside an array of arrays
		// $encodedJsonSections = wp_json_encode($params['sections']);

		//NOTE: For the moment, submissions will be ignored in order to not saturate the server
		//for testing. It has to be removed in the future and use the correct procedure shown above.
		$encodedJsonSections = "[]";

		$geoInfo = geoip_detect2_get_info_from_current_ip();
        $ipAddress = geoip_detect2_get_client_ip();
        $country = $geoInfo->country->name;

		$insertResult = self::insertTestSubmission($params['testId'], $params['applicantName'], 
						$params['applicantEmail'], $encodedJsonSections, $ipAddress, $country);

		if (is_wp_error($insertResult)) {
			$error_msg = $insertResult->get_error_message();
			error_log($error_msg);
			return new WP_REST_Response(array(
				'message' => $error_msg,
			), WP_Http::INTERNAL_SERVER_ERROR);
		}

		$testData = Test::readTestDataOnly(array(
			'testId' => $params['testId']
		));

		//NOTE: Removing send confirmation email feature for now due to server limitations, 
		//might be re-enabled in the future.
		// self::sendConfirmationEmail($params['applicantName'], $params['applicantEmail'], 
		// 							$insertResult['submissionId'], $testData->title);

		return new WP_REST_Response(array(
			'submissionId' => $insertResult['submissionId'],
		), WP_Http::OK);
	}
	
	public static function insertTestSubmission($testId, $applicantName, $applicantEmail,
                                                $sections, $ipAddress, $country, $maxAttempts = 5) 
	{
		global $wpdb;
		$table = Tables::getTestSubmissionsTablename();

		for ($i = 0; $i < $maxAttempts; $i++) {
			$submissionId = Helpers::generateRandomCharsForId();

			if (!self::submissionIdExists($submissionId)) {
				$inserted = $wpdb->insert(
					$table,
					[
						'test_id'         => $testId,
						'submission_id'   => $submissionId,
						'applicant_name'  => $applicantName,
						'applicant_email' => $applicantEmail,
						'sections'        => $sections,
						'ip_address'      => $ipAddress,
						'country'         => $country,
					],
					['%s', '%s', '%s', '%s', '%s', '%s', '%s']
				);

				if ($inserted !== false) {
					return [
						'id' => $wpdb->insert_id,
						'submissionId' => $submissionId
					];
				} else {
					return new WP_Error('db_insert_error', 'Insert failed.', $wpdb->last_error);
				}
			}
		}

		return new WP_Error('unique_id_failure', 'Unable to generate a unique submission_id after multiple attempts.');
	}
	
	private static function sendConfirmationEmail($applicantName, $applicantEmail, $submissionId, $testTitle) {
		$msg = "Hi $applicantName,
	
Thank you for submitting your test. We've received it successfully.

Your unique Submission ID is: $submissionId

Please save this ID, as it will be used by the organization that created the test to track your results.

Your test answers will be reviewed, and you will receive a response if you are selected for the next stage.

Best regards,
Staff Tests Team";
	
		wp_mail($applicantEmail, "$testTitle - Completed", $msg);
	}
	
	public static function submissionIdExists($submissionId) {
		global $wpdb;
		$table = Tables::getTestSubmissionsTablename();
		$exists = $wpdb->get_var(
			$wpdb->prepare("SELECT COUNT(*) FROM $table WHERE submission_id = %s", $submissionId)
		);
		return $exists > 0;
	}
}