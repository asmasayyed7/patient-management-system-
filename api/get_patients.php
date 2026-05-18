<?php
// ============================================================
// WellCare — get_patients.php  |  GET: Fetch all patients
// Supports ?search=<term>  &  ?status=Admitted|Discharged
// ============================================================
require_once 'db_config.php';

try {
    $pdo    = getDBConnection();
    $search = isset($_GET['search']) ? trim($_GET['search']) : '';
    $status = isset($_GET['status']) ? trim($_GET['status']) : '';

    // ── Build dynamic query ───────────────────────────────────
    $sql    = 'SELECT * FROM patients WHERE 1=1';
    $params = [];

    if ($search !== '') {
        $sql .= ' AND (name LIKE :search OR CAST(room_number AS CHAR) LIKE :search2 OR contact LIKE :search3)';
        $params[':search']  = '%' . $search . '%';
        $params[':search2'] = '%' . $search . '%';
        $params[':search3'] = '%' . $search . '%';
    }

    if ($status === 'Admitted' || $status === 'Discharged') {
        $sql .= ' AND status = :status';
        $params[':status'] = $status;
    }

    $sql .= ' ORDER BY id DESC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $patients = $stmt->fetchAll();

    // ── Attach medical records for each patient ───────────────
    $recStmt = $pdo->prepare(
        'SELECT * FROM medical_records WHERE patient_id = :pid ORDER BY date DESC'
    );

    foreach ($patients as &$patient) {
        // Cast numeric-looking strings to proper types
        $patient['id']          = (int) $patient['id'];
        $patient['age']         = (int) $patient['age'];
        $patient['room_number'] = (int) $patient['room_number'];

        $recStmt->execute([':pid' => $patient['id']]);
        $records = $recStmt->fetchAll();

        foreach ($records as &$r) {
            $r['id']         = (int) $r['id'];
            $r['patient_id'] = (int) $r['patient_id'];
        }
        unset($r);

        $patient['medical_records'] = $records;
    }
    unset($patient);

    sendSuccess($patients, count($patients) . ' patient(s) retrieved');

} catch (PDOException $e) {
    sendError('Database error: ' . $e->getMessage(), 500);
} catch (Exception $e) {
    sendError($e->getMessage(), 500);
}
