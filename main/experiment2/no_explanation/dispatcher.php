<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Get a global counter from server and update counter
$counter_file = "/tmp/exp2-no-expl-counter";
$counter_val = (int)file_get_contents($counter_file);
file_put_contents($counter_file, $counter_val + 1);

// Possible redirections - cycle through all 6 HTML files
$redirects = array(
    "index_rule1.html",
    "index_rule2.html",
    "index_rule3.html",
    "index_rule4.html",
    "index_rule5.html",
    "index_rule6.html"
);

// Log assignment for tracking
$participant_number = $counter_val + 1;
$rule_number = ($counter_val % count($redirects)) + 1;
error_log("Assigned participant #$participant_number to rule$rule_number");

// Redirect user to the next link
header("Location: " . $redirects[$counter_val % count($redirects)]);
exit;
?>