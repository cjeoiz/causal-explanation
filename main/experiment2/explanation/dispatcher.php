<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Path to your JSON file in public_html
$file_path = '/home/s2016170/public_html/experiment2/study1_explanations.json';

// Read the JSON file
$data = json_decode(file_get_contents($file_path), true);

// Check if reading the JSON failed
if ($data === null) {
    die("Error reading JSON file or file is empty/invalid.");
}

// Count total participants assigned so far
$total_assigned = 0;
foreach ($data as $entry) {
    if (!empty($entry['used'])) {
        $total_assigned++;
    }
}

// Get unique rules and sort for consistent order
$unique_rules = array_unique(array_column($data, 'rule'));
sort($unique_rules);

// Calculate which rule should get the next participant (cycle through 1-6)
$target_rule = $unique_rules[$total_assigned % count($unique_rules)];

// Find available participants for the target rule
$available_for_rule = array_filter($data, function($p) use ($target_rule) {
    return empty($p['used']) && $p['rule'] === $target_rule;
});

if (count($available_for_rule) === 0) {
    echo "No more participants available for rule: $target_rule";
    exit;
}

// Randomly select one participant from available ones for target rule
$random_key = array_rand($available_for_rule);
$selected = $available_for_rule[$random_key];
$participant_id = $selected['participant_id'];

// Mark participant as used
foreach ($data as &$entry) {
    if ($entry['participant_id'] === $participant_id) {
        $entry['used'] = true;
        break;
    }
}
unset($entry); // break reference

// Save updated JSON
if (file_put_contents($file_path, json_encode($data, JSON_PRETTY_PRINT)) === false) {
    error_log("Failed to write to $file_path");
    die("Server error: could not mark participant as used.");
}

// Log assignment for tracking
$participant_number = $total_assigned + 1;
$rule_position = ($total_assigned % count($unique_rules)) + 1;
error_log("Assigned participant #$participant_number ($participant_id) to rule $target_rule (position $rule_position in cycle).");

// Redirect with subject ID in URL
header("Location: index.html?subject_id=$participant_id");
exit;
?>