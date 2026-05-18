<?php
// ============================================================
// WellCare — discharge_patient.php  |  POST: Discharge patient
// ============================================================
require_once 'db_config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendError('Method not allowed. Use POST.', 405);
}

$id = isset($_POST['id']) ? (int) $_POST['id'] : 0;

if ($id < 1) {
    sendError('A valid patient ID is required.');
}

try {
    $pdo = getDBConnection();

    // Verify patient exists and current status
    $check = $pdo->prepare('SELECT id, name, status FROM patients WHERE id = ?');
    $check->execute([$id]);
    $patient = $check->fetch();

    if (!$patient) {
        sendError('Patient not found.', 404);
    }
    if ($patient['status'] === 'Discharged') {
        sendError('This patient has already been discharged.');
    }

    // Mark as discharged
    $stmt = $pdo->prepare(
        "UPDATE patients SET status = 'Discharged', discharge_date = NOW() WHERE id = ?"
    );
    $stmt->execute([$id]);

    sendSuccess(
        ['id' => $id, 'name' => $patient['name']],
        "Patient {$patient['name']} has been successfully discharged."
    );

} catch (PDOException $e) {
    sendError('Database error: ' . $e->getMessage(), 500);
} catch (Exception $e) {
    sendError($e->getMessage(), 500);
}
