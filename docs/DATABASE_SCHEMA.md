# MariaDB Database Schema - Local 39 Apprenticeship System

## Overview
This document defines the complete MariaDB database schema for the Local 39 Stationary Engineers Apprenticeship Management System.

---

## Database Configuration

```sql
CREATE DATABASE local39_apprenticeship
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE local39_apprenticeship;
```

---

## 1. USERS TABLE (Authentication & Authorization)

```sql
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255),
  user_type ENUM(
    'Applicant',
    'Admin',
    'Coordinator',
    'VerificationStaff',
    'Proctor',
    'Employer',
    'UnionHall'
  ) DEFAULT 'Applicant',
  phone_number VARCHAR(20),
  company_name VARCHAR(255), -- For Employer type
  email_verified BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  last_login_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_email (email),
  INDEX idx_user_type (user_type),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB;
```

**Relationships:**
- One user can have one application (applications.created_by)
- One user (Admin) can verify many applications (applications.verified_by)

---

## 2. APPLICATIONS TABLE (Core Apprenticeship Applications)

```sql
CREATE TABLE applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),

  -- Application Tracking
  application_number INT UNIQUE NOT NULL,
  status ENUM(
    'Submitted',
    'VerificationPending',
    'Verified',
    'ExamScheduled',
    'ExamCompleted',
    'Ranked',
    'Eligible',
    'Dispatched',
    'Indentured'
  ) DEFAULT 'Submitted',
  walk_in_number INT,

  -- Personal Information
  first_name VARCHAR(100) NOT NULL,
  middle_name VARCHAR(100),
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone_number VARCHAR(20) NOT NULL,
  alternate_phone VARCHAR(20),
  date_of_birth DATE NOT NULL,
  ssn_last_four VARCHAR(4) NOT NULL,

  -- Address
  street_address VARCHAR(255) NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(50) NOT NULL,
  zip_code VARCHAR(10) NOT NULL,

  -- Location Preferences
  primary_location ENUM('San Francisco', 'Sacramento', 'Fresno', 'Reno') NOT NULL,
  secondary_location ENUM('San Francisco', 'Sacramento', 'Fresno', 'Reno'),
  willing_to_relocate BOOLEAN DEFAULT FALSE,

  -- Classification Preferences (JSON array)
  classification_preferences JSON,
  -- Example: ["Stationary Engineer", "Wastewater Treatment"]

  -- Education
  education_level ENUM(
    'High School Diploma',
    'GED',
    'Some College',
    'Associates Degree',
    'Bachelors Degree',
    'Higher'
  ) NOT NULL,
  high_school_name VARCHAR(255),
  graduation_year INT,
  additional_education TEXT,

  -- Employment
  current_employer VARCHAR(255),
  current_position VARCHAR(255),
  years_of_experience DECIMAL(4,1),
  relevant_experience TEXT,

  -- Military Service
  military_service BOOLEAN DEFAULT FALSE,
  military_branch ENUM('Army', 'Navy', 'Air Force', 'Marines', 'Coast Guard', 'National Guard'),
  military_rank VARCHAR(100),
  service_dates VARCHAR(100),
  honorable_discharge BOOLEAN,

  -- Demographics (Optional - for tracking/reporting)
  gender ENUM('Male', 'Female', 'Non-binary', 'Prefer not to say'),
  ethnicity VARCHAR(100),
  veteran_status BOOLEAN DEFAULT FALSE,

  -- Disability Accommodation
  needs_accommodation BOOLEAN DEFAULT FALSE,
  accommodation_details TEXT,

  -- Documents
  diploma_url VARCHAR(500),
  photo_id_url VARCHAR(500),
  applicant_photo_url VARCHAR(500),
  photo_locked BOOLEAN DEFAULT FALSE,
  custom_documents JSON,
  -- Example: [{"name": "License", "url": "...", "uploaded_at": "...", "uploaded_by": "admin@..."}]

  -- Verification
  checked_in_at DATETIME,
  verified_at DATETIME,
  verified_by VARCHAR(255), -- Admin email

  -- Exam Assignment
  exam_session_id INT,

  -- Admin Notes
  admin_notes TEXT,

  -- Audit Fields
  created_by VARCHAR(255) NOT NULL, -- User email
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_application_number (application_number),
  INDEX idx_status (status),
  INDEX idx_created_by (created_by),
  INDEX idx_primary_location (primary_location),
  INDEX idx_walk_in_number (walk_in_number),
  INDEX idx_created_at (created_at),

  FOREIGN KEY (exam_session_id) REFERENCES exam_sessions(id) ON DELETE SET NULL
) ENGINE=InnoDB;
```

