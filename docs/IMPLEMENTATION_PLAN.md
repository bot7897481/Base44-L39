# Complete Implementation Plan - Local 39 Apprenticeship System
## PHP Backend + MariaDB with Existing React Frontend

---

# PHASE 1: BASIC SETUP

**Goal:** Set up development environment, database, and basic backend structure with authentication.

**Duration:** 1-2 weeks

---

## Phase 1.1: Development Environment Setup

### Step 1: Install Required Software

**On Your Development Machine:**

```bash
# Install PHP 8.1+
sudo apt update
sudo apt install php8.1 php8.1-fpm php8.1-mysql php8.1-mbstring php8.1-xml php8.1-curl php8.1-gd php8.1-zip

# Install MariaDB
sudo apt install mariadb-server mariadb-client

# Install Composer (PHP package manager)
curl -sS https://getcomposer.org/installer | php
sudo mv composer.phar /usr/local/bin/composer

# Install Node.js and npm (for React frontend)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install nodejs

# Install Nginx (web server)
sudo apt install nginx
```

### Step 2: Create Database

```bash
# Login to MariaDB
sudo mysql -u root -p

# Create database and user
CREATE DATABASE local39_apprenticeship CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'local39_user'@'localhost' IDENTIFIED BY 'your_secure_password';
GRANT ALL PRIVILEGES ON local39_apprenticeship.* TO 'local39_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### Step 3: Create Backend Project Structure

```bash
# Create project directory
mkdir -p ~/projects/local39-backend
cd ~/projects/local39-backend

# Create folder structure
mkdir -p {public,src/{Config,Controllers,Models,Services,Middleware,Validators,Exceptions,Utils},storage/{uploads/{diplomas,photo_ids,applicant_photos,documents},logs,temp},database/{migrations,seeds},tests/{Unit,Integration}}

# Create entry point
touch public/index.php
touch public/.htaccess

# Create key files
touch .env.example .env .gitignore composer.json README.md
```

### Step 4: Initialize Composer

Create `composer.json`:

```json
{
    "name": "local39/apprenticeship-api",
    "description": "Local 39 Apprenticeship Management API",
    "type": "project",
    "require": {
        "php": ">=8.1",
        "ext-pdo": "*",
        "ext-json": "*",
        "firebase/php-jwt": "^6.10",
        "phpmailer/phpmailer": "^6.9",
        "monolog/monolog": "^3.5",
        "intervention/image": "^2.7",
        "league/csv": "^9.14",
        "vlucas/phpdotenv": "^5.6",
        "ramsey/uuid": "^4.7"
    },
    "require-dev": {
        "phpunit/phpunit": "^10.5"
    },
    "autoload": {
        "psr-4": {
            "App\\": "src/"
        }
    }
}
```

```bash
# Install dependencies
composer install
```

### Step 5: Configure Environment

Create `.env` file:

```env
# Application
APP_NAME="Local 39 Apprenticeship"
APP_ENV=development
APP_DEBUG=true
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173

# Database
DB_HOST=localhost
DB_PORT=3306
DB_DATABASE=local39_apprenticeship
DB_USERNAME=local39_user
DB_PASSWORD=your_secure_password

# JWT
JWT_SECRET=generate_256_bit_secret_here
JWT_ACCESS_EXPIRY=900
JWT_REFRESH_EXPIRY=604800

# SMTP (use Mailtrap for development)
SMTP_HOST=sandbox.smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USERNAME=your_mailtrap_username
SMTP_PASSWORD=your_mailtrap_password
MAIL_FROM_ADDRESS=noreply@local39.test
MAIL_FROM_NAME="Local 39 Apprenticeship"

# File Storage
UPLOAD_MAX_SIZE=10485760
FILE_STORAGE_PATH=storage/uploads/

# Rate Limiting
RATE_LIMIT_REQUESTS=60
RATE_LIMIT_WINDOW=60

# Logging
LOG_LEVEL=debug
```

---

## Phase 1.2: Database Setup

### Step 6: Run Database Migrations

Create migration file: `database/migrations/001_create_users_table.sql`

```sql
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255),
  user_type ENUM('Applicant', 'Admin', 'Coordinator', 'VerificationStaff', 'Proctor', 'Employer', 'UnionHall') DEFAULT 'Applicant',
  phone_number VARCHAR(20),
  company_name VARCHAR(255),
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

Create migration file: `database/migrations/002_create_sessions_table.sql`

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

**Run migrations:**

```bash
cd database/migrations
for file in *.sql; do
    mysql -u local39_user -p local39_apprenticeship < "$file"
    echo "Ran migration: $file"
done
```

### Step 7: Create Admin User Seed

Create `database/seeds/admin_user.sql`:

```sql
-- Admin user (password: Admin123!)
INSERT INTO users (email, password_hash, full_name, user_type, email_verified, is_active)
VALUES (
  'admin@local39.org',
  '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyMvTaQbz/4a',
  'System Administrator',
  'Admin',
  TRUE,
  TRUE
);

-- Test applicant (password: Test123!)
INSERT INTO users (email, password_hash, full_name, user_type, email_verified, is_active)
VALUES (
  'applicant@test.com',
  '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'Test Applicant',
  'Applicant',
  TRUE,
  TRUE
);
```

```bash
# Run seed
mysql -u local39_user -p local39_apprenticeship < database/seeds/admin_user.sql
```

---

## Phase 1.3: Core Backend Components

### Step 8: Create Database Connection

`src/Config/Database.php`:

