-- =====================================================================
-- Road Hazard & Emergency Reporting System — Database Schema
-- Engine: MySQL 8+ | Charset: utf8mb4 (supports Bengali text)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS emergency_reporting
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE emergency_reporting;

-- ---------------------------------------------------------------------
-- 1. Location hierarchy: Division -> District -> Upazila -> Union/Thana
-- ---------------------------------------------------------------------
CREATE TABLE divisions (
  id        INT PRIMARY KEY,
  name      VARCHAR(100) NOT NULL,
  bn_name   VARCHAR(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE districts (
  id            INT PRIMARY KEY,
  division_id   INT NOT NULL,
  name          VARCHAR(100) NOT NULL,
  bn_name       VARCHAR(100) NOT NULL,
  latitude      DECIMAL(10,7) NULL,
  longitude     DECIMAL(10,7) NULL,
  FOREIGN KEY (division_id) REFERENCES divisions(id),
  INDEX idx_districts_division (division_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE upazilas (
  id            INT PRIMARY KEY,
  district_id   INT NOT NULL,
  name          VARCHAR(100) NOT NULL,
  bn_name       VARCHAR(100) NOT NULL,
  FOREIGN KEY (district_id) REFERENCES districts(id),
  INDEX idx_upazilas_district (district_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE unions (
  id            INT PRIMARY KEY,
  upazila_id    INT NOT NULL,
  name          VARCHAR(100) NOT NULL,
  bn_name       VARCHAR(100) NOT NULL,
  FOREIGN KEY (upazila_id) REFERENCES upazilas(id),
  INDEX idx_unions_upazila (upazila_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------
-- 2. Users — Citizen (Google OAuth), Staff & Admin (email + password)
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id                 INT AUTO_INCREMENT PRIMARY KEY,
  name               VARCHAR(150) NOT NULL,
  email              VARCHAR(190) NOT NULL UNIQUE,
  phone              VARCHAR(20) NULL,
  google_id          VARCHAR(100) NULL UNIQUE,
  password_hash      VARCHAR(255) NULL,
  role               ENUM('citizen','staff','admin') NOT NULL DEFAULT 'citizen',
  profile_picture    VARCHAR(500) NULL,
  preferred_language ENUM('bn','en') NOT NULL DEFAULT 'bn',
  status             ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------
-- 3. Road Hazard & Accident Reports
-- ---------------------------------------------------------------------
CREATE TABLE reports (
  id                 INT AUTO_INCREMENT PRIMARY KEY,
  user_id            INT NOT NULL,
  category           ENUM('pothole','waterlogging','broken_light','fallen_tree','accident','others') NOT NULL,
  description        TEXT NOT NULL,
  reference_link     VARCHAR(500) NULL,
  photo_url          VARCHAR(500) NULL,
  division_id        INT NULL,
  district_id        INT NULL,
  upazila_id         INT NULL,
  union_id           INT NULL,
  latitude           DECIMAL(10,7) NULL,
  longitude          DECIMAL(10,7) NULL,
  severity           ENUM('minor','moderate','major','fatal') NULL,
  vehicles_involved   INT NULL,
  injuries           BOOLEAN NULL,
  status             ENUM('pending','under_review','in_progress','resolved') NOT NULL DEFAULT 'pending',
  assigned_staff_id  INT NULL,
  created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (assigned_staff_id) REFERENCES users(id),
  FOREIGN KEY (division_id) REFERENCES divisions(id),
  FOREIGN KEY (district_id) REFERENCES districts(id),
  FOREIGN KEY (upazila_id) REFERENCES upazilas(id),
  FOREIGN KEY (union_id) REFERENCES unions(id),
  INDEX idx_reports_status (status),
  INDEX idx_reports_category (category),
  INDEX idx_reports_district (district_id),
  INDEX idx_reports_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Crowd verification / upvote — one vote per user per report
CREATE TABLE report_votes (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  report_id   INT NOT NULL,
  user_id     INT NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id),
  UNIQUE KEY uq_report_vote (report_id, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Resolution feedback / rating for reports
CREATE TABLE report_feedback (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  report_id   INT NOT NULL,
  user_id     INT NOT NULL,
  rating      TINYINT NOT NULL,
  comment     TEXT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT chk_report_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------
-- 4. Emergency Directory (Ambulance / Police / Fire / 999 / Hospital)
-- ---------------------------------------------------------------------
CREATE TABLE emergency_directory (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  service_type  ENUM('ambulance','police','fire','hospital','other') NOT NULL,
  name          VARCHAR(150) NOT NULL,
  phone         VARCHAR(30) NOT NULL,
  district_id   INT NULL,
  address       VARCHAR(255) NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (district_id) REFERENCES districts(id),
  INDEX idx_directory_type (service_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------
-- 5. Emergency Requests (normal request + guest SOS)
-- ---------------------------------------------------------------------
CREATE TABLE emergency_requests (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  user_id          INT NULL,
  guest_name       VARCHAR(150) NULL,
  guest_phone      VARCHAR(20) NULL,
  tracking_code    VARCHAR(20) NOT NULL UNIQUE,
  emergency_type   ENUM('accident','medical','fire','police','other') NOT NULL,
  description      TEXT NULL,
  latitude         DECIMAL(10,7) NULL,
  longitude        DECIMAL(10,7) NULL,
  status           ENUM('pending','dispatched','completed') NOT NULL DEFAULT 'pending',
  assigned_staff_id INT NULL,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (assigned_staff_id) REFERENCES users(id),
  INDEX idx_requests_status (status),
  INDEX idx_requests_tracking (tracking_code),
  CONSTRAINT chk_requester CHECK (user_id IS NOT NULL OR (guest_name IS NOT NULL AND guest_phone IS NOT NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE request_feedback (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  request_id  INT NOT NULL,
  user_id     INT NULL,
  rating      TINYINT NOT NULL,
  comment     TEXT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (request_id) REFERENCES emergency_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT chk_request_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------
-- 6. Notifications (in-app, bell icon)
-- ---------------------------------------------------------------------
CREATE TABLE notifications (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  message     VARCHAR(255) NOT NULL,
  type        VARCHAR(50) NOT NULL,
  related_id  INT NULL,
  is_read     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notifications_user (user_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