**Relationships:**
- Many applications → One exam_session (exam_session_id)
- One application → One user (created_by = users.email)
- One application → Many exam_attempts
- One application → One ranking

---

## 3. EXAM_SESSIONS TABLE (Scheduled Exam Sessions)

```sql
CREATE TABLE exam_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),

  location ENUM('San Francisco', 'Sacramento', 'Fresno', 'Reno') NOT NULL,
  session_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  room_number VARCHAR(50),
  capacity INT DEFAULT 30,

  status ENUM('Scheduled', 'InProgress', 'Completed', 'Cancelled') DEFAULT 'Scheduled',

  proctor_email VARCHAR(255),

  -- Audit Fields
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_session_date (session_date),
  INDEX idx_location (location),
  INDEX idx_status (status)
) ENGINE=InnoDB;
```

**Relationships:**
- One exam_session → Many applications
- One exam_session → Many exam_attempts

---

## 4. QUESTIONS TABLE (Exam Question Bank)

```sql
CREATE TABLE questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),

  section_number INT NOT NULL, -- 1-5
  -- 1: Reading Comprehension (25 questions)
  -- 2: Math Computation (15 questions)
  -- 3: Applied Mathematics (25 questions)
  -- 4: Language (25 questions)
  -- 5: Apprenticeship Aptitude (36 questions)

  question_text TEXT NOT NULL,

  option_a TEXT NOT NULL,
  option_b TEXT NOT NULL,
  option_c TEXT NOT NULL,
  option_d TEXT NOT NULL,

  correct_answer ENUM('A', 'B', 'C', 'D') NOT NULL,

  difficulty_level ENUM('Easy', 'Medium', 'Hard') DEFAULT 'Medium',

  is_active BOOLEAN DEFAULT TRUE,

  -- Audit Fields
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_section_number (section_number),
  INDEX idx_is_active (is_active),
  INDEX idx_difficulty_level (difficulty_level)
) ENGINE=InnoDB;
```

**Relationships:**
- One question → Many exam_responses

---

## 5. EXAM_ATTEMPTS TABLE (Individual Exam Attempts)

```sql
CREATE TABLE exam_attempts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),

  application_id INT NOT NULL,
  exam_session_id INT,

  -- Timing
  started_at DATETIME NOT NULL,
  completed_at DATETIME,

  -- Progress
  status ENUM('InProgress', 'Completed', 'Abandoned') DEFAULT 'InProgress',
  current_section INT DEFAULT 1,

  -- Scores by Section
  reading_score INT, -- Out of 25
  math_computation_score INT, -- Out of 15
  applied_math_score INT, -- Out of 25
  language_score INT, -- Out of 25
  aptitude_score INT, -- Out of 36
  total_score INT, -- Out of 126

  -- Audit Fields
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_application_id (application_id),
  INDEX idx_exam_session_id (exam_session_id),
  INDEX idx_status (status),

  FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
  FOREIGN KEY (exam_session_id) REFERENCES exam_sessions(id) ON DELETE SET NULL
) ENGINE=InnoDB;
```

**Relationships:**
- Many exam_attempts → One application
- Many exam_attempts → One exam_session
- One exam_attempt → Many exam_responses
- One exam_attempt → One ranking

---

## 6. EXAM_RESPONSES TABLE (Individual Question Responses)

```sql
CREATE TABLE exam_responses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),

  exam_attempt_id INT NOT NULL,
  question_id INT NOT NULL,

  section_number INT NOT NULL,
  question_number INT NOT NULL, -- 1-based position within section

  selected_answer ENUM('A', 'B', 'C', 'D'),
  is_correct BOOLEAN,

  flagged BOOLEAN DEFAULT FALSE, -- For review

  answered_at DATETIME NOT NULL,

  INDEX idx_exam_attempt_id (exam_attempt_id),
  INDEX idx_question_id (question_id),
  INDEX idx_section_number (section_number),

  FOREIGN KEY (exam_attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,

  UNIQUE KEY unique_attempt_question (exam_attempt_id, question_id)
) ENGINE=InnoDB;
```

**Relationships:**
- Many exam_responses → One exam_attempt
- Many exam_responses → One question

---

## 7. RANKINGS TABLE (Candidate Rankings)

