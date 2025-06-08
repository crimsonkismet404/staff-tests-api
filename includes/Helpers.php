<?php

namespace StaffTests;

class Helpers {
	public static function generateRandomCharsForId() {
        //This function generates 10 random characters meant to be used as a unique id
        //for new entries that don't follow the sequential primary key int structure.

        // Generate cryptographically secure random bytes
		$randomBytes = random_bytes(7);  // 7 bytes = ~10 base64 chars

		// Convert to URL-safe base64
		$base64 = rtrim(strtr(base64_encode($randomBytes), '+/', '-_'), '=');

		// Trim to exactly 10 characters
		return substr($base64, 0, 10);
    }
}