```php
<?php
namespace App\Config;

use PDO;
use PDOException;

class Database {
    private static $instance = null;
    private $connection;

    private function __construct() {
        $host = $_ENV['DB_HOST'];
        $port = $_ENV['DB_PORT'];
        $db = $_ENV['DB_DATABASE'];
        $user = $_ENV['DB_USERNAME'];
        $pass = $_ENV['DB_PASSWORD'];

        $dsn = "mysql:host=$host;port=$port;dbname=$db;charset=utf8mb4";

        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];

        try {
            $this->connection = new PDO($dsn, $user, $pass, $options);
        } catch (PDOException $e) {
            error_log("Database connection failed: " . $e->getMessage());
            throw new \Exception("Database connection failed");
        }
    }

    public static function getInstance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    public function getConnection() {
        return $this->connection;
    }

    private function __clone() {}
    public function __wakeup() {
        throw new \Exception("Cannot unserialize singleton");
    }
}
```

### Step 9: Create Base Model Class

`src/Models/Model.php`:

```php
<?php
namespace App\Models;

use App\Config\Database;
use PDO;

abstract class Model {
    protected static $table;
    protected static $fillable = [];
    protected $attributes = [];
    protected $pdo;

    public function __construct(array $attributes = []) {
        $this->pdo = Database::getInstance()->getConnection();
        $this->attributes = $attributes;
    }

    public function __get($key) {
        return $this->attributes[$key] ?? null;
    }

    public function __set($key, $value) {
        $this->attributes[$key] = $value;
    }

    public static function find($id) {
        $instance = new static();
        $stmt = $instance->pdo->prepare("SELECT * FROM " . static::$table . " WHERE id = ?");
        $stmt->execute([$id]);
        $data = $stmt->fetch();

        return $data ? new static($data) : null;
    }

    public static function all($orderBy = 'id', $limit = null) {
        $instance = new static();
        $order = self::parseOrderBy($orderBy);
        $sql = "SELECT * FROM " . static::$table . " ORDER BY $order";

        if ($limit) {
            $sql .= " LIMIT " . intval($limit);
        }

        $stmt = $instance->pdo->query($sql);
        $results = $stmt->fetchAll();

        return array_map(fn($data) => new static($data), $results);
    }

    public static function filter(array $conditions, $orderBy = 'id', $limit = null) {
        $instance = new static();
        $where = [];
        $params = [];

        foreach ($conditions as $key => $value) {
            $where[] = "$key = ?";
            $params[] = $value;
        }

        $order = self::parseOrderBy($orderBy);
        $sql = "SELECT * FROM " . static::$table . " WHERE " . implode(' AND ', $where) . " ORDER BY $order";

        if ($limit) {
            $sql .= " LIMIT " . intval($limit);
        }

        $stmt = $instance->pdo->prepare($sql);
        $stmt->execute($params);
        $results = $stmt->fetchAll();

        return array_map(fn($data) => new static($data), $results);
    }

    public static function create(array $data) {
        $instance = new static();
        $fillable = array_intersect_key($data, array_flip(static::$fillable));

        $columns = implode(', ', array_keys($fillable));
        $placeholders = implode(', ', array_fill(0, count($fillable), '?'));

        $sql = "INSERT INTO " . static::$table . " ($columns) VALUES ($placeholders)";
        $stmt = $instance->pdo->prepare($sql);
        $stmt->execute(array_values($fillable));

        $id = $instance->pdo->lastInsertId();
        return static::find($id);
    }

    public function update(array $data) {
        $fillable = array_intersect_key($data, array_flip(static::$fillable));
        $set = [];
        $params = [];

        foreach ($fillable as $key => $value) {
            $set[] = "$key = ?";
            $params[] = $value;
        }

        $params[] = $this->id;

        $sql = "UPDATE " . static::$table . " SET " . implode(', ', $set) . " WHERE id = ?";
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);

        // Reload
        $updated = static::find($this->id);
        $this->attributes = $updated->attributes;

        return $this;
    }

    public function delete() {
        $stmt = $this->pdo->prepare("DELETE FROM " . static::$table . " WHERE id = ?");
        return $stmt->execute([$this->id]);
    }

    private static function parseOrderBy($orderBy) {
        if (strpos($orderBy, '-') === 0) {
            return substr($orderBy, 1) . ' DESC';
        }
        return $orderBy . ' ASC';
    }

    public function toArray() {
        return $this->attributes;
    }
}
```

### Step 10: Create User Model

`src/Models/User.php`:

```php
<?php
namespace App\Models;

class User extends Model {
    protected static $table = 'users';
    protected static $fillable = [
        'email', 'password_hash', 'full_name', 'user_type',
        'phone_number', 'company_name', 'email_verified', 'is_active'
    ];

    public static function findByEmail($email) {
        $results = static::filter(['email' => $email], 'id', 1);
        return $results[0] ?? null;
    }

    public function verifyPassword($password) {
        return password_verify($password, $this->password_hash);
    }

    public static function createWithPassword($email, $password, $fullName, $userType = 'Applicant') {
        return static::create([
            'email' => $email,
            'password_hash' => password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]),
            'full_name' => $fullName,
            'user_type' => $userType,
            'email_verified' => false,
            'is_active' => true
        ]);
    }
}
```

### Step 11: Create JWT Utility

`src/Utils/JWT.php`:

```php
<?php
namespace App\Utils;

use Firebase\JWT\JWT as FirebaseJWT;
use Firebase\JWT\Key;

class JWT {
    private static function getSecret() {
        return $_ENV['JWT_SECRET'];
    }

    public static function generateAccessToken($user) {
        $payload = [
            'sub' => $user->id,
            'email' => $user->email,
            'user_type' => $user->user_type,
            'iat' => time(),
            'exp' => time() + intval($_ENV['JWT_ACCESS_EXPIRY'])
        ];

        return FirebaseJWT::encode($payload, self::getSecret(), 'HS256');
    }

    public static function generateRefreshToken($user) {
        $payload = [
            'sub' => $user->id,
            'type' => 'refresh',
            'iat' => time(),
            'exp' => time() + intval($_ENV['JWT_REFRESH_EXPIRY'])
        ];

        return FirebaseJWT::encode($payload, self::getSecret(), 'HS256');
    }

    public static function decode($token) {
        try {
            return FirebaseJWT::decode($token, new Key(self::getSecret(), 'HS256'));
        } catch (\Exception $e) {
            return null;
        }
    }
}
```

