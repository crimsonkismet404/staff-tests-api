<?php

namespace StaffTests\Models;

use WP_REST_Response;
use WP_Error;
use WP_Http;

use StaffTests\Models\Test;

class Avatar {
    public static function privateGetClientAvatar($request) {
        $userId = get_current_user_id();

        $avatarUrl = get_avatar_url($userId);

        return new WP_REST_Response(array(
			'avatarUrl' => $avatarUrl,
		), WP_Http::OK);
    }

    public static function publicGetClientAvatar($request) {
        $testData = Test::readTestDataOnly($request);

        if($testData) {
            $user = get_userdata($testData->client_id);
            if($user) {
                // Success
                $avatarUrl = get_avatar_url($user->id);
                return new WP_REST_Response(array(
			        'avatarUrl' => $avatarUrl,
		        ), WP_Http::OK);
            } else {
                return new WP_REST_Response(array(
			        'message' => 'User not found',
		        ), WP_Http::NOT_FOUND);
            }
        } else {
            return new WP_REST_Response(array(
                'message' => 'Test with ID ' . $request['testId'] . " not found",
            ), WP_Http::NOT_FOUND);
        }
    }
}