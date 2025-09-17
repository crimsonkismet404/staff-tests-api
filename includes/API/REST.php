<?php

namespace StaffTests\API;

use StaffTests\Models\Test;
use StaffTests\Models\TestSubmission;
use StaffTests\Models\TestPreSubmission;
use StaffTests\Models\TestMetrics;
use StaffTests\Models\Avatar;

class REST {
	public static function register() {
		add_action('rest_api_init', fn() => self::routes());
	}
	
	private static function routes() {
		register_rest_route('stafftests/v1', '/test-submission', array(
			'methods' => 'POST',
			'callback' => fn($request) => TestSubmission::createTestSubmission($request),
			'permission_callback' => '__return_true', // public endpoint
			'args' => array(
				'testId' => array(
					'required' => true,
					'sanitize_callback' => 'sanitize_text_field',
					'validate_callback' => function($param) {
						return is_string($param) and !empty($param);
					}
				),
				'applicantName' => array(
					'required' => true,
					'sanitize_callback' => 'sanitize_text_field',
					'validate_callback' => function($param) {
						return is_string($param) and !empty($param);
					}
				),
				'applicantEmail' => array(
					'required' => true,
					'sanitize_callback' => 'sanitize_email',
					'validate_callback' => function($param) {
						return is_string($param) and !empty($param);
					}
				),
				'sections' => array(
					'required' => true,
					'validate_callback' => function($param) {
						return is_array($param) and !empty($param);
					}
				),
			)
		));

		register_rest_route('stafftests/v1', '/test', array(
			'methods' => 'POST',
			'callback' => fn($request) => Test::createTest($request),
			'permission_callback' => 'is_user_logged_in',
			'args' => array(
				'title' => array(
					'required' => true,
					'sanitize_callback' => 'sanitize_text_field',
					'validate_callback' => function($param) {
						return is_string($param) and !empty($param);
					}
				),
				'configCode' => array(
					'required' => true,
					// 'sanitize_callback' => 'sanitize_text_field', // Will remove html tags
					'validate_callback' => function($param) {
						return is_string($param);
					}
				),
			)
		));

		register_rest_route('stafftests/v1', '/test', array(
			'methods' => 'GET',
			'callback' => fn($request) => Test::readTest($request),
			'permission_callback' => '__return_true', // public endpoint
			'args' => array(
				'testId' => array(
					'required' => true,
					'validate_callback' => function($param) {
						return is_string($param) and !empty($param);
					}
				)
			)
		));

		register_rest_route('stafftests/v1', '/test', array(
			'methods' => 'PATCH',
			'callback' => fn($request) => Test::updateTest($request),
			'permission_callback' => 'is_user_logged_in',
			'args' => array(
				'testId' => array(
					'required' => true,
					'sanitize_callback' => 'sanitize_text_field',
					'validate_callback' => function($param) {
						return is_string($param) and !empty($param);
					}
				),
				'title' => array(
					'required' => true,
					'sanitize_callback' => 'sanitize_text_field',
					'validate_callback' => function($param) {
						return is_string($param) and !empty($param);
					}
				),
				'configCode' => array(
					'required' => true,
					// 'sanitize_callback' => 'sanitize_text_field', // Will remove html tags
					'validate_callback' => function($param) {
						return is_string($param);
					}
				),
			)
		));

		register_rest_route('stafftests/v1', '/test', array(
			'methods' => 'DELETE',
			'callback' => fn($request) => Test::deleteTest($request),
			'permission_callback' => 'is_user_logged_in',
			'args' => array(
				'testId' => array(
					'required' => true,
					'sanitize_callback' => 'sanitize_text_field',
					'validate_callback' => function($param) {
						return is_string($param) and !empty($param);
					}
				)
			)
		));

		register_rest_route('stafftests/v1', '/all-tests', array(
			'methods' => 'GET',
			'callback' => fn($request) => Test::getAllTests($request),
			'permission_callback' => 'is_user_logged_in',
			'args' => array(
				'fields' => array(
					'default' => '*',
					'sanitize_callback' => 'sanitize_text_field'
            	)
			)
		));

		register_rest_route('stafftests/v1', '/test-pre-submission', array(
			'methods' => 'POST',
			'callback' => fn($request) => TestPreSubmission::createTestPreSubmission($request),
			'permission_callback' => '__return_true', // public endpoint
			'args' => array(
				'testId' => array(
					'required' => true,
					'sanitize_callback' => 'sanitize_text_field',
					'validate_callback' => function($param) {
						return is_string($param) and !empty($param);
					}
				),
				'applicantName' => array(
					'required' => true,
					'sanitize_callback' => 'sanitize_text_field',
					'validate_callback' => function($param) {
						return is_string($param) and !empty($param);
					}
				),
				'applicantEmail' => array(
					'required' => true,
					'sanitize_callback' => 'sanitize_email',
					'validate_callback' => function($param) {
						return is_string($param) and !empty($param);
					}
				), //ip_address and country part of the schema, but set in the callback.
			)
		));

		register_rest_route('stafftests/v1', '/test-metrics-submission-count', array(
			'methods' => 'GET',
			'callback' => fn($request) => TestMetrics::getSubmissionCount($request),
			'permission_callback' => 'is_user_logged_in',
			'args' => array(
				'testId' => array(
					'required' => true,
					'sanitize_callback' => 'sanitize_text_field',
					'validate_callback' => function($param) {
						return is_string($param) and !empty($param);
					}
				)
			)
		));

		register_rest_route('stafftests/v1', '/private-avatar', array(
			'methods' => 'GET',
			'callback' => fn($request) => Avatar::privateGetClientAvatar($request),
			'permission_callback' => 'is_user_logged_in',
			// No args needed, it is assumed the user is logged in and all that is needed
			// is the user_id, which can be obtained from the session.
		));

		register_rest_route('stafftests/v1', '/public-avatar', array(
			'methods' => 'GET',
			'callback' => fn($request) => Avatar::publicGetClientAvatar($request),
			'permission_callback' => '__return_true', // public endpoint
			'args' => array(
				'testId' => array(
					'required' => true,
					'sanitize_callback' => 'sanitize_text_field',
					'validate_callback' => function($param) {
						return is_string($param) and !empty($param);
					}
				)
			)
		));
	}
}