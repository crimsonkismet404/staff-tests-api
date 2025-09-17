<?php

namespace StaffTests\Models;

use WP_REST_Response;
use WP_Error;
use WP_Http;

use StaffTests\DB\Tables;
use StaffTests\Helpers;

class TestMetrics {
    public static function getSubmissionCount($request) {
        global $wpdb;
		$submissionsTable = Tables::getTestSubmissionsTablename();
        $preSubmissionsTable = Tables::getTestPreSubmissionsTablename();
        $testId = $request->get_param('testId');
        $userId = get_current_user_id();

        $testData = Test::readTestDataOnly($request);

        if(!$testData) {
            return new WP_REST_Response(array(
				'message' => "The test with ID $testId does not exist",
			), WP_Http::NOT_FOUND);
        }

        if($testData->client_id != $userId) {
            return new WP_REST_Response(array(
				'message' => "The data requested is forbidden to you",
			), WP_Http::FORBIDDEN);
        }

        $submission_count_country_result = $wpdb->get_results(
			$wpdb->prepare("SELECT 
            country,
            SUM(CASE WHEN table_type = 'submission' THEN cnt ELSE 0 END) as submission_count,
            SUM(CASE WHEN table_type = 'pre_submission' THEN cnt ELSE 0 END) as pre_submission_count
        FROM (
            SELECT country, 'submission' as table_type, COUNT(*) as cnt
            FROM wp_stafftests_test_submissions 
            WHERE test_id = %s
            GROUP BY country
            
            UNION ALL
            
            SELECT country, 'pre_submission' as table_type, COUNT(*) as cnt
            FROM wp_stafftests_test_pre_submissions 
            WHERE test_id = %s
            GROUP BY country
        ) combined
        GROUP BY country
        ORDER BY country;", [$testId, $testId])
		);

        $submission_count_day_result = $wpdb->get_results(
			$wpdb->prepare("SELECT 
            submission_date,
            SUM(CASE WHEN table_type = 'submission' THEN cnt ELSE 0 END) as submission_count,
            SUM(CASE WHEN table_type = 'pre_submission' THEN cnt ELSE 0 END) as pre_submission_count
        FROM (
            SELECT DATE(created_at) as submission_date, 'submission' as table_type, COUNT(*) as cnt
            FROM wp_stafftests_test_submissions 
            WHERE test_id = %s
            GROUP BY DATE(created_at)
            
            UNION ALL
            
            SELECT DATE(created_at) as submission_date, 'pre_submission' as table_type, COUNT(*) as cnt
            FROM wp_stafftests_test_pre_submissions 
            WHERE test_id = %s
            GROUP BY DATE(created_at)
        ) combined
        GROUP BY submission_date
        ORDER BY submission_date;", [$testId, $testId])
		);

        $metrics = [
            "byCountry" => $submission_count_country_result,
            "byDay" => $submission_count_day_result,
        ];

        return new WP_REST_Response($metrics, WP_Http::OK);
    }
}