# PHP Backend Architecture - Local 39 Apprenticeship System

## Overview
Modern PHP REST API backend using MVC architecture pattern with clean separation of concerns.

---

## Technology Stack

**Core:**
- **PHP 8.1+** (Modern PHP features: typed properties, union types, attributes)
- **MariaDB 10.6+** (Database)
- **Composer** (Dependency management)
- **Nginx/Apache** (Web server)

**Key Libraries:**
- **PDO** (Database access with prepared statements)
- **Firebase JWT** (Authentication tokens)
- **PHPMailer** (Email sending)
- **Symfony/HttpFoundation** (Request/Response handling)
- **Monolog** (Logging)
- **Intervention/Image** (Image processing)
- **League/Csv** (CSV parsing)
- **Vlucas/Phpdotenv** (Environment configuration)
- **Ramsey/Uuid** (UUID generation)

---

## Project Structure

```
backend/
├── public/                    # Web server document root
│   ├── index.php             # Application entry point
│   └── .htaccess             # Apache rewrite rules
│
├── src/                       # Application source code
│   ├── Config/               # Configuration
│   │   ├── Database.php      # Database connection
│   │   ├── Routes.php        # API route definitions
│   │   └── App.php           # App configuration
│   │
│   ├── Controllers/          # HTTP request handlers
│   │   ├── AuthController.php
│   │   ├── ApplicationController.php
│   │   ├── ExamController.php
│   │   ├── ExamSessionController.php
│   │   ├── QuestionController.php
│   │   ├── RankingController.php
│   │   ├── FileController.php
│   │   ├── EmailController.php
│   │   └── UserController.php
│   │
│   ├── Models/               # Data models (Active Record pattern)
│   │   ├── User.php
│   │   ├── Application.php
│   │   ├── ExamSession.php
│   │   ├── Question.php
│   │   ├── ExamAttempt.php
│   │   ├── ExamResponse.php
│   │   ├── Ranking.php
│   │   └── File.php
│   │
│   ├── Services/             # Business logic
│   │   ├── AuthService.php
│   │   ├── ApplicationService.php
│   │   ├── ExamService.php
│   │   ├── RankingService.php
│   │   ├── FileUploadService.php
│   │   ├── EmailService.php
│   │   └── CsvImportService.php
│   │
│   ├── Middleware/           # Request/response middleware
│   │   ├── AuthMiddleware.php
│   │   ├── CorsMiddleware.php
│   │   ├── RateLimitMiddleware.php
│   │   └── ValidationMiddleware.php
│   │
│   ├── Validators/           # Input validation
│   │   ├── ApplicationValidator.php
│   │   ├── ExamValidator.php
│   │   └── UserValidator.php
│   │
│   ├── Exceptions/           # Custom exceptions
│   │   ├── AuthException.php
│   │   ├── ValidationException.php
│   │   └── NotFoundException.php
│   │
│   └── Utils/                # Utility classes
│       ├── Response.php      # JSON response helper
│       ├── JWT.php           # JWT token helper
│       └── Logger.php        # Logging helper
│
├── storage/                  # File storage
│   ├── uploads/              # Uploaded files
│   │   ├── diplomas/
│   │   ├── photo_ids/
│   │   ├── applicant_photos/
│   │   └── documents/
│   ├── logs/                 # Application logs
│   └── temp/                 # Temporary files
│
├── database/                 # Database files
│   ├── migrations/           # Database migrations
│   │   ├── 001_create_users_table.sql
│   │   ├── 002_create_applications_table.sql
│   │   ├── 003_create_exam_sessions_table.sql
│   │   └── ...
│   └── seeds/                # Seed data
│       ├── admin_user.sql
│       └── sample_questions.sql
│
├── tests/                    # Unit and integration tests
│   ├── Unit/
│   └── Integration/
│
├── vendor/                   # Composer dependencies (gitignored)
│
├── .env.example              # Environment template
├── .env                      # Environment config (gitignored)
├── .gitignore
├── composer.json             # PHP dependencies
├── composer.lock
└── README.md
```