### Step 12: Create Response Utility

`src/Utils/Response.php`:

```php
<?php
namespace App\Utils;

class Response {
    public static function json($data, $statusCode = 200) {
        http_response_code($statusCode);
        header('Content-Type: application/json');
        echo json_encode([
            'success' => true,
            'data' => $data,
            'timestamp' => date('c')
        ]);
        exit;
    }

    public static function error($message, $statusCode = 400, $details = null) {
        http_response_code($statusCode);
        header('Content-Type: application/json');
        echo json_encode([
            'success' => false,
            'error' => [
                'message' => $message,
                'details' => $details
            ],
            'timestamp' => date('c')
        ]);
        exit;
    }

    public static function success($message, $data = null) {
        self::json(['message' => $message, 'data' => $data], 200);
    }
}
```

### Step 13: Create Auth Controller

`src/Controllers/AuthController.php`:

```php
<?php
namespace App\Controllers;

use App\Models\User;
use App\Utils\JWT;
use App\Utils\Response;

class AuthController {
    public function register() {
        $data = json_decode(file_get_contents('php://input'), true);

        // Validate
        if (empty($data['email']) || empty($data['password']) || empty($data['full_name'])) {
            Response::error('Email, password, and full name are required', 400);
        }

        // Check if user exists
        if (User::findByEmail($data['email'])) {
            Response::error('Email already registered', 409);
        }

        // Create user
        $user = User::createWithPassword(
            $data['email'],
            $data['password'],
            $data['full_name'],
            $data['user_type'] ?? 'Applicant'
        );

        // Generate tokens
        $accessToken = JWT::generateAccessToken($user);
        $refreshToken = JWT::generateRefreshToken($user);

        Response::json([
            'user' => [
                'id' => $user->id,
                'email' => $user->email,
                'full_name' => $user->full_name,
                'user_type' => $user->user_type
            ],
            'access_token' => $accessToken,
            'refresh_token' => $refreshToken
        ], 201);
    }

    public function login() {
        $data = json_decode(file_get_contents('php://input'), true);

        // Validate
        if (empty($data['email']) || empty($data['password'])) {
            Response::error('Email and password are required', 400);
        }

        // Find user
        $user = User::findByEmail($data['email']);
        if (!$user || !$user->verifyPassword($data['password'])) {
            Response::error('Invalid credentials', 401);
        }

        if (!$user->is_active) {
            Response::error('Account is inactive', 403);
        }

        // Update last login
        $user->update(['last_login_at' => date('Y-m-d H:i:s')]);

        // Generate tokens
        $accessToken = JWT::generateAccessToken($user);
        $refreshToken = JWT::generateRefreshToken($user);

        Response::json([
            'user' => [
                'id' => $user->id,
                'email' => $user->email,
                'full_name' => $user->full_name,
                'user_type' => $user->user_type
            ],
            'access_token' => $accessToken,
            'refresh_token' => $refreshToken
        ]);
    }

    public function me($user) {
        Response::json([
            'id' => $user->id,
            'email' => $user->email,
            'full_name' => $user->full_name,
            'user_type' => $user->user_type,
            'phone_number' => $user->phone_number,
            'company_name' => $user->company_name
        ]);
    }

    public function updateMe($user) {
        $data = json_decode(file_get_contents('php://input'), true);

        $allowedFields = ['full_name', 'user_type', 'phone_number', 'company_name'];
        $updateData = array_intersect_key($data, array_flip($allowedFields));

        $user->update($updateData);

        Response::json([
            'id' => $user->id,
            'email' => $user->email,
            'full_name' => $user->full_name,
            'user_type' => $user->user_type,
            'phone_number' => $user->phone_number,
            'company_name' => $user->company_name
        ]);
    }
}
```

### Step 14: Create Auth Middleware

`src/Middleware/AuthMiddleware.php`:

```php
<?php
namespace App\Middleware;

use App\Models\User;
use App\Utils\JWT;
use App\Utils\Response;

class AuthMiddleware {
    public static function authenticate() {
        $headers = getallheaders();
        $authHeader = $headers['Authorization'] ?? '';

        if (!preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
            Response::error('Missing or invalid authorization header', 401);
        }

        $token = $matches[1];
        $payload = JWT::decode($token);

        if (!$payload) {
            Response::error('Invalid or expired token', 401);
        }

        $user = User::find($payload->sub);
        if (!$user || !$user->is_active) {
            Response::error('User not found or inactive', 401);
        }

        return $user;
    }
}
```

### Step 15: Create CORS Middleware

`src/Middleware/CorsMiddleware.php`:

```php
<?php
namespace App\Middleware;

class CorsMiddleware {
    public static function handle() {
        $origin = $_ENV['FRONTEND_URL'];

        header("Access-Control-Allow-Origin: $origin");
        header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, Authorization');
        header('Access-Control-Allow-Credentials: true');
        header('Access-Control-Max-Age: 86400');

        if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
            http_response_code(204);
            exit;
        }
    }
}
```

### Step 16: Create Router

`src/Config/Routes.php`:

```php
<?php
namespace App\Config;

use App\Controllers\AuthController;
use App\Middleware\AuthMiddleware;
use App\Utils\Response;

class Router {
    private $routes = [];
    private $prefix = '/api/v1';

    public function addRoute($method, $path, $handler, $protected = false) {
        $this->routes[] = [
            'method' => strtoupper($method),
            'path' => $this->prefix . $path,
            'handler' => $handler,
            'protected' => $protected
        ];
    }

    public function dispatch() {
        $method = $_SERVER['REQUEST_METHOD'];
        $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

        foreach ($this->routes as $route) {
            if ($route['method'] === $method && $route['path'] === $path) {
                $user = null;

                if ($route['protected']) {
                    $user = AuthMiddleware::authenticate();
                }

                call_user_func($route['handler'], $user);
                return;
            }
        }

        Response::error('Not found', 404);
    }
}
```

