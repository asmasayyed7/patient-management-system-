<?php
// ============================================================
// WellCare — admit_patient.php  |  POST: Admit a new patient
// Handles multipart/form-data including avatar image upload
// ============================================================
require_once 'db_config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendError('Method not allowed. Use POST.', 405);
}

// ── Read & Sanitise Inputs ───────────────────────────────────
$name        = isset($_POST['name'])        ? trim($_POST['name'])        : '';
$age         = isset($_POST['age'])         ? (int) $_POST['age']         : -1;
$gender      = isset($_POST['gender'])      ? trim($_POST['gender'])      : '';
$contact     = isset($_POST['contact'])     ? trim($_POST['contact'])     : '';
$room_number = isset($_POST['room_number']) ? (int) $_POST['room_number'] : 0;

// ── Validation ───────────────────────────────────────────────
if (strlen($name) < 2)                              sendError('Patient name must be at least 2 characters.');
if ($age < 0 || $age > 150)                         sendError('Please enter a valid age between 0 and 150.');
if (!in_array($gender, ['Male','Female','Other']))  sendError('Please select a valid gender.');
if (strlen(preg_replace('/\D/', '', $contact)) < 10) sendError('Contact number must have at least 10 digits.');
if ($room_number < 1 || $room_number > 9999)        sendError('Please enter a valid room number (1–9999).');

try {
    $pdo = getDBConnection();

    // Check room availability
    $roomChk = $pdo->prepare(
        "SELECT id FROM patients WHERE room_number = ? AND status = 'Admitted' LIMIT 1"
    );
    $roomChk->execute([$room_number]);
    if ($roomChk->rowCount() > 0) {
        sendError("Room {$room_number} is currently occupied. Please choose another room.");
    }

    // ── Handle Avatar Upload ──────────────────────────────────
    $avatarUrl = null;

    if (isset($_FILES['avatar']) && $_FILES['avatar']['error'] === UPLOAD_ERR_OK) {
        $uploadDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR;

        if (!is_dir($uploadDir)) {
            if (!mkdir($uploadDir, 0755, true)) {
                sendError('Could not create uploads directory. Check server permissions.');
            }
        }

        $allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        $fileMime     = mime_content_type($_FILES['avatar']['tmp_name']);

        if (!in_array($fileMime, $allowedMimes)) {
            sendError('Invalid file type. Only JPEG, PNG, GIF, and WEBP images are allowed.');
        }

        if ($_FILES['avatar']['size'] > 5 * 1024 * 1024) {
            sendError('File size exceeds the 5 MB limit.');
        }

        $extMap   = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/gif' => 'gif', 'image/webp' => 'webp'];
        $ext      = $extMap[$fileMime] ?? 'jpg';
        $filename = 'avatar_' . bin2hex(random_bytes(12)) . '.' . $ext;

        if (!move_uploaded_file($_FILES['avatar']['tmp_name'], $uploadDir . $filename)) {
            sendError('Failed to save the uploaded image. Check directory write permissions.');
        }

        $avatarUrl = 'uploads/' . $filename;
    }

    // ── Insert Patient Row ────────────────────────────────────
    $stmt = $pdo->prepare(
        "INSERT INTO patients (name, age, gender, contact, room_number, avatar_url, status, admission_date)
         VALUES (:name, :age, :gender, :contact, :room_number, :avatar_url, 'Admitted', NOW())"
    );
    $stmt->execute([
        ':name'        => $name,
        ':age'         => $age,
        ':gender'      => $gender,
        ':contact'     => $contact,
        ':room_number' => $room_number,
        ':avatar_url'  => $avatarUrl,
    ]);

    $newId = (int) $pdo->lastInsertId();

    // Return the freshly inserted patient
    $fetch = $pdo->prepare('SELECT * FROM patients WHERE id = ?');
    $fetch->execute([$newId]);
    $patient = $fetch->fetch();

    $patient['id']          = (int) $patient['id'];
    $patient['age']         = (int) $patient['age'];
    $patient['room_number'] = (int) $patient['room_number'];
    $patient['medical_records'] = [];

    sendSuccess($patient, "Patient \"{$name}\" admitted successfully. (ID: {$newId})");

} catch (PDOException $e) {
    sendError('Database error: ' . $e->getMessage(), 500);
} catch (Exception $e) {
    sendError($e->getMessage(), 500);
}
