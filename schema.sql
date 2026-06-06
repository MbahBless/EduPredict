-- -----------------------------------------------------------------------------
-- SQL Schema Definition for MySQL Users Database in EduPredict
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password VARCHAR(255) NULL, -- Nullable to allow pure Google OAuth2 users
  google_id VARCHAR(255) NULL, -- Nullable to allow traditional email users
  avatar_url VARCHAR(255) NULL, -- Google user profile pictures
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Constraints and Unique Indices
  UNIQUE INDEX idx_users_email (email),
  UNIQUE INDEX idx_users_google_id (google_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Courses table: Credit values typical of the Cameroonian LMD credit system
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  course_code VARCHAR(20) NOT NULL UNIQUE, -- e.g., 'SWE304', 'CHM201'
  course_title VARCHAR(255) NOT NULL,
  credit_value INT NOT NULL CHECK (credit_value IN (2, 3, 4, 6)), -- typically 2, 3, 4, or 6 credits
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Academic records: Score tracking for LMD 30/70 weight system
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS academic_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id VARCHAR(50) NOT NULL,
  course_id INT NOT NULL,
  ca_score DECIMAL(5,2) NOT NULL, -- CA score out of 100 (weighted 30% in GPA evaluation)
  predicted_exam_score DECIMAL(5,2) NOT NULL, -- Predicted final exam score out of 100 (weighted 70% in GPA evaluation)
  predicted_total_mark DECIMAL(5,2) NOT NULL, -- (ca_score * 0.3) + (predicted_exam_score * 0.7)
  predicted_grade_point DECIMAL(3,2) NOT NULL, -- Grade Point 0.00 to 4.00 based on standard table
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  UNIQUE INDEX idx_student_course (student_id, course_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