### Step 17: Create Entry Point

`public/index.php`:

```php
<?php
require __DIR__ . '/../vendor/autoload.php';

use App\Config\Router;
use App\Controllers\AuthController;
use App\Middleware\CorsMiddleware;
use Dotenv\Dotenv;

// Load environment variables
$dotenv = Dotenv::createImmutable(__DIR__ . '/..');
$dotenv->load();

// Handle CORS
CorsMiddleware::handle();

// Create router
$router = new Router();

// Auth routes
$router->addRoute('POST', '/auth/register', function() {
    $controller = new AuthController();
    $controller->register();
});

$router->addRoute('POST', '/auth/login', function() {
    $controller = new AuthController();
    $controller->login();
});

$router->addRoute('GET', '/auth/me', function($user) {
    $controller = new AuthController();
    $controller->me($user);
}, true);

$router->addRoute('PUT', '/auth/me', function($user) {
    $controller = new AuthController();
    $controller->updateMe($user);
}, true);

// Dispatch request
try {
    $router->dispatch();
} catch (\Exception $e) {
    error_log($e->getMessage());
    \App\Utils\Response::error('Internal server error', 500);
}
```

### Step 18: Configure Nginx/Apache

**For PHP Built-in Server (Development):**

```bash
cd public
php -S localhost:8000
```

**For Nginx:**

Create `/etc/nginx/sites-available/local39-api`:

```nginx
server {
    listen 80;
    server_name api.local39.test;
    root /path/to/local39-backend/public;
    index index.php;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        fastcgi_pass unix:/var/run/php/php8.1-fpm.sock;
        fastcgi_index index.php;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        include fastcgi_params;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/local39-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## Phase 1.4: Frontend Integration

### Step 19: Modify Frontend API Client

Edit `src/api/base44Client.js`:

```javascript
// Replace Base44 SDK with custom API client
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

class ApiClient {
  constructor() {
    this.baseUrl = API_BASE_URL;
    this.token = localStorage.getItem('access_token');
  }

  setToken(token) {
    this.token = token;
    localStorage.setItem('access_token', token);
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('access_token');
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || 'Request failed');
    }

    return data.data;
  }

  // Auth methods
  auth = {
    register: async (email, password, full_name, user_type = 'Applicant') => {
      const data = await this.request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, full_name, user_type })
      });
      this.setToken(data.access_token);
      return data.user;
    },

    login: async (email, password) => {
      const data = await this.request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      this.setToken(data.access_token);
      return data.user;
    },

    me: async () => {
      return await this.request('/auth/me');
    },

    updateMe: async (updates) => {
      return await this.request('/auth/me', {
        method: 'PUT',
        body: JSON.stringify(updates)
      });
    },

    redirectToLogin: (returnUrl) => {
      window.location.href = `/login?return=${encodeURIComponent(returnUrl)}`;
    },

    logout: () => {
      this.clearToken();
      window.location.href = '/';
    }
  };

  // Placeholder for entities (will implement in Phase 2)
  entities = {
    Application: {},
    ExamSession: {},
    // ... etc
  };

  // Placeholder for integrations (will implement in Phase 2)
  integrations = {
    Core: {}
  };
}

export const base44 = new ApiClient();
```

### Step 20: Create Login Page

Create `src/pages/Login.jsx`:

```jsx
import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnUrl = searchParams.get('return') || '/';

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await base44.auth.login(email, password);
      navigate(returnUrl);
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl text-center">
            Local 39 Apprenticeship
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Password</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
```

Add route to `src/pages/index.jsx`:

```jsx
import Login from "./Login";

// Add to PAGES object
const PAGES = {
  // ... existing pages
  Login: Login,
};

// Add to routes
<Route path="/Login" element={<Login />} />
```

### Step 21: Create .env for Frontend

Create `/.env`:

```env
VITE_API_URL=http://localhost:8000/api/v1
```

---

## Phase 1 Testing

### Step 22: Test Authentication

```bash
# Start backend
cd ~/projects/local39-backend/public
php -S localhost:8000

# Start frontend
cd ~/projects/Base44-L39
npm install
npm run dev
```

**Test in Browser:**
1. Go to `http://localhost:5173/Login`
2. Login with: `admin@local39.org` / `Admin123!`
3. Should redirect to home page
4. Check browser console for auth token

**Test with cURL:**

```bash
# Register
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"Test123!","full_name":"Test User"}'

# Login
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"Test123!"}'

# Get current user (use token from login response)
curl -X GET http://localhost:8000/api/v1/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN_HERE"
```

---

## Phase 1 Completion Checklist

- [ ] PHP 8.1+ installed
- [ ] MariaDB installed and running
- [ ] Composer installed
- [ ] Backend project structure created
- [ ] Dependencies installed (composer install)
- [ ] Database created
- [ ] Users and sessions tables created
- [ ] Admin user seeded
- [ ] Database connection working
- [ ] Base Model class created
- [ ] User Model created
- [ ] JWT utility created
- [ ] Auth Controller created
- [ ] Auth Middleware created
- [ ] CORS Middleware created
- [ ] Router created
- [ ] Entry point (index.php) created
- [ ] Web server configured
- [ ] Frontend API client modified
- [ ] Login page created
- [ ] Frontend .env configured
- [ ] Authentication tested (register, login, me)
- [ ] CORS working between frontend/backend
- [ ] JWT tokens generating and validating

---

**Phase 1 Complete!** You now have:
- ✅ Development environment set up
- ✅ MariaDB database configured
- ✅ PHP backend structure
- ✅ User authentication system (JWT)
- ✅ Frontend connected to backend
- ✅ Basic login/logout working