---

## Core Architecture Patterns

### 1. MVC Pattern
- **Models:** Data access and business logic
- **Controllers:** Handle HTTP requests
- **Views:** JSON responses (no traditional views)

### 2. Service Layer
- Business logic separated from controllers
- Reusable across different endpoints
- Easier to test

### 3. Repository Pattern (Optional)
- Abstraction layer for data access
- Can be added if needed

### 4. Dependency Injection
- Services injected into controllers
- Better testability and flexibility

---

## API Route Structure

### Base URL: `/api/v1`

```
Authentication:
  POST   /api/v1/auth/register
  POST   /api/v1/auth/login
  POST   /api/v1/auth/logout
  POST   /api/v1/auth/refresh
  GET    /api/v1/auth/me
  PUT    /api/v1/auth/me
  POST   /api/v1/auth/forgot-password
  POST   /api/v1/auth/reset-password

Applications:
  GET    /api/v1/applications
  GET    /api/v1/applications/:id
  POST   /api/v1/applications
  PUT    /api/v1/applications/:id
  DELETE /api/v1/applications/:id
  GET    /api/v1/applications/my
  GET    /api/v1/applications/next-number

Exam Sessions:
  GET    /api/v1/exam-sessions
  GET    /api/v1/exam-sessions/:id
  POST   /api/v1/exam-sessions
  PUT    /api/v1/exam-sessions/:id
  DELETE /api/v1/exam-sessions/:id

Questions:
  GET    /api/v1/questions
  GET    /api/v1/questions/:id
  POST   /api/v1/questions
  PUT    /api/v1/questions/:id
  DELETE /api/v1/questions/:id
  POST   /api/v1/questions/import-csv

Exam Attempts:
  GET    /api/v1/exams/attempts
  GET    /api/v1/exams/attempts/:id
  POST   /api/v1/exams/attempts
  PUT    /api/v1/exams/attempts/:id
  GET    /api/v1/exams/attempts/:id/questions
  POST   /api/v1/exams/attempts/:id/responses
  POST   /api/v1/exams/attempts/:id/complete

Rankings:
  GET    /api/v1/rankings
  GET    /api/v1/rankings/:id
  PUT    /api/v1/rankings/:id
  POST   /api/v1/rankings/recalculate

Files:
  POST   /api/v1/files/upload
  GET    /api/v1/files/:id
  DELETE /api/v1/files/:id

Emails:
  POST   /api/v1/emails/send

Users (Admin):
  GET    /api/v1/users
  GET    /api/v1/users/:id
  PUT    /api/v1/users/:id
  DELETE /api/v1/users/:id
```

---

## Authentication Flow

### JWT Token-Based Authentication

**1. User Registration/Login:**
```
Client → POST /api/v1/auth/login {email, password}
Server → Validate credentials
Server → Generate JWT access token (15 min expiry)
Server → Generate JWT refresh token (7 day expiry)
Server → Return {access_token, refresh_token, user}
```

**2. Authenticated Requests:**
```
Client → GET /api/v1/applications
        Headers: Authorization: Bearer <access_token>
Server → Validate token
Server → Extract user from token
Server → Process request
Server → Return response
```

**3. Token Refresh:**
```
Client → POST /api/v1/auth/refresh {refresh_token}
Server → Validate refresh token
Server → Generate new access token
Server → Return {access_token}
```

### JWT Payload Structure

```json
{
  "sub": 123,            // User ID
  "email": "user@example.com",
  "user_type": "Applicant",
  "iat": 1234567890,     // Issued at
  "exp": 1234568790      // Expires at
}
```

---

## Security Implementation

### 1. Password Security
```php
// Registration
$hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);

// Login
if (password_verify($password, $hash)) {
    // Valid
}
```

