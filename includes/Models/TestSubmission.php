<?php

namespace StaffTests\Models;

use StaffTests\DB\Tables;

class TestSubmission {
	public static function createTestSubmission($request) {
		// Get the submitted data. params should have been pre-sanitized before.
		$params = $request->get_json_params();

		// Had to re-encode the json into a string, since the WP REST API parses it automatically and puts it inside an array of arrays
		$encodedJsonSections = wp_json_encode($params['sections']);

		$insertResult = self::insertTestSubmission($params['testId'], $params['applicantName'], 
						$params['applicantEmail'], $encodedJsonSections);

		if (is_wp_error($insertResult)) {
			error_log('Insert failed: ' . $insertResult->get_error_message());
			return array(
				'success' => false,
				'message' => 'Test submission failed.',
			);
		}

		self::sendConfirmationEmail($params['applicantName'], $params['applicantEmail'], $insertResult['submissionId']);

		return array(
			'success' => true,
			'message' => 'Test submitted successfully',
			'submissionId' => $insertResult['submissionId'],
		);
	}
	
	public static function insertTestSubmission($testId, $applicantName, $applicantEmail, $sections, $maxAttempts = 5) {
		global $wpdb;
		$table = Tables::getTestSubmissionsTablename();

		for ($i = 0; $i < $maxAttempts; $i++) {
			$submissionId = self::generateSubmissionId();

			if (!self::submissionIdExists($submissionId)) {
				$inserted = $wpdb->insert(
					$table,
					[
						'test_id'         => $testId,
						'submission_id'   => $submissionId,
						'applicant_name'  => $applicantName,
						'applicant_email' => $applicantEmail,
						'sections'        => $sections,
					],
					['%s', '%s', '%s', '%s', '%s']
				);

				if ($inserted !== false) {
					return [
						'id' => $wpdb->insert_id,
						'submissionId' => $submissionId
					];
				} else {
					return new \WP_Error('db_insert_error', 'Insert failed.', $wpdb->last_error);
				}
			}
		}

		return new \WP_Error('unique_id_failure', 'Unable to generate a unique submission_id after multiple attempts.');
	}
	
	private static function sendConfirmationEmail($applicantName, $applicantEmail, $submissionId) {
		// TODO: Add the test title in the msg
		$msg = "Hi $applicantName,
	
Thank you for submitting your test. We've received it successfully.

Your unique Submission ID is: $submissionId

Please save this ID, as it will be used by the organization that created the test to track your results.

Your test answers will be reviewed, and you will receive a response if you are selected for the next stage.

Best regards,
Staff Tests Team";
	
		wp_mail($applicantEmail, 'Test Completed', $msg);
	}
	
	private static function generateSubmissionId() {
		// Generate cryptographically secure random bytes
		$randomBytes = random_bytes(7);  // 7 bytes = ~10 base64 chars

		// Convert to URL-safe base64
		$base64 = rtrim(strtr(base64_encode($randomBytes), '+/', '-_'), '=');

		// Trim to exactly 10 characters
		return substr($base64, 0, 10);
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