**Next:** Move to Phase 2 to implement core features (Application form, submission, status tracking)

---

# PHASE 2: CORE FEATURES

**Goal:** Implement application submission system with document upload and status tracking.

**Duration:** 2-3 weeks

---

## Phase 2.1: Application Entity Implementation

### Step 23: Create Applications Table Migration

Create `database/migrations/003_create_applications_table.sql`:

```sql
CREATE TABLE applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uuid VARCHAR(36) UNIQUE NOT NULL DEFAULT (UUID()),

  -- Application Tracking
  application_number INT UNIQUE NOT NULL,
  status ENUM(
    'Submitted', 'VerificationPending', 'Verified', 'ExamScheduled',
    'ExamCompleted', 'Ranked', 'Eligible', 'Dispatched', 'Indentured'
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

  -- Education
  education_level ENUM(
    'High School Diploma', 'GED', 'Some College',
    'Associates Degree', 'Bachelors Degree', 'Higher'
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

  -- Demographics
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

  -- Verification
  checked_in_at DATETIME,
  verified_at DATETIME,
  verified_by VARCHAR(255),

  -- Exam Assignment
  exam_session_id INT,

  -- Admin Notes
  admin_notes TEXT,

  -- Audit Fields
  created_by VARCHAR(255) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_application_number (application_number),
  INDEX idx_status (status),
  INDEX idx_created_by (created_by),
  INDEX idx_primary_location (primary_location),
  INDEX idx_walk_in_number (walk_in_number),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB;
```

Run migration:
```bash
mysql -u local39_user -p local39_apprenticeship < database/migrations/003_create_applications_table.sql
```

### Step 24: Create Files Table Migration

Create `database/migrations/004_create_files_table.sql`:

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
  file_size INT,

  -- Association
  related_entity_type VARCHAR(50),
  related_entity_id INT,

  uploaded_by VARCHAR(255),
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  is_deleted BOOLEAN DEFAULT FALSE,
  deleted_at DATETIME,

  INDEX idx_related_entity (related_entity_type, related_entity_id),
  INDEX idx_uploaded_by (uploaded_by),
  INDEX idx_file_type (file_type)
) ENGINE=InnoDB;
```

Run migration:
```bash
mysql -u local39_user -p local39_apprenticeship < database/migrations/004_create_files_table.sql
```

### Step 25: Create Application Model

`src/Models/Application.php`:

```php
<?php
namespace App\Models;

class Application extends Model {
    protected static $table = 'applications';
    protected static $fillable = [
        'application_number', 'status', 'walk_in_number',
        'first_name', 'middle_name', 'last_name', 'email', 'phone_number',
        'alternate_phone', 'date_of_birth', 'ssn_last_four',
        'street_address', 'city', 'state', 'zip_code',
        'primary_location', 'secondary_location', 'willing_to_relocate',
        'classification_preferences',
        'education_level', 'high_school_name', 'graduation_year', 'additional_education',
        'current_employer', 'current_position', 'years_of_experience', 'relevant_experience',
        'military_service', 'military_branch', 'military_rank', 'service_dates', 'honorable_discharge',
        'gender', 'ethnicity', 'veteran_status',
        'needs_accommodation', 'accommodation_details',
        'diploma_url', 'photo_id_url', 'applicant_photo_url', 'photo_locked', 'custom_documents',
        'checked_in_at', 'verified_at', 'verified_by',
        'exam_session_id', 'admin_notes',
        'created_by'
    ];

    public static function getNextApplicationNumber() {
        $instance = new static();
        $stmt = $instance->pdo->query("SELECT MAX(application_number) as max_num FROM " . static::$table);
        $result = $stmt->fetch();
        return ($result['max_num'] ?? 0) + 1;
    }

    public static function findByCreatedBy($email) {
        return static::filter(['created_by' => $email], '-created_at', 1);
    }
}
```

### Step 26: Create File Model

`src/Models/File.php`:

```php
<?php
namespace App\Models;

class File extends Model {
    protected static $table = 'files';
    protected static $fillable = [
        'original_filename', 'stored_filename', 'file_path', 'file_url',
        'file_type', 'mime_type', 'file_size',
        'related_entity_type', 'related_entity_id',
        'uploaded_by', 'is_deleted'
    ];
}
```

### Step 27: Create File Upload Service

`src/Services/FileUploadService.php`:

```php
<?php
namespace App\Services;

use App\Models\File;
use Exception;

class FileUploadService {
    private $allowedTypes = [
        'diploma' => [
            'mimes' => ['image/jpeg', 'image/png', 'application/pdf'],
            'max_size' => 10 * 1024 * 1024, // 10MB
            'path' => 'diplomas/'
        ],
        'photo_id' => [
            'mimes' => ['image/jpeg', 'image/png'],
            'max_size' => 5 * 1024 * 1024, // 5MB
            'path' => 'photo_ids/'
        ],
        'applicant_photo' => [
            'mimes' => ['image/jpeg', 'image/png'],
            'max_size' => 2 * 1024 * 1024, // 2MB
            'path' => 'applicant_photos/'
        ],
        'custom_document' => [
            'mimes' => ['image/jpeg', 'image/png', 'application/pdf'],
            'max_size' => 10 * 1024 * 1024, // 10MB
            'path' => 'documents/'
        ],
        'csv_import' => [
            'mimes' => ['text/csv', 'text/plain', 'application/vnd.ms-excel'],
            'max_size' => 5 * 1024 * 1024, // 5MB
            'path' => 'imports/'
        ]
    ];

    private $storagePath;

    public function __construct() {
        $this->storagePath = __DIR__ . '/../../storage/uploads/';
    }