### 2. SQL Injection Prevention
```php
// Always use prepared statements
$stmt = $pdo->prepare("SELECT * FROM users WHERE email = ?");
$stmt->execute([$email]);
```

### 3. XSS Prevention
```php
// Sanitize output
$clean = htmlspecialchars($input, ENT_QUOTES, 'UTF-8');
```

### 4. CSRF Protection
```php
// Generate token
$token = bin2hex(random_bytes(32));
$_SESSION['csrf_token'] = $token;

// Validate token
if (!hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'])) {
    throw new SecurityException();
}
```

### 5. Rate Limiting
```php
// Limit login attempts
$attempts = $redis->get("login_attempts:$email");
if ($attempts >= 5) {
    throw new TooManyRequestsException();
}
```

### 6. File Upload Security
```php
// Validate file type
$allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
if (!in_array($file['type'], $allowedTypes)) {
    throw new ValidationException();
}

// Rename file
$filename = uniqid() . '_' . time() . '.' . $extension;

// Store outside web root or restrict access
```

---

## Request/Response Format

### Standard Response Format

**Success Response:**
```json
{
  "success": true,
  "data": {
    // Response data
  },
  "message": "Operation successful",
  "timestamp": "2025-11-06T10:30:00Z"
}
```

**Error Response:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Email is required"
      }
    ]
  },
  "timestamp": "2025-11-06T10:30:00Z"
}
```

**HTTP Status Codes:**
- 200: OK (Success)
- 201: Created
- 204: No Content
- 400: Bad Request (Validation error)
- 401: Unauthorized (Not authenticated)
- 403: Forbidden (Not authorized)
- 404: Not Found
- 409: Conflict (Duplicate)
- 422: Unprocessable Entity (Business logic error)
- 429: Too Many Requests (Rate limited)
- 500: Internal Server Error

---

## Database Access Pattern

### Model Base Class

```php
abstract class Model {
    protected static $table;
    protected static $pdo;

    public static function find($id);
    public static function all($orderBy = 'id', $limit = null);
    public static function filter($conditions, $orderBy = 'id', $limit = null);
    public static function create($data);
    public function update($data);
    public function delete();
    public function save();
}
```

### Usage Example

```php
// Find by ID
$application = Application::find(123);

// Get all with sorting
$applications = Application::all('-created_at');

// Filter with conditions
$myApps = Application::filter([
    'created_by' => 'user@example.com'
], '-created_at');

// Create
$app = Application::create([
    'first_name' => 'John',
    'last_name' => 'Doe',
    // ...
]);

// Update
$app->update(['status' => 'Verified']);

// Delete
$app->delete();
```

---

## File Upload Service

### Upload Process

```php
class FileUploadService {
    public function upload($file, $type) {
        // 1. Validate file
        $this->validateFile($file, $type);

        // 2. Generate unique filename
        $filename = $this->generateFilename($file);

        // 3. Determine storage path
        $path = $this->getStoragePath($type);

        // 4. Move file
        move_uploaded_file($file['tmp_name'], $path . $filename);

        // 5. Create database record
        $fileRecord = File::create([
            'original_filename' => $file['name'],
            'stored_filename' => $filename,
            'file_path' => $path . $filename,
            'file_url' => $this->generateUrl($type, $filename),
            'file_type' => $type,
            'mime_type' => $file['type'],
            'file_size' => $file['size']
        ]);

        // 6. Return file URL
        return ['file_url' => $fileRecord->file_url];
    }

    private function validateFile($file, $type) {
        // Check file size
        // Check file type
        // Check for malicious content
    }
}
```

### Supported File Types

```php
const FILE_TYPES = [
    'diploma' => [
        'allowed' => ['image/jpeg', 'image/png', 'application/pdf'],
        'max_size' => 10 * 1024 * 1024, // 10MB
        'path' => 'storage/uploads/diplomas/'
    ],
    'photo_id' => [
        'allowed' => ['image/jpeg', 'image/png'],
        'max_size' => 5 * 1024 * 1024, // 5MB
        'path' => 'storage/uploads/photo_ids/'
    ],
    'applicant_photo' => [
        'allowed' => ['image/jpeg', 'image/png'],
        'max_size' => 2 * 1024 * 1024, // 2MB
        'path' => 'storage/uploads/applicant_photos/'
    ]
];
```

---

## Email Service

### PHPMailer Integration

```php
class EmailService {
    private $mailer;