```sql
CREATE TABLE rankings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),

  application_id INT UNIQUE NOT NULL,
  exam_attempt_id INT UNIQUE NOT NULL,

  location ENUM('San Francisco', 'Sacramento', 'Fresno', 'Reno') NOT NULL,

  total_score INT NOT NULL, -- Out of 126
  application_number INT NOT NULL,
  walk_in_number INT,

  combined_rank INT, -- Final rank: sorted by walk_in_number, total_score, application_number

  is_passing BOOLEAN NOT NULL, -- TRUE if total_score >= 72
  is_eligible BOOLEAN DEFAULT TRUE,

  expires_at DATE, -- 2 years from exam date

  -- Audit Fields
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_location (location),
  INDEX idx_combined_rank (combined_rank),
  INDEX idx_is_passing (is_passing),
  INDEX idx_is_eligible (is_eligible),
  INDEX idx_application_id (application_id),

  FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
  FOREIGN KEY (exam_attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE
) ENGINE=InnoDB;
```

**Relationships:**
- One ranking → One application
- One ranking → One exam_attempt

---

## 8. FILES TABLE (File Upload Management)

```sql
CREATE TABLE files (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),

  original_filename VARCHAR(255) NOT NULL,
  stored_filename VARCHAR(255) UNIQUE NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_url VARCHAR(500) NOT NULL,

  file_type ENUM('diploma', 'photo_id', 'applicant_photo', 'custom_document', 'csv_import', 'other') NOT NULL,
  mime_type VARCHAR(100),
  file_size INT, -- In bytes

  -- Association
  related_entity_type VARCHAR(50), -- 'application', 'user', etc.
  related_entity_id INT,

  uploaded_by VARCHAR(255), -- User email
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  is_deleted BOOLEAN DEFAULT FALSE,
  deleted_at DATETIME,

  INDEX idx_related_entity (related_entity_type, related_entity_id),
  INDEX idx_uploaded_by (uploaded_by),
  INDEX idx_file_type (file_type)
) ENGINE=InnoDB;
```

**Purpose:**
- Track all uploaded files
- Enable file management and cleanup
- Provide audit trail

---

## 9. EMAIL_LOG TABLE (Email Tracking)

```sql
CREATE TABLE email_log (
  id INT AUTO_INCREMENT PRIMARY KEY,

  recipient_email VARCHAR(255) NOT NULL,
  subject VARCHAR(500) NOT NULL,
  body TEXT NOT NULL,

  status ENUM('pending', 'sent', 'failed') DEFAULT 'pending',
  error_message TEXT,

  sent_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_recipient (recipient_email),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB;
```

**Purpose:**
- Track all emails sent
- Retry failed emails
- Audit trail

---

## 10. SESSIONS TABLE (User Sessions / JWT Tokens)

```sql
CREATE TABLE sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,

  user_id INT NOT NULL,
  token VARCHAR(500) UNIQUE NOT NULL,

  ip_address VARCHAR(45),
  user_agent TEXT,

  expires_at DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_activity DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_token (token),
  INDEX idx_user_id (user_id),
  INDEX idx_expires_at (expires_at),

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
```

**Purpose:**
- Manage user authentication sessions
- Support JWT token validation
- Track user activity

---

## FUTURE TABLES (Phase 4)

### 11. DISPATCH_REQUESTS TABLE

```sql
CREATE TABLE dispatch_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),

  employer_id INT NOT NULL,

  classification_needed ENUM(
    'Stationary Engineer',
    'Wastewater Treatment',
    'Water Treatment',
    'Biomedical Equipment'
  ) NOT NULL,

  location ENUM('San Francisco', 'Sacramento', 'Fresno', 'Reno') NOT NULL,

  positions_needed INT DEFAULT 1,

  start_date DATE NOT NULL,
  job_description TEXT,

  status ENUM('Open', 'Filled', 'Cancelled') DEFAULT 'Open',

  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_status (status),
  INDEX idx_location (location),

  FOREIGN KEY (employer_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
```

### 12. DISPATCH_CANDIDATES TABLE

```sql
CREATE TABLE dispatch_candidates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),

  dispatch_request_id INT NOT NULL,
  ranking_id INT NOT NULL,

  status ENUM('Contacted', 'Accepted', 'Declined', 'NoResponse') DEFAULT 'Contacted',

  contacted_at DATETIME,
  response_at DATETIME,
  notes TEXT,

  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_dispatch_request_id (dispatch_request_id),
  INDEX idx_ranking_id (ranking_id),
  INDEX idx_status (status),

  FOREIGN KEY (dispatch_request_id) REFERENCES dispatch_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (ranking_id) REFERENCES rankings(id) ON DELETE CASCADE,

  UNIQUE KEY unique_dispatch_candidate (dispatch_request_id, ranking_id)
) ENGINE=InnoDB;
```

### 13. INDENTURES TABLE