    public function upload($file, $fileType, $uploadedBy) {
        // Validate file type
        if (!isset($this->allowedTypes[$fileType])) {
            throw new Exception("Invalid file type: $fileType");
        }

        $config = $this->allowedTypes[$fileType];

        // Validate file
        $this->validateFile($file, $config);

        // Generate unique filename
        $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
        $storedFilename = uniqid() . '_' . time() . '.' . $extension;

        // Create directory if not exists
        $targetDir = $this->storagePath . $config['path'];
        if (!is_dir($targetDir)) {
            mkdir($targetDir, 0755, true);
        }

        // Move uploaded file
        $targetPath = $targetDir . $storedFilename;
        if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
            throw new Exception("Failed to upload file");
        }

        // Generate URL
        $fileUrl = $_ENV['APP_URL'] . '/uploads/' . $config['path'] . $storedFilename;

        // Create database record
        $fileRecord = File::create([
            'original_filename' => $file['name'],
            'stored_filename' => $storedFilename,
            'file_path' => $targetPath,
            'file_url' => $fileUrl,
            'file_type' => $fileType,
            'mime_type' => $file['type'],
            'file_size' => $file['size'],
            'uploaded_by' => $uploadedBy,
            'is_deleted' => false
        ]);

        return [
            'file_url' => $fileUrl,
            'file_id' => $fileRecord->id
        ];
    }

    private function validateFile($file, $config) {
        // Check upload errors
        if ($file['error'] !== UPLOAD_ERR_OK) {
            throw new Exception("File upload error: " . $file['error']);
        }

        // Check file size
        if ($file['size'] > $config['max_size']) {
            throw new Exception("File size exceeds maximum allowed size");
        }

        // Check MIME type
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mimeType = finfo_file($finfo, $file['tmp_name']);
        finfo_close($finfo);

        if (!in_array($mimeType, $config['mimes'])) {
            throw new Exception("Invalid file type. Allowed: " . implode(', ', $config['mimes']));
        }
    }
}
```

### Step 28: Create File Controller

`src/Controllers/FileController.php`:

```php
<?php
namespace App\Controllers;

use App\Services\FileUploadService;
use App\Utils\Response;

class FileController {
    private $fileService;

    public function __construct() {
        $this->fileService = new FileUploadService();
    }

    public function upload($user) {
        if (!isset($_FILES['file'])) {
            Response::error('No file provided', 400);
        }

        $file = $_FILES['file'];
        $fileType = $_POST['type'] ?? 'custom_document';

        try {
            $result = $this->fileService->upload($file, $fileType, $user->email);
            Response::json($result, 201);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }
}
```

### Step 29: Create Application Service

`src/Services/ApplicationService.php`:

```php
<?php
namespace App\Services;

use App\Models\Application;
use Exception;

class ApplicationService {
    public function create($data, $userEmail) {
        // Validate required fields
        $required = ['first_name', 'last_name', 'email', 'phone_number',
                     'date_of_birth', 'ssn_last_four', 'street_address',
                     'city', 'state', 'zip_code', 'primary_location',
                     'education_level'];

        foreach ($required as $field) {
            if (empty($data[$field])) {
                throw new Exception("Required field missing: $field");
            }
        }

        // Check if user already has an application
        $existing = Application::findByCreatedBy($userEmail);
        if (!empty($existing)) {
            throw new Exception("You already have an application submitted");
        }

        // Get next application number
        $applicationNumber = Application::getNextApplicationNumber();

        // Prepare data
        $applicationData = array_merge($data, [
            'application_number' => $applicationNumber,
            'status' => 'Submitted',
            'created_by' => $userEmail
        ]);

        // Handle JSON fields
        if (isset($applicationData['classification_preferences']) && is_array($applicationData['classification_preferences'])) {
            $applicationData['classification_preferences'] = json_encode($applicationData['classification_preferences']);
        }

        // Create application
        $application = Application::create($applicationData);

        return $application;
    }

    public function getAll($filters = [], $orderBy = '-created_at') {
        if (empty($filters)) {
            return Application::all($orderBy);
        } else {
            return Application::filter($filters, $orderBy);
        }
    }

    public function getById($id) {
        $application = Application::find($id);
        if (!$application) {
            throw new Exception("Application not found");
        }
        return $application;
    }

    public function update($id, $data, $userEmail, $isAdmin = false) {
        $application = $this->getById($id);

        // Check permissions
        if (!$isAdmin && $application->created_by !== $userEmail) {
            throw new Exception("Unauthorized to update this application");
        }

        // Handle JSON fields
        if (isset($data['classification_preferences']) && is_array($data['classification_preferences'])) {
            $data['classification_preferences'] = json_encode($data['classification_preferences']);
        }

        if (isset($data['custom_documents']) && is_array($data['custom_documents'])) {
            $data['custom_documents'] = json_encode($data['custom_documents']);
        }

        $application->update($data);
        return $application;
    }
}
```

### Step 30: Create Application Controller

`src/Controllers/ApplicationController.php`:

```php
<?php
namespace App\Controllers;

use App\Services\ApplicationService;
use App\Services\EmailService;
use App\Utils\Response;

class ApplicationController {
    private $service;
    private $emailService;

    public function __construct() {
        $this->service = new ApplicationService();
        $this->emailService = new EmailService();
    }