    public function __construct() {
        $this->mailer = new PHPMailer(true);
        $this->configure();
    }

    private function configure() {
        $this->mailer->isSMTP();
        $this->mailer->Host = $_ENV['SMTP_HOST'];
        $this->mailer->SMTPAuth = true;
        $this->mailer->Username = $_ENV['SMTP_USERNAME'];
        $this->mailer->Password = $_ENV['SMTP_PASSWORD'];
        $this->mailer->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $this->mailer->Port = $_ENV['SMTP_PORT'];
        $this->mailer->setFrom($_ENV['MAIL_FROM_ADDRESS'], $_ENV['MAIL_FROM_NAME']);
    }

    public function send($to, $subject, $body) {
        try {
            $this->mailer->addAddress($to);
            $this->mailer->Subject = $subject;
            $this->mailer->Body = $body;
            $this->mailer->isHTML(true);

            $success = $this->mailer->send();

            // Log email
            $this->logEmail($to, $subject, $body, $success);

            return ['success' => $success];
        } catch (Exception $e) {
            // Log error
            $this->logEmail($to, $subject, $body, false, $e->getMessage());
            throw new EmailException($e->getMessage());
        }
    }
}
```

---

## CSV Import Service

### Question Import Process

```php
class CsvImportService {
    public function importQuestions($fileUrl) {
        // 1. Download/read CSV file
        $csv = Reader::createFromPath($fileUrl);
        $csv->setHeaderOffset(0);

        // 2. Validate headers
        $this->validateHeaders($csv->getHeader());

        // 3. Parse rows
        $questions = [];
        foreach ($csv->getRecords() as $record) {
            $questions[] = $this->parseQuestionRow($record);
        }

        // 4. Validate all questions
        $this->validateQuestions($questions);

        // 5. Bulk insert (in batches of 50)
        $this->bulkInsert($questions, 50);

        return [
            'success' => true,
            'imported_count' => count($questions)
        ];
    }

    private function bulkInsert($questions, $batchSize) {
        $batches = array_chunk($questions, $batchSize);
        foreach ($batches as $batch) {
            Question::bulkCreate($batch);
        }
    }
}
```

---

## Logging Strategy

### Log Levels and Usage

```php
use Monolog\Logger;
use Monolog\Handler\StreamHandler;

// Create logger
$log = new Logger('local39');
$log->pushHandler(new StreamHandler('storage/logs/app.log', Logger::DEBUG));

// Usage
$log->debug('Debug information');
$log->info('User logged in', ['user_id' => 123]);
$log->warning('File upload exceeded size limit');
$log->error('Database connection failed', ['error' => $e->getMessage()]);
$log->critical('Application crashed');
```

### Log Files

```
storage/logs/
├── app.log              # General application logs
├── auth.log             # Authentication events
├── database.log         # Database queries (dev only)
├── email.log            # Email sending
├── error.log            # Errors and exceptions
└── access.log           # API access logs
```

---

## Environment Configuration

### .env File

```env
# Application
APP_NAME="Local 39 Apprenticeship"
APP_ENV=production
APP_DEBUG=false
APP_URL=https://api.local39.org
FRONTEND_URL=https://app.local39.org

# Database
DB_HOST=localhost
DB_PORT=3306
DB_DATABASE=local39_apprenticeship
DB_USERNAME=local39_user
DB_PASSWORD=secure_password_here

