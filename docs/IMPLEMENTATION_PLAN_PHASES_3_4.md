# Implementation Plan - Phases 3 & 4
## Local 39 Apprenticeship System

*Continuation of IMPLEMENTATION_PLAN.md*

---

# PHASE 3: ADMIN FEATURES

**Goal:** Implement admin dashboard, application review, verification system, and exam session management.

**Duration:** 2-3 weeks

---

## Phase 3.1: Exam Sessions & Questions

### Step 40: Create Exam Tables

Create `database/migrations/006_create_exam_sessions_table.sql`:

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

  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_session_date (session_date),
  INDEX idx_location (location),
  INDEX idx_status (status)
) ENGINE=InnoDB;
```

Create `database/migrations/007_create_questions_table.sql`:

```sql
CREATE TABLE questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),

  section_number INT NOT NULL,
  question_text TEXT NOT NULL,

  option_a TEXT NOT NULL,
  option_b TEXT NOT NULL,
  option_c TEXT NOT NULL,
  option_d TEXT NOT NULL,

  correct_answer ENUM('A', 'B', 'C', 'D') NOT NULL,
  difficulty_level ENUM('Easy', 'Medium', 'Hard') DEFAULT 'Medium',

  is_active BOOLEAN DEFAULT TRUE,

  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_section_number (section_number),
  INDEX idx_is_active (is_active),
  INDEX idx_difficulty_level (difficulty_level)
) ENGINE=InnoDB;
```

Run migrations:
```bash
mysql -u local39_user -p local39_apprenticeship < database/migrations/006_create_exam_sessions_table.sql
mysql -u local39_user -p local39_apprenticeship < database/migrations/007_create_questions_table.sql
```

### Step 41: Add Foreign Key to Applications

Create `database/migrations/008_add_exam_session_fk.sql`:

```sql
ALTER TABLE applications
ADD CONSTRAINT fk_exam_session
FOREIGN KEY (exam_session_id) REFERENCES exam_sessions(id) ON DELETE SET NULL;
```

Run migration:
```bash
mysql -u local39_user -p local39_apprenticeship < database/migrations/008_add_exam_session_fk.sql
```

### Step 42: Create Models

`src/Models/ExamSession.php`:

```php
<?php
namespace App\Models;

class ExamSession extends Model {
    protected static $table = 'exam_sessions';
    protected static $fillable = [
        'location', 'session_date', 'start_time', 'end_time',
        'room_number', 'capacity', 'status', 'proctor_email'
    ];
}
```

`src/Models/Question.php`:

```php
<?php
namespace App\Models;

class Question extends Model {
    protected static $table = 'questions';
    protected static $fillable = [
        'section_number', 'question_text',
        'option_a', 'option_b', 'option_c', 'option_d',
        'correct_answer', 'difficulty_level', 'is_active'
    ];

    public static function bulkCreate(array $questions) {
        $instance = new static();
        $pdo = $instance->pdo;

        $pdo->beginTransaction();

        try {
            foreach ($questions as $questionData) {
                static::create($questionData);
            }
            $pdo->commit();
            return true;
        } catch (\Exception $e) {
            $pdo->rollBack();
            throw $e;
        }
    }

    public static function getBySection($sectionNumber) {
        return static::filter([
            'section_number' => $sectionNumber,
            'is_active' => 1
        ]);
    }
}
```

### Step 43: Create Controllers

`src/Controllers/ExamSessionController.php`:

```php
<?php
namespace App\Controllers;

use App\Models\ExamSession;
use App\Utils\Response;

class ExamSessionController {
    public function getAll($user) {
        $this->requireAdmin($user);

        $sessions = ExamSession::all('-session_date');
        $result = array_map(fn($s) => $s->toArray(), $sessions);

        Response::json($result);
    }

    public function getById($user, $id) {
        $this->requireAdmin($user);

        $session = ExamSession::find($id);
        if (!$session) {
            Response::error('Exam session not found', 404);
        }

        Response::json($session->toArray());
    }

