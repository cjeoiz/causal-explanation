<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

// File locations (must be in the same folder as this PHP script)
$explanationsFile = "study1_explanations.json";
$usedIdsFile = "used_ids.json";

// Load Study 1 explanation data
$explanations = json_decode(file_get_contents($explanationsFile), true);
if ($explanations === null) {
    http_response_code(500);
    echo json_encode(["error" => "Could not load explanation data"]);
    exit;
}

// Load used IDs list (create if not exists)
if (!file_exists($usedIdsFile)) {
    file_put_contents($usedIdsFile, json_encode([]));
}
$usedIds = json_decode(file_get_contents($usedIdsFile), true);
if ($usedIds === null) $usedIds = [];

// Find the first unused explanation
$assigned = null;
foreach ($explanations as $record) {
    if (!in_array($record["participant_id"], $usedIds)) {
        $assigned = $record;
        break;
    }
}

// If all explanations have been used
if ($assigned === null) {
    http_response_code(404);
    echo json_encode(["error" => "All explanation sets have been assigned"]);
    exit;
}

// Save the newly used participant ID
$usedIds[] = $assigned["participant_id"];
file_put_contents($usedIdsFile, json_encode($usedIds, JSON_PRETTY_PRINT));

// Return assigned explanation set
echo json_encode($assigned);
?>
