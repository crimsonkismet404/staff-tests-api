<?php

namespace StaffTests\Models;

use WP_REST_Response;
use WP_Error;
use WP_Http;

use StaffTests\DB\Tables;

class TestPreSubmission {
    public static function createTestPreSubmission($request) {
        $params = $request->get_json_params();

        $geoInfo = geoip_detect2_get_info_from_current_ip();
        $ipAddress = geoip_detect2_get_client_ip();
        $country = $geoInfo->country->name;

        $insertResult = self::insertTestPreSubmission($params['testId'], $params['applicantName'],
                        $params['applicantEmail'], $ipAddress, $country);

        if (is_wp_error($insertResult)) {
			$error_msg = $insertResult->get_error_message();
			error_log($error_msg);
			return new WP_REST_Response(array(
				'message' => $error_msg,
			), WP_Http::INTERNAL_SERVER_ERROR);
		}

        return new WP_REST_Response(array(
			'message' => 'Test started successfully',
		), WP_Http::OK);
    }

    public static function insertTestPreSubmission($testId, $applicantName, $applicantEmail, 
                                                    $ipAddress, $country) 
    {
        global $wpdb;
		$table = Tables::getTestPreSubmissionsTablename();

        $inserted = $wpdb->insert(
            $table,
            [
                'test_id'         => $testId,
                'applicant_name'  => $applicantName,
                'applicant_email' => $applicantEmail,
                'ip_address'      => $ipAddress,
                'country'         => $country,
            ],
            ['%s', '%s', '%s', '%s', '%s']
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