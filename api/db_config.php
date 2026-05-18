<?php
// ============================================================
// WellCare — db_config.php  |  Centralised DB + Response Setup
// ============================================================

// ── CORS Headers ─────────────────────────────────────────────
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

header('Content-Type: application/json; charset=utf-8');

// ── PDO Connection ───────────────────────────────────────────
function getDBConnection(): PDO
{
    $host    = getenv('DB_HOST') ?: 'localhost';
    $port    = getenv('DB_PORT') ?: '3307';
    $dbName  = getenv('DB_NAME') ?: 'hospital_db';
    $user    = getenv('DB_USER') ?: 'root';
    $pass    = getenv('DB_PASS') ?: '';
    $charset = 'utf8mb4';

    $dsn     = "mysql:host={$host};port={$port};dbname={$dbName};charset={$charset}";
    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    try {
        return new PDO($dsn, $user, $pass, $options);
    } catch (PDOException $e) {
        sendError('Database connection failed: ' . $e->getMessage(), 500);
    }
}

// ── JSON Response Helpers ────────────────────────────────────
function sendJson(array $data, int $statusCode = 200): void
{
    http_response_code($statusCode);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    exit();
}

function sendError(string $message, int $statusCode = 400): void
{
    sendJson(['success' => false, 'message' => $message], $statusCode);
}

function sendSuccess($data = null, string $message = 'Success'): void
{
    $response = ['success' => true, 'message' => $message];
    if ($data !== null) {
        $response['data'] = $data;
    }
    sendJson($response);
}
