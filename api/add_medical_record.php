<?php
// ============================================================
// WellCare — add_medical_record.php  |  POST: Add a record
// ============================================================
require_once 'db_config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendError('Method not allowed. Use POST.', 405);
}

// ── Read & Sanitise ──────────────────────────────────────────
$patientId   = isset($_POST['patient_id'])  ? (int) $_POST['patient_id']  : 0;
$diagnosis   = isset($_POST['diagnosis'])   ? trim($_POST['diagnosis'])   : '';
$treatment   = isset($_POST['treatment'])   ? trim($_POST['treatment'])   : '';
$doctorName  = isset($_POST['doctor_name']) ? trim($_POST['doctor_name']) : '';
$notes       = isset($_POST['notes'])       ? trim($_POST['notes'])       : '';

// ── Validation ───────────────────────────────────────────────
if ($patientId < 1)      sendError('A valid patient ID is required.');
if (empty($diagnosis))   sendError('Diagnosis field is required.');
if (empty($treatment))   sendError('Treatment field is required.');
if (empty($doctorName))  sendError('Doctor name is required.');

try {
    $pdo = getDBConnection();

    // Verify the patient exists
    $chk = $pdo->prepare('SELECT id, name FROM patients WHERE id = ? LIMIT 1');
    $chk->execute([$patientId]);
    $patient = $chk->fetch();

    if (!$patient) {
        sendError('Patient not found.', 404);
    }

    // Insert the medical record
    $stmt = $pdo->prepare(
        "INSERT INTO medical_records (patient_id, date, diagnosis, treatment, doctor_name, notes)
         VALUES (:patient_id, NOW(), :diagnosis, :treatment, :doctor_name, :notes)"
    );
    $stmt->execute([
        ':patient_id'  => $patientId,
        ':diagnosis'   => $diagnosis,
        ':treatment'   => $treatment,
        ':doctor_name' => $doctorName,
        ':notes'       => $notes !== '' ? $notes : null,
    ]);

    $newId  = (int) $pdo->lastInsertId();

    $fetch  = $pdo->prepare('SELECT * FROM medical_records WHERE id = ?');
    $fetch->execute([$newId]);
    $record = $fetch->fetch();

    $record['id']         = (int) $record['id'];
    $record['patient_id'] = (int) $record['patient_id'];

    sendSuccess($record, "Medical record added for patient \"{$patient['name']}\".");

} catch (PDOException $e) {
    sendError('Database error: ' . $e->getMessage(), 500);
} catch (Exception $e) {
    sendError($e->getMessage(), 500);
}