# JWT
JWT_SECRET=your-256-bit-secret-here
JWT_ACCESS_EXPIRY=900          # 15 minutes
JWT_REFRESH_EXPIRY=604800      # 7 days

# SMTP/Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=noreply@local39.org
SMTP_PASSWORD=smtp_password_here
MAIL_FROM_ADDRESS=noreply@local39.org
MAIL_FROM_NAME="Local 39 Apprenticeship"

# File Storage
UPLOAD_MAX_SIZE=10485760       # 10MB in bytes
FILE_STORAGE_PATH=/var/www/storage/uploads/

# Rate Limiting
RATE_LIMIT_REQUESTS=60
RATE_LIMIT_WINDOW=60           # seconds

# Logging
LOG_LEVEL=info                 # debug, info, warning, error, critical
```

---

## CORS Configuration

### Enable Cross-Origin Requests

```php
class CorsMiddleware {
    public function handle($request, $next) {
        // Set CORS headers
        header('Access-Control-Allow-Origin: ' . $_ENV['FRONTEND_URL']);
        header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, Authorization');
        header('Access-Control-Allow-Credentials: true');
        header('Access-Control-Max-Age: 86400'); // 24 hours

        // Handle preflight OPTIONS request
        if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
            http_response_code(204);
            exit();
        }

        return $next($request);
    }
}
```

---

## Performance Optimization

### 1. Database Optimization
- Use indexes on frequently queried columns
- Implement query caching
- Use connection pooling
- Optimize slow queries

### 2. API Response Caching
```php
// Cache frequently accessed data
$cache->remember('questions_all', 3600, function() {
    return Question::all();
});
```

### 3. File Serving
- Serve static files through CDN
- Use signed URLs for secure files
- Implement file compression

### 4. Query Pagination
```php
// Paginate large result sets
$page = $_GET['page'] ?? 1;
$perPage = 50;
$offset = ($page - 1) * $perPage;

$applications = Application::all('id', $perPage, $offset);
```

---

## Error Handling

### Global Exception Handler

```php
set_exception_handler(function($exception) {
    $statusCode = 500;
    $message = 'Internal Server Error';

    if ($exception instanceof ValidationException) {
        $statusCode = 400;
        $message = $exception->getMessage();
    } elseif ($exception instanceof AuthException) {
        $statusCode = 401;
        $message = 'Unauthorized';
    } elseif ($exception instanceof NotFoundException) {
        $statusCode = 404;
        $message = 'Not Found';
    }

    // Log error
    Logger::error($exception->getMessage(), [
        'exception' => get_class($exception),
        'file' => $exception->getFile(),
        'line' => $exception->getLine(),
        'trace' => $exception->getTraceAsString()
    ]);

    // Send response
    http_response_code($statusCode);
    echo json_encode([
        'success' => false,
        'error' => [
            'code' => get_class($exception),
            'message' => $message
        ]
    ]);
});
```

---

## Testing Strategy

### Unit Tests
```php
class ApplicationServiceTest extends TestCase {
    public function testCreateApplication() {
        $service = new ApplicationService();
        $data = ['first_name' => 'John', ...];

        $application = $service->create($data);

        $this->assertNotNull($application->id);
        $this->assertEquals('John', $application->first_name);
    }
}
```

### Integration Tests
- Test full API endpoints
- Test database operations
- Test file uploads
- Test email sending

---

## Deployment Checklist

- [ ] Set `APP_ENV=production`
- [ ] Set `APP_DEBUG=false`
- [ ] Generate secure `JWT_SECRET`
- [ ] Configure database credentials
- [ ] Configure SMTP settings
- [ ] Set up SSL/HTTPS
- [ ] Configure file storage permissions
- [ ] Set up log rotation
- [ ] Configure backup strategy
- [ ] Set up monitoring/alerting
- [ ] Configure firewall rules
- [ ] Enable rate limiting
- [ ] Review security headers

---

This architecture provides a solid, scalable foundation for the Local 39 Apprenticeship backend with modern PHP best practices.