    public function create($user) {
        $data = json_decode(file_get_contents('php://input'), true);

        try {
            $application = $this->service->create($data, $user->email);

            // Send confirmation email
            $this->emailService->sendApplicationConfirmation($application);

            Response::json($application->toArray(), 201);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    public function getAll($user) {
        // Check if admin
        $isAdmin = in_array($user->user_type, ['Admin', 'Coordinator', 'VerificationStaff']);

        try {
            if ($isAdmin) {
                // Admins can see all applications
                $applications = $this->service->getAll();
            } else {
                // Applicants can only see their own
                $applications = $this->service->getAll(['created_by' => $user->email]);
            }

            $result = array_map(fn($app) => $app->toArray(), $applications);
            Response::json($result);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    public function getById($user, $id) {
        try {
            $application = $this->service->getById($id);

            // Check permissions
            $isAdmin = in_array($user->user_type, ['Admin', 'Coordinator', 'VerificationStaff']);
            if (!$isAdmin && $application->created_by !== $user->email) {
                Response::error('Unauthorized', 403);
            }

            Response::json($application->toArray());
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 404);
        }
    }

    public function update($user, $id) {
        $data = json_decode(file_get_contents('php://input'), true);
        $isAdmin = in_array($user->user_type, ['Admin', 'Coordinator', 'VerificationStaff']);

        try {
            $application = $this->service->update($id, $data, $user->email, $isAdmin);
            Response::json($application->toArray());
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    public function getMy($user) {
        try {
            $applications = $this->service->getAll(['created_by' => $user->email], '-created_at');
            $result = array_map(fn($app) => $app->toArray(), $applications);
            Response::json($result);
        } catch (\Exception $e) {
            Response::error($e->getMessage(), 400);
        }
    }

    public function getNextNumber($user) {
        $nextNumber = Application::getNextApplicationNumber();
        Response::json(['next_number' => $nextNumber]);
    }
}
```

### Step 31: Create Email Service

Create `database/migrations/005_create_email_log_table.sql`:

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

`src/Services/EmailService.php`:

```php
<?php
namespace App\Services;

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;
use App\Config\Database;

class EmailService {
    private $mailer;
    private $pdo;

    public function __construct() {
        $this->pdo = Database::getInstance()->getConnection();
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
        $this->mailer->isHTML(true);
    }

    public function send($to, $subject, $body) {
        try {
            $this->mailer->clearAddresses();
            $this->mailer->addAddress($to);
            $this->mailer->Subject = $subject;
            $this->mailer->Body = $body;

            $success = $this->mailer->send();

            $this->logEmail($to, $subject, $body, $success ? 'sent' : 'failed');

            return ['success' => $success];
        } catch (Exception $e) {
            $this->logEmail($to, $subject, $body, 'failed', $e->getMessage());
            throw new \Exception("Email sending failed: " . $e->getMessage());
        }
    }

    public function sendApplicationConfirmation($application) {
        $subject = "Application Received - Local 39 Apprenticeship";

        $body = "
            <h2>Application Received</h2>
            <p>Dear {$application->first_name} {$application->last_name},</p>
            <p>Thank you for submitting your application for the Local 39 Apprenticeship Program!</p>

            <h3>Your Application Details:</h3>
            <ul>
                <li><strong>Application Number:</strong> {$application->application_number}</li>
                <li><strong>Submitted:</strong> " . date('F j, Y, g:i a') . "</li>
                <li><strong>Primary Location:</strong> {$application->primary_location}</li>
            </ul>

            <h3>Next Steps:</h3>
            <ol>
                <li>Bring your ORIGINAL documents for verification</li>
                <li>We will review your application and documents</li>
                <li>You will receive your exam assignment within a few days</li>
            </ol>

            <p>If you have any questions, please contact us at (415) 285-3939.</p>

            <p>Best regards,<br>
            Local 39 Training Department</p>
        ";

        return $this->send($application->email, $subject, $body);
    }

    private function logEmail($recipient, $subject, $body, $status, $error = null) {
        $stmt = $this->pdo->prepare("
            INSERT INTO email_log (recipient_email, subject, body, status, error_message, sent_at)
            VALUES (?, ?, ?, ?, ?, ?)
        ");

        $stmt->execute([
            $recipient,
            $subject,
            $body,
            $status,
            $error,
            $status === 'sent' ? date('Y-m-d H:i:s') : null
        ]);
    }
}
```

### Step 32: Update Routes

Update `public/index.php` to add new routes:

```php
// ... existing auth routes

// File upload route
$router->addRoute('POST', '/files/upload', function($user) {
    $controller = new \App\Controllers\FileController();
    $controller->upload($user);
}, true);

// Application routes
$router->addRoute('GET', '/applications', function($user) {
    $controller = new \App\Controllers\ApplicationController();
    $controller->getAll($user);
}, true);

$router->addRoute('GET', '/applications/my', function($user) {
    $controller = new \App\Controllers\ApplicationController();
    $controller->getMy($user);
}, true);

$router->addRoute('GET', '/applications/next-number', function($user) {
    $controller = new \App\Controllers\ApplicationController();
    $controller->getNextNumber($user);
}, true);

$router->addRoute('POST', '/applications', function($user) {
    $controller = new \App\Controllers\ApplicationController();
    $controller->create($user);
}, true);

// Note: For GET/PUT with ID parameter, we'll need to enhance the router
// For now, we'll handle it in the next step
```

### Step 33: Enhance Router to Handle URL Parameters

Update `src/Config/Router.php`:

```php
<?php
namespace App\Config;

use App\Middleware\AuthMiddleware;
use App\Utils\Response;

class Router {
    private $routes = [];
    private $prefix = '/api/v1';

    public function addRoute($method, $path, $handler, $protected = false) {
        $this->routes[] = [
            'method' => strtoupper($method),
            'path' => $this->prefix . $path,
            'pattern' => $this->prefix . preg_replace('/\{[^\}]+\}/', '([^/]+)', $path),
            'handler' => $handler,
            'protected' => $protected
        ];
    }

    public function dispatch() {
        $method = $_SERVER['REQUEST_METHOD'];
        $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

        foreach ($this->routes as $route) {
            if ($route['method'] === $method) {
                // Convert route pattern to regex
                $pattern = '#^' . $route['pattern'] . '$#';

                if (preg_match($pattern, $path, $matches)) {
                    array_shift($matches); // Remove full match

                    $user = null;
                    if ($route['protected']) {
                        $user = AuthMiddleware::authenticate();
                    }

                    // Pass user and URL parameters to handler
                    call_user_func($route['handler'], $user, ...$matches);
                    return;
                }
            }
        }

        Response::error('Not found', 404);
    }
}
```

Now add routes with parameters:

```php
// In public/index.php

$router->addRoute('GET', '/applications/{id}', function($user, $id) {
    $controller = new \App\Controllers\ApplicationController();
    $controller->getById($user, $id);
}, true);

$router->addRoute('PUT', '/applications/{id}', function($user, $id) {
    $controller = new \App\Controllers\ApplicationController();
    $controller->update($user, $id);
}, true);
```

---

## Phase 2.2: Frontend Integration

### Step 34: Update Frontend API Client

Update `src/api/base44Client.js` to add Application entity methods:

```javascript
// ... existing code ...

  entities = {
    Application: {
      // Get all applications
      list: async (orderBy = '-created_at', limit = null) => {
        const params = new URLSearchParams();
        if (orderBy) params.append('orderBy', orderBy);
        if (limit) params.append('limit', limit);

        return await this.request(`/applications?${params}`);
      },

      // Filter applications
      filter: async (conditions, orderBy = '-created_at', limit = null) => {
        // For "my applications", use the /applications/my endpoint
        if (conditions.created_by) {
          return await this.request('/applications/my');
        }

        // Otherwise use list with filters
        return await this.entities.Application.list(orderBy, limit);
      },

      // Create application
      create: async (data) => {
        return await this.request('/applications', {
          method: 'POST',
          body: JSON.stringify(data)
        });
      },

      // Update application
      update: async (id, data) => {
        return await this.request(`/applications/${id}`, {
          method: 'PUT',
          body: JSON.stringify(data)
        });
      },

      // Get single application
      find: async (id) => {
        return await this.request(`/applications/${id}`);
      }
    }
  };

  integrations = {
    Core: {
      // Upload file
      UploadFile: async ({ file, type = 'custom_document' }) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('type', type);

        const url = `${this.baseUrl}/files/upload`;
        const headers = {};

        if (this.token) {
          headers['Authorization'] = `Bearer ${this.token}`;
        }

        const response = await fetch(url, {
          method: 'POST',
          headers,
          body: formData
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error?.message || 'Upload failed');
        }

        return data.data;
      },

      // Send email (backend handles this automatically)
      SendEmail: async ({ to, subject, body }) => {
        // This is handled server-side
        // No need to implement on frontend
        return { success: true };
      }
    }
  };

// ... rest of code ...
```

### Step 35: Update DocumentUpload Component

Update `src/components/application/DocumentUpload.jsx` to specify file types:

```jsx
// Find the handleFileUpload function and update it:

const handleFileUpload = async (file, field) => {
  setUploading(prev => ({ ...prev, [field]: true }));
  setErrors(prev => ({ ...prev, [field]: null }));

  try {
    // Determine file type based on field
    const fileType = field === 'diploma' ? 'diploma' : 'photo_id';

    const result = await base44.integrations.Core.UploadFile({
      file,
      type: fileType
    });

    onChange({ [field]: result.file_url });
    setUploadedFiles(prev => ({ ...prev, [field]: file.name }));
  } catch (error) {
    setErrors(prev => ({ ...prev, [field]: error.message }));
  } finally {
    setUploading(prev => ({ ...prev, [field]: false }));
  }
};
```

### Step 36: Configure File Serving

Create `public/.htaccess` to serve uploaded files:

```apache
RewriteEngine On

# Allow access to uploads directory
RewriteCond %{REQUEST_URI} ^/uploads/
RewriteRule ^uploads/(.*)$ ../storage/uploads/$1 [L]

# Route all other requests to index.php
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ index.php [QSA,L]
```

Or for Nginx, update your site config:

```nginx
# Serve uploaded files
location /uploads/ {
    alias /path/to/local39-backend/storage/uploads/;
}

# API routes
location / {
    try_files $uri $uri/ /index.php?$query_string;
}
```

---

## Phase 2.3: Test Application Submission

### Step 37: Test File Upload

```bash
# Test file upload with cURL
curl -X POST http://localhost:8000/api/v1/files/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@/path/to/test.pdf" \
  -F "type=diploma"
```

### Step 38: Test Application Creation

```bash
# Test application creation
curl -X POST http://localhost:8000/api/v1/applications \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@test.com",
    "phone_number": "415-555-0100",
    "date_of_birth": "1995-01-15",
    "ssn_last_four": "1234",
    "street_address": "123 Main St",
    "city": "San Francisco",
    "state": "CA",
    "zip_code": "94102",
    "primary_location": "San Francisco",
    "education_level": "High School Diploma",
    "classification_preferences": ["Stationary Engineer"]
  }'
```

### Step 39: Test in Browser

1. Start backend: `php -S localhost:8000 -t public`
2. Start frontend: `npm run dev`
3. Login as test user
4. Navigate to `/Apply`
5. Fill out application form
6. Upload documents
7. Submit application
8. Check console for API responses
9. Verify email sent (check Mailtrap inbox)
10. Navigate to `/ApplicationStatus` to see your application

---

## Phase 2 Completion Checklist

- [ ] Applications table created
- [ ] Files table created
- [ ] Email log table created
- [ ] Application Model created
- [ ] File Model created
- [ ] FileUploadService created
- [ ] ApplicationService created
- [ ] EmailService created
- [ ] FileController created
- [ ] ApplicationController created
- [ ] Routes added for applications and files
- [ ] Router enhanced to handle URL parameters
- [ ] Frontend API client updated
- [ ] Document upload component updated
- [ ] File serving configured
- [ ] File upload tested
- [ ] Application creation tested
- [ ] Email sending tested
- [ ] Full application submission workflow tested

---

**Phase 2 Complete!** You now have:
- ✅ Application submission system
- ✅ Document upload functionality
- ✅ Application status tracking
- ✅ Email notifications
- ✅ File management system

**Next:** Move to Phase 3 for admin features (reviewing applications, verification, exam management)

---

*Continue to Phase 3 in next message...*