```sql
CREATE TABLE indentures (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),

  application_id INT UNIQUE NOT NULL,
  employer_id INT NOT NULL,

  start_date DATE NOT NULL,
  expected_completion_date DATE NOT NULL,

  classification ENUM(
    'Stationary Engineer',
    'Wastewater Treatment',
    'Water Treatment',
    'Biomedical Equipment'
  ) NOT NULL,

  status ENUM('Active', 'Completed', 'Terminated') DEFAULT 'Active',

  hours_completed DECIMAL(8,2) DEFAULT 0,
  hours_required DECIMAL(8,2) DEFAULT 7200,

  contract_url VARCHAR(500),

  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_status (status),
  INDEX idx_application_id (application_id),

  FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
  FOREIGN KEY (employer_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
```

### 14. SIGNATURES TABLE

```sql
CREATE TABLE signatures (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),

  indenture_id INT NOT NULL,

  signer_type ENUM('Apprentice', 'Employer', 'UnionRep', 'Admin') NOT NULL,
  signer_email VARCHAR(255) NOT NULL,
  signer_name VARCHAR(255) NOT NULL,

  signature_data TEXT, -- Base64 signature image or digital signature
  signature_url VARCHAR(500),

  signed_at DATETIME NOT NULL,
  ip_address VARCHAR(45),

  INDEX idx_indenture_id (indenture_id),
  INDEX idx_signer_email (signer_email),

  FOREIGN KEY (indenture_id) REFERENCES indentures(id) ON DELETE CASCADE
) ENGINE=InnoDB;
```

---

## Database Indexes Summary

**Performance Optimization:**
- All foreign keys have indexes
- Common filter fields (status, location, dates) are indexed
- Email fields used for lookups are indexed
- Created_at fields for sorting are indexed

**Index Types:**
- PRIMARY KEY: Auto-increment ID
- UNIQUE: Email, application_number, UUID
- FOREIGN KEY: All relationships
- COMPOSITE: unique_attempt_question, unique_dispatch_candidate

---

## Sample Data Relationships

```
User (Applicant)
  └─→ Application
       ├─→ Exam Session (assigned)
       ├─→ Exam Attempt
       │    └─→ Exam Responses (126 answers)
       │         └─→ Questions (126 questions)
       └─→ Ranking (if passed exam)

User (Admin)
  └─→ Applications (verified_by)

User (Employer) [Phase 4]
  └─→ Dispatch Requests
       └─→ Dispatch Candidates
            └─→ Rankings
  └─→ Indentures
       └─→ Signatures
```

---

## Data Integrity Rules

1. **Cascading Deletes:**
   - Delete User → Delete Sessions
   - Delete Application → Delete Exam Attempts → Delete Exam Responses
   - Delete Application → Delete Ranking
   - Delete Exam Attempt → Delete Exam Responses

2. **Set NULL on Delete:**
   - Delete Exam Session → Set applications.exam_session_id = NULL
   - Delete Exam Session → Set exam_attempts.exam_session_id = NULL

3. **Unique Constraints:**
   - One application per user (applications.created_by unique)
   - One ranking per application (rankings.application_id unique)
   - One ranking per exam attempt (rankings.exam_attempt_id unique)
   - One response per question per attempt (exam_responses unique)

---

## Storage Estimates

**Small Installation (500 applicants/year):**
- applications: ~10 KB/row × 500 = 5 MB/year
- exam_attempts: ~1 KB/row × 500 = 0.5 MB/year
- exam_responses: ~100 bytes/row × 63,000 = 6 MB/year
- rankings: ~500 bytes/row × 350 = 0.175 MB/year
- **Total:** ~12 MB/year + files

**Large Installation (5000 applicants/year):**
- **Total:** ~120 MB/year + files

**File Storage:**
- 2 files/applicant × 2 MB/file × 5000 = 20 GB/year

---

## Backup Strategy

**Recommended:**
1. **Daily Full Backup:** Complete database dump
2. **Hourly Incremental:** Binary log backups
3. **File Backup:** Separate file storage backup
4. **Retention:** 30 days rolling, yearly archives

---

## Security Considerations

1. **Password Storage:** Use PHP `password_hash()` with bcrypt
2. **File Permissions:** Restrict file directory access
3. **SQL Injection:** Use prepared statements exclusively
4. **XSS Prevention:** Sanitize all output
5. **HTTPS Only:** All connections encrypted
6. **Session Security:** Secure, HTTPOnly cookies
7. **Rate Limiting:** Prevent brute force attacks

---

## Database Maintenance

**Regular Tasks:**
1. `OPTIMIZE TABLE` monthly
2. `ANALYZE TABLE` weekly
3. Remove old sessions daily
4. Archive completed indentures yearly
5. Purge expired rankings (>2 years)

---

This schema provides a robust foundation for the Local 39 Apprenticeship Management System with room for future expansion.
