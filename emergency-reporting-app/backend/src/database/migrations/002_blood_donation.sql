-- =====================================================================
-- Migration 002: Blood Donation System
-- =====================================================================

ALTER TABLE users
  ADD COLUMN blood_group ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-') NULL,
  ADD COLUMN last_donation_date DATE NULL,
  ADD COLUMN reward_points INT NOT NULL DEFAULT 0,
  ADD COLUMN is_available_donor BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE blood_requests (
  id                 INT AUTO_INCREMENT PRIMARY KEY,
  requester_user_id  INT NOT NULL,
  blood_group        ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-') NOT NULL,
  units_needed       INT NOT NULL DEFAULT 1,
  urgency            ENUM('normal','urgent','critical') NOT NULL DEFAULT 'normal',
  hospital_name      VARCHAR(200) NOT NULL,
  patient_name       VARCHAR(150) NULL,      -- PRIVATE: never returned by the public feed endpoint
  patient_note       TEXT NULL,               -- PRIVATE: never returned by the public feed endpoint
  division_id        INT NULL,
  district_id        INT NULL,
  upazila_id         INT NULL,
  union_id           INT NULL,
  needed_by_date     DATE NULL,
  status             ENUM('open','donor_selected','completed','cancelled','expired') NOT NULL DEFAULT 'open',
  created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (requester_user_id) REFERENCES users(id),
  FOREIGN KEY (division_id) REFERENCES divisions(id),
  FOREIGN KEY (district_id) REFERENCES districts(id),
  FOREIGN KEY (upazila_id) REFERENCES upazilas(id),
  FOREIGN KEY (union_id) REFERENCES unions(id),
  INDEX idx_blood_requests_status (status),
  INDEX idx_blood_requests_group (blood_group),
  INDEX idx_blood_requests_district (district_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE blood_donor_interests (
  id                 INT AUTO_INCREMENT PRIMARY KEY,
  blood_request_id   INT NOT NULL,
  donor_user_id      INT NOT NULL,
  status             ENUM('interested','selected','not_selected','withdrawn') NOT NULL DEFAULT 'interested',
  created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (blood_request_id) REFERENCES blood_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (donor_user_id) REFERENCES users(id),
  UNIQUE KEY uq_blood_interest (blood_request_id, donor_user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE blood_donations (
  id                     INT AUTO_INCREMENT PRIMARY KEY,
  blood_request_id       INT NOT NULL,
  donor_user_id          INT NOT NULL,
  requester_confirmed    BOOLEAN NOT NULL DEFAULT FALSE,
  requester_confirmed_at TIMESTAMP NULL,
  donor_confirmed        BOOLEAN NOT NULL DEFAULT FALSE,
  donor_confirmed_at     TIMESTAMP NULL,
  status                 ENUM('pending_confirmation','confirmed','disputed','admin_resolved') NOT NULL DEFAULT 'pending_confirmation',
  admin_resolution_note  TEXT NULL,
  resolved_by_admin_id   INT NULL,
  resolved_at            TIMESTAMP NULL,
  created_at             TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (blood_request_id) REFERENCES blood_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (donor_user_id) REFERENCES users(id),
  FOREIGN KEY (resolved_by_admin_id) REFERENCES users(id),
  INDEX idx_blood_donations_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE reward_transactions (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT NOT NULL,
  points       INT NOT NULL,                 -- can be negative (redemption)
  type         ENUM('donation_bonus','first_donation_bonus','milestone_badge','redemption') NOT NULL,
  reference_id INT NULL,
  description  VARCHAR(255) NULL,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_reward_tx_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE reward_redemptions (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  user_id          INT NOT NULL,
  points_requested INT NOT NULL,
  note             VARCHAR(255) NULL,
  status           ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  admin_note       VARCHAR(255) NULL,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at      TIMESTAMP NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
