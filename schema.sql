-- ============================================================
-- WellCare Hospital Management System — Database Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS hospital_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE hospital_db;

-- ── Patients ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS patients (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(255)                      NOT NULL,
  age            INT                               NOT NULL,
  gender         ENUM('Male','Female','Other')     NOT NULL,
  contact        VARCHAR(20)                       NOT NULL,
  room_number    INT                               NOT NULL,
  avatar_url     VARCHAR(555)                      NULL DEFAULT NULL,
  status         ENUM('Admitted','Discharged')     NOT NULL DEFAULT 'Admitted',
  admission_date DATETIME                          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  discharge_date DATETIME                          NULL DEFAULT NULL,
  created_at     TIMESTAMP                         DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Medical Records ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS medical_records (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  patient_id   INT          NOT NULL,
  date         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  diagnosis    VARCHAR(500) NOT NULL,
  treatment    VARCHAR(500) NOT NULL,
  doctor_name  VARCHAR(255) NOT NULL,
  notes        TEXT         NULL,
  CONSTRAINT fk_patient
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Seed Data ────────────────────────────────────────────────
INSERT INTO patients
  (name, age, gender, contact, room_number, avatar_url, status, admission_date)
VALUES
  ('Sita Sharma', 32, 'Female', '9876543210', 104, NULL, 'Admitted', '2025-05-10 09:00:00'),
  ('Rahul Mehta', 45, 'Male',   '9123456780', 102, NULL, 'Discharged','2025-04-22 08:30:00'),
  ('Priya Nair',  28, 'Female', '9988776655', 110, NULL, 'Admitted', '2025-05-15 11:00:00');

UPDATE patients SET discharge_date = '2025-04-28 14:00:00' WHERE name = 'Rahul Mehta';

INSERT INTO medical_records
  (patient_id, date, diagnosis, treatment, doctor_name, notes)
VALUES
  (1, '2025-05-10 10:00:00', 'Seasonal Fever',     'Paracetamol 500mg twice daily, rest and hydration', 'Dr. Meera Patel',  'Patient responding well. Monitor temperature every 6 hrs.'),
  (1, '2025-05-12 11:30:00', 'Follow-up Evaluation','Continue medication, increase fluid intake',         'Dr. Meera Patel',  'Fever subsiding. Patient is stable.'),
  (2, '2025-04-22 09:00:00', 'Hypertension',        'Amlodipine 5mg once daily',                         'Dr. Suresh Kumar', 'BP monitored. Advised lifestyle changes.'),
  (3, '2025-05-15 12:00:00', 'Migraine',            'Sumatriptan 50mg, rest in dark room',               'Dr. Anjali Singh',  'Patient sensitive to light. Ensure quiet ward.');