    public function create($user) {
        $this->requireAdmin($user);

        $data = json_decode(file_get_contents('php://input'), true);

        $required = ['location', 'session_date', 'start_time', 'end_time'];
        foreach ($required as $field) {
            if (empty($data[$field])) {
                Response::error("Required field missing: $field", 400);
            }
        }

        try {
            $session = ExamSession::create($data);
            Response::json($session->toArray(), 201);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    public function update($user, $id) {
        $this->requireAdmin($user);

        $data = json_decode(file_get_contents('php://input'), true);
        $session = ExamSession::find($id);

        if (!$session) {
            Response::error('Exam session not found', 404);
        }

        try {
            $session->update($data);
            Response::json($session->toArray());
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    private function requireAdmin($user) {
        $allowedTypes = ['Admin', 'Coordinator', 'Proctor'];
        if (!in_array($user->user_type, $allowedTypes)) {
            Response::error('Unauthorized', 403);
        }
    }
}
```

`src/Controllers/QuestionController.php`:

```php
<?php
namespace App\Controllers;

use App\Models\Question;
use App\Services\CsvImportService;
use App\Utils\Response;

class QuestionController {
    private $csvService;

    public function __construct() {
        $this->csvService = new CsvImportService();
    }

    public function getAll($user) {
        $this->requireAdmin($user);

        $questions = Question::all('section_number');
        $result = array_map(fn($q) => $q->toArray(), $questions);

        Response::json($result);
    }

    public function getById($user, $id) {
        $this->requireAdmin($user);

        $question = Question::find($id);
        if (!$question) {
            Response::error('Question not found', 404);
        }

        Response::json($question->toArray());
    }

    public function create($user) {
        $this->requireAdmin($user);

        $data = json_decode(file_get_contents('php://input'), true);

        $required = ['section_number', 'question_text', 'option_a',
                     'option_b', 'option_c', 'option_d', 'correct_answer'];

        foreach ($required as $field) {
            if (empty($data[$field])) {
                Response::error("Required field missing: $field", 400);
            }
        }

        try {
            $question = Question::create($data);
            Response::json($question->toArray(), 201);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    public function delete($user, $id) {
        $this->requireAdmin($user);

        $question = Question::find($id);
        if (!$question) {
            Response::error('Question not found', 404);
        }

        try {
            $question->delete();
            Response::json(['message' => 'Question deleted']);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    public function importCsv($user) {
        $this->requireAdmin($user);

        if (!isset($_FILES['file'])) {
            Response::error('No CSV file provided', 400);
        }

        try {
            $result = $this->csvService->importQuestions($_FILES['file']);
            Response::json($result);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    private function requireAdmin($user) {
        $allowedTypes = ['Admin', 'Coordinator'];
        if (!in_array($user->user_type, $allowedTypes)) {
            Response::error('Unauthorized', 403);
        }
    }
}
```

### Step 44: Create CSV Import Service

`src/Services/CsvImportService.php`:

```php
<?php
namespace App\Services;

use App\Models\Question;
use League\Csv\Reader;

class CsvImportService {
    public function importQuestions($file) {
        // Move uploaded file to temp location
        $tempPath = sys_get_temp_dir() . '/' . uniqid() . '.csv';
        move_uploaded_file($file['tmp_name'], $tempPath);

        try {
            // Read CSV
            $csv = Reader::createFromPath($tempPath, 'r');
            $csv->setHeaderOffset(0);

            // Validate headers
            $expectedHeaders = [
                'section_number', 'question_text', 'option_a', 'option_b',
                'option_c', 'option_d', 'correct_answer', 'difficulty_level'
            ];

            $headers = $csv->getHeader();
            $missingHeaders = array_diff($expectedHeaders, $headers);

            if (!empty($missingHeaders)) {
                throw new \Exception('Missing required headers: ' . implode(', ', $missingHeaders));
            }

            // Parse and validate records
            $questions = [];
            foreach ($csv->getRecords() as $index => $record) {
                $question = $this->parseQuestionRow($record, $index + 2); // +2 for header and 1-based indexing
                $questions[] = $question;
            }

            // Bulk insert in batches
            $batches = array_chunk($questions, 50);
            $imported = 0;

            foreach ($batches as $batch) {
                Question::bulkCreate($batch);
                $imported += count($batch);
            }

            // Clean up temp file
            unlink($tempPath);

            return [
                'success' => true,
                'imported_count' => $imported,
                'total_questions' => count($questions)
            ];

        } catch (\Exception $e) {
            // Clean up temp file on error
            if (file_exists($tempPath)) {
                unlink($tempPath);
            }
            throw $e;
        }
    }

    private function parseQuestionRow($record, $lineNumber) {
        // Validate section number
        $sectionNumber = intval($record['section_number']);
        if ($sectionNumber < 1 || $sectionNumber > 5) {
            throw new \Exception("Invalid section_number on line $lineNumber: must be 1-5");
        }

        // Validate correct answer
        $correctAnswer = strtoupper(trim($record['correct_answer']));
        if (!in_array($correctAnswer, ['A', 'B', 'C', 'D'])) {
            throw new \Exception("Invalid correct_answer on line $lineNumber: must be A, B, C, or D");
        }

        // Validate difficulty level
        $difficultyLevel = ucfirst(strtolower(trim($record['difficulty_level'] ?? 'Medium')));
        if (!in_array($difficultyLevel, ['Easy', 'Medium', 'Hard'])) {
            $difficultyLevel = 'Medium';
        }

        // Validate required fields
        $required = ['question_text', 'option_a', 'option_b', 'option_c', 'option_d'];
        foreach ($required as $field) {
            if (empty(trim($record[$field]))) {
                throw new \Exception("Required field '$field' is empty on line $lineNumber");
            }
        }

        return [
            'section_number' => $sectionNumber,
            'question_text' => trim($record['question_text']),
            'option_a' => trim($record['option_a']),
            'option_b' => trim($record['option_b']),
            'option_c' => trim($record['option_c']),
            'option_d' => trim($record['option_d']),
            'correct_answer' => $correctAnswer,
            'difficulty_level' => $difficultyLevel,
            'is_active' => true
        ];
    }
}
```

### Step 45: Add Routes

Add to `public/index.php`:

```php
// Exam Sessions
$router->addRoute('GET', '/exam-sessions', function($user) {
    $controller = new \App\Controllers\ExamSessionController();
    $controller->getAll($user);
}, true);

$router->addRoute('GET', '/exam-sessions/{id}', function($user, $id) {
    $controller = new \App\Controllers\ExamSessionController();
    $controller->getById($user, $id);
}, true);

$router->addRoute('POST', '/exam-sessions', function($user) {
    $controller = new \App\Controllers\ExamSessionController();
    $controller->create($user);
}, true);

$router->addRoute('PUT', '/exam-sessions/{id}', function($user, $id) {
    $controller = new \App\Controllers\ExamSessionController();
    $controller->update($user, $id);
}, true);

// Questions
$router->addRoute('GET', '/questions', function($user) {
    $controller = new \App\Controllers\QuestionController();
    $controller->getAll($user);
}, true);

$router->addRoute('GET', '/questions/{id}', function($user, $id) {
    $controller = new \App\Controllers\QuestionController();
    $controller->getById($user, $id);
}, true);

$router->addRoute('POST', '/questions', function($user) {
    $controller = new \App\Controllers\QuestionController();
    $controller->create($user);
}, true);

$router->addRoute('DELETE', '/questions/{id}', function($user, $id) {
    $controller = new \App\Controllers\QuestionController();
    $controller->delete($user, $id);
}, true);

$router->addRoute('POST', '/questions/import-csv', function($user) {
    $controller = new \App\Controllers\QuestionController();
    $controller->importCsv($user);
}, true);
```

### Step 46: Update Frontend API Client

Add to `src/api/base44Client.js`:

```javascript
  entities = {
    // ... existing Application code ...

    ExamSession: {
      list: async (orderBy = '-session_date', limit = null) => {
        const params = new URLSearchParams();
        if (orderBy) params.append('orderBy', orderBy);
        if (limit) params.append('limit', limit);

        return await this.request(`/exam-sessions?${params}`);
      },

      find: async (id) => {
        return await this.request(`/exam-sessions/${id}`);
      },

      create: async (data) => {
        return await this.request('/exam-sessions', {
          method: 'POST',
          body: JSON.stringify(data)
        });
      },

      update: async (id, data) => {
        return await this.request(`/exam-sessions/${id}`, {
          method: 'PUT',
          body: JSON.stringify(data)
        });
      }
    },

    Question: {
      list: async () => {
        return await this.request('/questions');
      },

      find: async (id) => {
        return await this.request(`/questions/${id}`);
      },

      create: async (data) => {
        return await this.request('/questions', {
          method: 'POST',
          body: JSON.stringify(data)
        });
      },

      delete: async (id) => {
        return await this.request(`/questions/${id}`, {
          method: 'DELETE'
        });
      },

      bulkCreate: async (questions) => {
        // For CSV import
        const results = [];
        for (const question of questions) {
          const result = await this.entities.Question.create(question);
          results.push(result);
        }
        return results;
      }
    }
  };

  integrations = {
    Core: {
      // ... existing UploadFile code ...

      ExtractDataFromUploadedFile: async ({ file_url, json_schema }) => {
        // For CSV import, we'll handle this server-side via importCsv
        // This is a placeholder to match Base44 API structure
        return {
          status: 'handled_server_side',
          message: 'Use the /questions/import-csv endpoint instead'
        };
      }
    }
  };
```

---

## Phase 3.2: Admin Dashboard & Verification

### Step 47: Add Email Notification Methods

Update `src/Services/EmailService.php`:

```php
public function sendDocumentVerificationConfirmation($application) {
    $subject = "Documents Verified - Local 39 Apprenticeship";

    $body = "
        <h2>Documents Verified</h2>
        <p>Dear {$application->first_name} {$application->last_name},</p>
        <p>Your documents have been verified successfully!</p>

        <h3>Next Steps:</h3>
        <p>You will receive your exam assignment within the next few days.</p>

        <p>Please wait for further instructions via email.</p>

        <p>If you have any questions, please contact us at (415) 285-3939.</p>

        <p>Best regards,<br>
        Local 39 Training Department</p>
    ";

    return $this->send($application->email, $subject, $body);
}

public function sendExamAssignment($application, $examSession) {
    $subject = "Exam Scheduled - Local 39 Apprenticeship";

    $sessionDate = date('F j, Y', strtotime($examSession->session_date));

    $body = "
        <h2>Exam Scheduled</h2>
        <p>Dear {$application->first_name} {$application->last_name},</p>
        <p>Your apprenticeship exam has been scheduled!</p>

        <h3>Exam Details:</h3>
        <ul>
            <li><strong>Date:</strong> {$sessionDate}</li>
            <li><strong>Time:</strong> {$examSession->start_time} - {$examSession->end_time}</li>
            <li><strong>Location:</strong> {$examSession->location}</li>
            <li><strong>Room:</strong> {$examSession->room_number}</li>
        </ul>

        <h3>Important Instructions:</h3>
        <ul>
            <li>Arrive 15 minutes early for check-in</li>
            <li>Bring a valid photo ID</li>
            <li>Bring #2 pencils</li>
            <li>No electronic devices allowed</li>
        </ul>

        <h3>Exam Information:</h3>
        <ul>
            <li>Total Questions: 126</li>
            <li>Duration: Approximately 97 minutes</li>
            <li>Passing Score: 72 or higher</li>
            <li>Sections: Reading, Math Computation, Applied Math, Language, Apprenticeship Aptitude</li>
        </ul>

        <p>Good luck on your exam!</p>

        <p>Best regards,<br>
        Local 39 Training Department</p>
    ";

    return $this->send($application->email, $subject, $body);
}
```

### Step 48: Update Application Service

Add verification methods to `src/Services/ApplicationService.php`:

```php
public function verifyDocuments($id, $verifiedBy) {
    $application = $this->getById($id);

    $application->update([
        'status' => 'Verified',
        'verified_at' => date('Y-m-d H:i:s'),
        'verified_by' => $verifiedBy
    ]);

    return $application;
}

public function assignExamSession($id, $examSessionId, $verifiedBy) {
    $application = $this->getById($id);

    $application->update([
        'status' => 'ExamScheduled',
        'exam_session_id' => $examSessionId
    ]);

    return $application;
}

public function updateNotes($id, $notes, $verifiedBy) {
    $application = $this->getById($id);

    $application->update([
        'admin_notes' => $notes
    ]);

    return $application;
}

public function checkIn($id, $walkInNumber, $photoUrl) {
    $application = $this->getById($id);

    $application->update([
        'walk_in_number' => $walkInNumber,
        'checked_in_at' => date('Y-m-d H:i:s'),
        'applicant_photo_url' => $photoUrl,
        'photo_locked' => true
    ]);

    return $application;
}
```

### Step 49: Update Application Controller

Add admin methods to `src/Controllers/ApplicationController.php`:

```php
public function verifyDocuments($user, $id) {
    $this->requireStaff($user);

    try {
        $application = $this->service->verifyDocuments($id, $user->email);

        // Send confirmation email
        $this->emailService->sendDocumentVerificationConfirmation($application);

        Response::json($application->toArray());
    } catch (\Exception $e) {
        Response::error($e->getMessage(), 400);
    }
}

public function assignExam($user, $id) {
    $this->requireStaff($user);

    $data = json_decode(file_get_contents('php://input'), true);

    if (empty($data['exam_session_id'])) {
        Response::error('exam_session_id is required', 400);
    }

    try {
        $application = $this->service->assignExamSession($id, $data['exam_session_id'], $user->email);

        // Get exam session details
        $examSession = \App\Models\ExamSession::find($data['exam_session_id']);

        // Send assignment email
        $this->emailService->sendExamAssignment($application, $examSession);

        Response::json($application->toArray());
    } catch (\Exception $e) {
        Response::error($e->getMessage(), 400);
    }
}

public function updateNotes($user, $id) {
    $this->requireStaff($user);

    $data = json_decode(file_get_contents('php://input'), true);

    try {
        $application = $this->service->updateNotes($id, $data['admin_notes'] ?? '', $user->email);
        Response::json($application->toArray());
    } catch (\Exception $e) {
        Response::error($e->getMessage(), 400);
    }
}

public function checkIn($user, $id) {
    $this->requireStaff($user);

    $data = json_decode(file_get_contents('php://input'), true);

    if (empty($data['walk_in_number']) || empty($data['applicant_photo_url'])) {
        Response::error('walk_in_number and applicant_photo_url are required', 400);
    }

    try {
        $application = $this->service->checkIn($id, $data['walk_in_number'], $data['applicant_photo_url']);
        Response::json($application->toArray());
    } catch (\Exception $e) {
        Response::error($e->getMessage(), 400);
    }
}

private function requireStaff($user) {
    $allowedTypes = ['Admin', 'Coordinator', 'VerificationStaff'];
    if (!in_array($user->user_type, $allowedTypes)) {
        Response::error('Unauthorized', 403);
    }
}
```

### Step 50: Add Admin Routes

Add to `public/index.php`:

```php
// Admin application operations
$router->addRoute('POST', '/applications/{id}/verify', function($user, $id) {
    $controller = new \App\Controllers\ApplicationController();
    $controller->verifyDocuments($user, $id);
}, true);

$router->addRoute('POST', '/applications/{id}/assign-exam', function($user, $id) {
    $controller = new \App\Controllers\ApplicationController();
    $controller->assignExam($user, $id);
}, true);

$router->addRoute('POST', '/applications/{id}/update-notes', function($user, $id) {
    $controller = new \App\Controllers\ApplicationController();
    $controller->updateNotes($user, $id);
}, true);

$router->addRoute('POST', '/applications/{id}/check-in', function($user, $id) {
    $controller = new \App\Controllers\ApplicationController();
    $controller->checkIn($user, $id);
}, true);
```

---

## Phase 3.3: Test Admin Features

### Step 51: Seed Sample Questions

Create `database/seeds/sample_questions.sql`:

```sql
-- Section 1: Reading Comprehension (25 questions)
INSERT INTO questions (section_number, question_text, option_a, option_b, option_c, option_d, correct_answer, difficulty_level) VALUES
(1, 'What is the main idea of the passage?', 'Option A', 'Option B', 'Option C', 'Option D', 'A', 'Medium'),
(1, 'According to the text, what is the primary purpose?', 'Option A', 'Option B', 'Option C', 'Option D', 'B', 'Easy'),
-- Add 23 more questions...

-- Section 2: Math Computation (15 questions)
INSERT INTO questions (section_number, question_text, option_a, option_b, option_c, option_d, correct_answer, difficulty_level) VALUES
(2, 'What is 25 + 37?', '52', '62', '72', '82', 'B', 'Easy'),
(2, 'Calculate: 15 × 12', '170', '180', '190', '200', 'B', 'Medium'),
-- Add 13 more questions...

-- Continue for other sections...
```

Run seed:
```bash
mysql -u local39_user -p local39_apprenticeship < database/seeds/sample_questions.sql
```

### Step 52: Test Admin Workflow

**Test as Admin:**

1. Login as admin: `admin@local39.org` / `Admin123!`
2. Navigate to `/Applications` - should see all submitted applications
3. Click on an application - should see ApplicationDetail page
4. Test "Verify Documents" button
5. Test "Assign Exam" - select an exam session
6. Check applicant's email for notifications
7. Navigate to `/ExamManagement` - create a new exam session
8. Navigate to `/QuestionBank` - add a question manually
9. Test CSV import

---

## Phase 3 Completion Checklist

- [ ] Exam sessions table created
- [ ] Questions table created
- [ ] Foreign key added to applications
- [ ] ExamSession Model created
- [ ] Question Model created
- [ ] ExamSession Controller created
- [ ] Question Controller created
- [ ] CSV Import Service created
- [ ] Email notification methods added
- [ ] Application verification methods added
- [ ] Admin routes added
- [ ] Frontend API client updated
- [ ] Sample questions seeded
- [ ] Admin workflow tested

---

**Phase 3 Complete!** You now have:
- ✅ Admin dashboard
- ✅ Application review and verification
- ✅ Exam session management
- ✅ Question bank with CSV import
- ✅ Document verification workflow
- ✅ Email notifications for status updates

**Next:** Move to Phase 4 for advanced features (exam taking, ranking system)

---

# PHASE 4: ADVANCED FEATURES

**Goal:** Implement exam taking system, automatic ranking, and dispatch system.

**Duration:** 3-4 weeks

---

## Phase 4.1: Exam Taking System

### Step 53: Create Exam Tables

Create `database/migrations/009_create_exam_attempts_table.sql`:

```sql
CREATE TABLE exam_attempts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),

  application_id INT NOT NULL,
  exam_session_id INT,

  started_at DATETIME NOT NULL,
  completed_at DATETIME,

  status ENUM('InProgress', 'Completed', 'Abandoned') DEFAULT 'InProgress',
  current_section INT DEFAULT 1,

  reading_score INT,
  math_computation_score INT,
  applied_math_score INT,
  language_score INT,
  aptitude_score INT,
  total_score INT,

  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_application_id (application_id),
  INDEX idx_exam_session_id (exam_session_id),
  INDEX idx_status (status),

  FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
  FOREIGN KEY (exam_session_id) REFERENCES exam_sessions(id) ON DELETE SET NULL
) ENGINE=InnoDB;
```

Create `database/migrations/010_create_exam_responses_table.sql`:

```sql
CREATE TABLE exam_responses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),

  exam_attempt_id INT NOT NULL,
  question_id INT NOT NULL,

  section_number INT NOT NULL,
  question_number INT NOT NULL,

  selected_answer ENUM('A', 'B', 'C', 'D'),
  is_correct BOOLEAN,

  flagged BOOLEAN DEFAULT FALSE,

  answered_at DATETIME NOT NULL,

  INDEX idx_exam_attempt_id (exam_attempt_id),
  INDEX idx_question_id (question_id),
  INDEX idx_section_number (section_number),

  FOREIGN KEY (exam_attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,

  UNIQUE KEY unique_attempt_question (exam_attempt_id, question_id)
) ENGINE=InnoDB;
```

Run migrations:
```bash
mysql -u local39_user -p local39_apprenticeship < database/migrations/009_create_exam_attempts_table.sql
mysql -u local39_user -p local39_apprenticeship < database/migrations/010_create_exam_responses_table.sql
```

### Step 54: Create Models

`src/Models/ExamAttempt.php`:

```php
<?php
namespace App\Models;

class ExamAttempt extends Model {
    protected static $table = 'exam_attempts';
    protected static $fillable = [
        'application_id', 'exam_session_id',
        'started_at', 'completed_at',
        'status', 'current_section',
        'reading_score', 'math_computation_score', 'applied_math_score',
        'language_score', 'aptitude_score', 'total_score'
    ];
}
```

`src/Models/ExamResponse.php`:

```php
<?php
namespace App\Models;

class ExamResponse extends Model {
    protected static $table = 'exam_responses';
    protected static $fillable = [
        'exam_attempt_id', 'question_id',
        'section_number', 'question_number',
        'selected_answer', 'is_correct',
        'flagged', 'answered_at'
    ];
}
```

### Step 55: Create Exam Service

`src/Services/ExamService.php`:

```php
<?php
namespace App\Services;

use App\Models\ExamAttempt;
use App\Models\ExamResponse;
use App\Models\Question;
use App\Models\Application;

class ExamService {
    public function startExam($applicationId, $examSessionId = null) {
        // Check if application exists and is eligible
        $application = Application::find($applicationId);
        if (!$application) {
            throw new \Exception("Application not found");
        }

        if ($application->status !== 'ExamScheduled') {
            throw new \Exception("Application is not scheduled for exam");
        }

        // Check for existing in-progress attempt
        $existing = ExamAttempt::filter([
            'application_id' => $applicationId,
            'status' => 'InProgress'
        ]);

        if (!empty($existing)) {
            return $existing[0]; // Return existing attempt
        }

        // Create new attempt
        $attempt = ExamAttempt::create([
            'application_id' => $applicationId,
            'exam_session_id' => $examSessionId,
            'started_at' => date('Y-m-d H:i:s'),
            'status' => 'InProgress',
            'current_section' => 1
        ]);

        return $attempt;
    }

    public function saveAnswer($attemptId, $questionId, $sectionNumber, $questionNumber, $selectedAnswer, $flagged = false) {
        // Check if response already exists
        $existing = ExamResponse::filter([
            'exam_attempt_id' => $attemptId,
            'question_id' => $questionId
        ]);

        // Get correct answer
        $question = Question::find($questionId);
        $isCorrect = ($question->correct_answer === $selectedAnswer);

        $data = [
            'exam_attempt_id' => $attemptId,
            'question_id' => $questionId,
            'section_number' => $sectionNumber,
            'question_number' => $questionNumber,
            'selected_answer' => $selectedAnswer,
            'is_correct' => $isCorrect,
            'flagged' => $flagged,
            'answered_at' => date('Y-m-d H:i:s')
        ];

        if (!empty($existing)) {
            // Update existing
            $response = $existing[0];
            $response->update($data);
        } else {
            // Create new
            $response = ExamResponse::create($data);
        }

        return $response;
    }

    public function completeExam($attemptId) {
        $attempt = ExamAttempt::find($attemptId);
        if (!$attempt) {
            throw new \Exception("Exam attempt not found");
        }

        // Get all responses for this attempt
        $responses = ExamResponse::filter(['exam_attempt_id' => $attemptId]);

        // Calculate scores by section
        $scores = [
            'reading_score' => 0,           // Section 1 (25 questions)
            'math_computation_score' => 0,  // Section 2 (15 questions)
            'applied_math_score' => 0,      // Section 3 (25 questions)
            'language_score' => 0,          // Section 4 (25 questions)
            'aptitude_score' => 0           // Section 5 (36 questions)
        ];

        $sectionMap = [
            1 => 'reading_score',
            2 => 'math_computation_score',
            3 => 'applied_math_score',
            4 => 'language_score',
            5 => 'aptitude_score'
        ];

        foreach ($responses as $response) {
            if ($response->is_correct) {
                $scoreKey = $sectionMap[$response->section_number] ?? null;
                if ($scoreKey) {
                    $scores[$scoreKey]++;
                }
            }
        }

        // Calculate total score
        $totalScore = array_sum($scores);

        // Update attempt
        $attempt->update([
            'status' => 'Completed',
            'completed_at' => date('Y-m-d H:i:s'),
            'reading_score' => $scores['reading_score'],
            'math_computation_score' => $scores['math_computation_score'],
            'applied_math_score' => $scores['applied_math_score'],
            'language_score' => $scores['language_score'],
            'aptitude_score' => $scores['aptitude_score'],
            'total_score' => $totalScore
        ]);

        // Update application status
        $application = Application::find($attempt->application_id);
        $application->update(['status' => 'ExamCompleted']);

        return [
            'attempt' => $attempt,
            'scores' => $scores,
            'total_score' => $totalScore,
            'is_passing' => $totalScore >= 72
        ];
    }

    public function getQuestions() {
        // Get all active questions
        $questions = Question::filter(['is_active' => 1], 'section_number');

        // Group by section
        $sections = [];
        foreach ($questions as $question) {
            $sections[$question->section_number][] = $question->toArray();
        }

        // Randomize within each section
        foreach ($sections as $sectionNum => $sectionQuestions) {
            shuffle($sections[$sectionNum]);
        }

        return $sections;
    }

    public function getResponses($attemptId) {
        return ExamResponse::filter(['exam_attempt_id' => $attemptId]);
    }
}
```

### Step 56: Create Exam Controller

`src/Controllers/ExamController.php`:

```php
<?php
namespace App\Controllers;

use App\Services\ExamService;
use App\Models\Application;
use App\Utils\Response;

class ExamController {
    private $service;

    public function __construct() {
        $this->service = new ExamService();
    }

    public function startExam($user) {
        $data = json_decode(file_get_contents('php://input'), true);

        // Get user's application
        $applications = Application::filter(['created_by' => $user->email], '-created_at', 1);
        if (empty($applications)) {
            Response::error('No application found', 404);
        }

        $application = $applications[0];

        try {
            $attempt = $this->service->startExam($application->id, $data['exam_session_id'] ?? null);
            Response::json($attempt->toArray(), 201);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    public function getQuestions($user) {
        // Anyone taking exam can get questions
        try {
            $questions = $this->service->getQuestions();
            Response::json($questions);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    public function saveAnswer($user, $attemptId) {
        $data = json_decode(file_get_contents('php://input'), true);

        $required = ['question_id', 'section_number', 'question_number', 'selected_answer'];
        foreach ($required as $field) {
            if (!isset($data[$field])) {
                Response::error("Required field missing: $field", 400);
            }
        }

        try {
            $response = $this->service->saveAnswer(
                $attemptId,
                $data['question_id'],
                $data['section_number'],
                $data['question_number'],
                $data['selected_answer'],
                $data['flagged'] ?? false
            );

            Response::json($response->toArray());
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    public function completeExam($user, $attemptId) {
        try {
            $result = $this->service->completeExam($attemptId);
            Response::json($result);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    public function getResponses($user, $attemptId) {
        try {
            $responses = $this->service->getResponses($attemptId);
            $result = array_map(fn($r) => $r->toArray(), $responses);
            Response::json($result);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }
}
```

### Step 57: Add Exam Routes

Add to `public/index.php`:

```php
// Exam routes
$router->addRoute('POST', '/exams/start', function($user) {
    $controller = new \App\Controllers\ExamController();
    $controller->startExam($user);
}, true);

$router->addRoute('GET', '/exams/questions', function($user) {
    $controller = new \App\Controllers\ExamController();
    $controller->getQuestions($user);
}, true);

$router->addRoute('POST', '/exams/attempts/{id}/responses', function($user, $id) {
    $controller = new \App\Controllers\ExamController();
    $controller->saveAnswer($user, $id);
}, true);

$router->addRoute('POST', '/exams/attempts/{id}/complete', function($user, $id) {
    $controller = new \App\Controllers\ExamController();
    $controller->completeExam($user, $id);
}, true);

$router->addRoute('GET', '/exams/attempts/{id}/responses', function($user, $id) {
    $controller = new \App\Controllers\ExamController();
    $controller->getResponses($user, $id);
}, true);
```

---

## Phase 4.2: Ranking System

### Step 58: Create Rankings Table

Create `database/migrations/011_create_rankings_table.sql`:

```sql
CREATE TABLE rankings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),

  application_id INT UNIQUE NOT NULL,
  exam_attempt_id INT UNIQUE NOT NULL,

  location ENUM('San Francisco', 'Sacramento', 'Fresno', 'Reno') NOT NULL,

  total_score INT NOT NULL,
  application_number INT NOT NULL,
  walk_in_number INT,

  combined_rank INT,

  is_passing BOOLEAN NOT NULL,
  is_eligible BOOLEAN DEFAULT TRUE,

  expires_at DATE,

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

Run migration:
```bash
mysql -u local39_user -p local39_apprenticeship < database/migrations/011_create_rankings_table.sql
```

### Step 59: Create Ranking Model

`src/Models/Ranking.php`:

```php
<?php
namespace App\Models;

class Ranking extends Model {
    protected static $table = 'rankings';
    protected static $fillable = [
        'application_id', 'exam_attempt_id',
        'location', 'total_score', 'application_number', 'walk_in_number',
        'combined_rank', 'is_passing', 'is_eligible', 'expires_at'
    ];
}
```

### Step 60: Create Ranking Service

`src/Services/RankingService.php`:

```php
<?php
namespace App\Services;

use App\Models\Ranking;
use App\Models\Application;
use App\Models\ExamAttempt;

class RankingService {
    public function createRanking($applicationId, $attemptId) {
        $application = Application::find($applicationId);
        $attempt = ExamAttempt::find($attemptId);

        if (!$application || !$attempt) {
            throw new \Exception("Application or exam attempt not found");
        }

        // Check if ranking already exists
        $existing = Ranking::filter(['application_id' => $applicationId]);
        if (!empty($existing)) {
            return $existing[0]; // Return existing ranking
        }

        // Determine if passing (72 or higher out of 126)
        $isPassing = $attempt->total_score >= 72;

        // Calculate expiration date (2 years from exam date)
        $expiresAt = date('Y-m-d', strtotime($attempt->completed_at . ' + 2 years'));

        // Create ranking
        $ranking = Ranking::create([
            'application_id' => $applicationId,
            'exam_attempt_id' => $attemptId,
            'location' => $application->primary_location,
            'total_score' => $attempt->total_score,
            'application_number' => $application->application_number,
            'walk_in_number' => $application->walk_in_number,
            'combined_rank' => 999, // Will be calculated in recalculate
            'is_passing' => $isPassing,
            'is_eligible' => $isPassing,
            'expires_at' => $expiresAt
        ]);

        // Update application status
        $application->update(['status' => 'Ranked']);

        // Recalculate all ranks
        $this->recalculateRanks();

        return $ranking;
    }

    public function recalculateRanks() {
        // Get all eligible rankings
        $rankings = Ranking::filter(['is_eligible' => 1]);

        // Sort by walk_in_number (asc), then total_score (desc), then application_number (asc)
        usort($rankings, function($a, $b) {
            // Sort by walk_in_number first (lower is better)
            if ($a->walk_in_number !== $b->walk_in_number) {
                return ($a->walk_in_number ?? 9999) <=> ($b->walk_in_number ?? 9999);
            }

            // Then by total_score (higher is better)
            if ($a->total_score !== $b->total_score) {
                return $b->total_score <=> $a->total_score;
            }

            // Finally by application_number (lower is better)
            return $a->application_number <=> $b->application_number;
        });

        // Assign ranks
        $rank = 1;
        foreach ($rankings as $ranking) {
            if ($ranking->is_passing) {
                $ranking->update(['combined_rank' => $rank]);
                $rank++;
            } else {
                $ranking->update(['combined_rank' => null]);
            }
        }

        return $rankings;
    }

    public function getAll($filters = []) {
        if (empty($filters)) {
            return Ranking::all('combined_rank');
        } else {
            return Ranking::filter($filters, 'combined_rank');
        }
    }

    public function getByLocation($location) {
        return Ranking::filter([
            'location' => $location,
            'is_eligible' => 1,
            'is_passing' => 1
        ], 'combined_rank');
    }
}
```

### Step 61: Update Exam Service

Add ranking creation to `src/Services/ExamService.php`:

```php
public function completeExam($attemptId) {
    // ... existing code ...

    // Update application status
    $application = Application::find($attempt->application_id);
    $application->update(['status' => 'ExamCompleted']);

    // Create ranking
    $rankingService = new RankingService();
    $ranking = $rankingService->createRanking($attempt->application_id, $attemptId);

    return [
        'attempt' => $attempt,
        'scores' => $scores,
        'total_score' => $totalScore,
        'is_passing' => $totalScore >= 72,
        'ranking' => $ranking->toArray()
    ];
}
```

### Step 62: Create Ranking Controller

`src/Controllers/RankingController.php`:

```php
<?php
namespace App\Controllers;

use App\Services\RankingService;
use App\Utils\Response;

class RankingController {
    private $service;

    public function __construct() {
        $this->service = new RankingService();
    }

    public function getAll($user) {
        $this->requireStaff($user);

        $location = $_GET['location'] ?? null;

        try {
            if ($location) {
                $rankings = $this->service->getByLocation($location);
            } else {
                $rankings = $this->service->getAll();
            }

            $result = array_map(fn($r) => $r->toArray(), $rankings);
            Response::json($result);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    public function recalculate($user) {
        $this->requireStaff($user);

        try {
            $rankings = $this->service->recalculateRanks();
            $result = array_map(fn($r) => $r->toArray(), $rankings);
            Response::json($result);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    private function requireStaff($user) {
        $allowedTypes = ['Admin', 'Coordinator'];
        if (!in_array($user->user_type, $allowedTypes)) {
            Response::error('Unauthorized', 403);
        }
    }
}
```

### Step 63: Add Ranking Routes

Add to `public/index.php`:

```php
// Ranking routes
$router->addRoute('GET', '/rankings', function($user) {
    $controller = new \App\Controllers\RankingController();
    $controller->getAll($user);
}, true);

$router->addRoute('POST', '/rankings/recalculate', function($user) {
    $controller = new \App\Controllers\RankingController();
    $controller->recalculate($user);
}, true);
```

---

## Phase 4.3: Frontend Integration

### Step 64: Update Frontend API Client

Add exam and ranking methods to `src/api/base44Client.js`:

```javascript
  entities = {
    // ... existing entities ...

    ExamAttempt: {
      create: async (data) => {
        return await this.request('/exams/start', {
          method: 'POST',
          body: JSON.stringify(data)
        });
      },

      find: async (id) => {
        // Not implemented - attempts are retrieved via exam workflow
        throw new Error('Use create to start/resume exam');
      },

      update: async (id, data) => {
        return await this.request(`/exams/attempts/${id}/complete`, {
          method: 'POST',
          body: JSON.stringify(data)
        });
      }
    },

    ExamResponse: {
      create: async (attemptId, data) => {
        return await this.request(`/exams/attempts/${attemptId}/responses`, {
          method: 'POST',
          body: JSON.stringify(data)
        });
      },

      filter: async (conditions) => {
        if (conditions.exam_attempt_id) {
          return await this.request(`/exams/attempts/${conditions.exam_attempt_id}/responses`);
        }
        throw new Error('exam_attempt_id required');
      }
    },

    Ranking: {
      list: async (orderBy = 'combined_rank') => {
        return await this.request('/rankings');
      },

      filter: async (conditions) => {
        const params = new URLSearchParams();
        if (conditions.location) params.append('location', conditions.location);

        return await this.request(`/rankings?${params}`);
      }
    }
  };
```

### Step 65: Update TakeExam Component

The existing `src/pages/TakeExam.jsx` should now work with your backend. Just update the question fetching:

```jsx
// In TakeExam.jsx, update the useEffect that loads questions:

React.useEffect(() => {
  const loadQuestions = async () => {
    try {
      const questionsData = await base44.entities.Question.list();

      // Group by section
      const sections = {};
      questionsData.forEach(q => {
        if (!sections[q.section_number]) {
          sections[q.section_number] = [];
        }
        sections[q.section_number].push(q);
      });

      // Randomize within sections
      Object.keys(sections).forEach(sectionNum => {
        sections[sectionNum].sort(() => Math.random() - 0.5);
      });

      setQuestions(sections);
    } catch (error) {
      console.error('Failed to load questions:', error);
    }
  };

  loadQuestions();
}, []);
```

---

## Phase 4.4: Complete Testing

### Step 66: Test Full Workflow

**Complete End-to-End Test:**

1. **Applicant Registration & Application:**
   - Register new user
   - Fill out application
   - Upload documents
   - Submit application
   - Check email confirmation

2. **Admin Verification:**
   - Login as admin
   - View application in Applications page
   - Verify documents
   - Check applicant receives verification email

3. **Exam Scheduling:**
   - Create exam session (ExamManagement)
   - Assign applicant to exam session
   - Check applicant receives exam assignment email

4. **Exam Taking:**
   - Login as applicant
   - Navigate to TakeExam page
   - Complete all 126 questions
   - Submit exam
   - View scores

5. **Ranking:**
   - Login as admin
   - Navigate to Rankings page
   - View candidate rankings
   - Test rank recalculation

6. **Status Tracking:**
   - Login as applicant
   - Navigate to ApplicationStatus page
   - View application status, exam scores, and rank

### Step 67: Performance Testing

```bash
# Test database performance with sample data
# Create script to generate 1000 test applications

# Test query performance
EXPLAIN SELECT * FROM rankings WHERE is_passing = 1 ORDER BY combined_rank LIMIT 50;

# Test file upload limits
curl -X POST http://localhost:8000/api/v1/files/upload \
  -H "Authorization: Bearer TOKEN" \
  -F "file=@large_file.pdf" \
  -F "type=diploma"
```

---

## Phase 4 Completion Checklist

- [ ] Exam attempts table created
- [ ] Exam responses table created
- [ ] Rankings table created
- [ ] ExamAttempt Model created
- [ ] ExamResponse Model created
- [ ] Ranking Model created
- [ ] ExamService created
- [ ] RankingService created
- [ ] ExamController created
- [ ] RankingController created
- [ ] Exam routes added
- [ ] Ranking routes added
- [ ] Frontend exam integration complete
- [ ] Frontend ranking integration complete
- [ ] Full workflow tested
- [ ] Performance tested

---

## Final Production Deployment Checklist

### Security
- [ ] All passwords use bcrypt with cost 12
- [ ] JWT secrets are 256-bit random
- [ ] HTTPS/SSL enabled
- [ ] CORS restricted to frontend domain only
- [ ] SQL injection protection (all queries use prepared statements)
- [ ] XSS protection (all output escaped)
- [ ] File upload validation and sanitization
- [ ] Rate limiting enabled
- [ ] Session timeout configured
- [ ] Database user has minimal required privileges

### Performance
- [ ] Database indexes optimized
- [ ] Query caching enabled where appropriate
- [ ] File storage optimized (CDN if needed)
- [ ] Gzip compression enabled
- [ ] Database connection pooling
- [ ] Log rotation configured
- [ ] Backup strategy implemented

### Monitoring
- [ ] Error logging configured
- [ ] Email sending monitored
- [ ] Database backups scheduled
- [ ] Disk space monitoring
- [ ] Application uptime monitoring
- [ ] API response time monitoring

### Documentation
- [ ] API documentation complete
- [ ] Admin user guide created
- [ ] Applicant user guide created
- [ ] Database schema documented
- [ ] Backup/restore procedures documented
- [ ] Troubleshooting guide created

---

**Phase 4 Complete!** You now have:
- ✅ Complete exam taking system
- ✅ Automatic scoring and ranking
- ✅ Full applicant lifecycle management
- ✅ Admin tools for all operations
- ✅ Production-ready application

**Congratulations!** The Local 39 Apprenticeship Management System is now complete and ready for production deployment!

---

## Future Enhancements (Optional)

### Dispatch System (Phase 5)
- Employer portal
- Apprentice request system
- Candidate matching
- Acceptance/decline tracking

### Indenture Management (Phase 6)
- Contract generation
- Digital signatures
- Hour tracking
- Progress reports
- Completion certificates

### Advanced Features
- Dashboard analytics
- Automated reporting
- SMS notifications
- Mobile app
- Document scanning/OCR
- Video interview scheduling
- Online proctoring for exams

---

## Support & Maintenance

### Regular Maintenance Tasks
- Daily: Review error logs
- Weekly: Database optimization, backup verification
- Monthly: Security updates, performance review
- Quarterly: Full system backup test restore
- Annually: Security audit, dependency updates

### Getting Help
- Technical issues: Check error logs first
- Database issues: Review slow query log
- Email issues: Check email_log table
- File uploads: Check storage permissions and disk space

---

**End of Implementation Plan**
