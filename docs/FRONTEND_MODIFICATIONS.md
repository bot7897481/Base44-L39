# Frontend Modifications Summary
## Changes Required to Connect React Frontend to PHP Backend

---

## Overview

The existing React frontend was built to work with Base44 SDK. To connect it to your custom PHP backend, you need to modify **ONE main file** and add **ONE new page**. The rest of the application will work as-is!

---

## Files to Modify

### ✅ **1. src/api/base44Client.js** (PRIMARY CHANGE)

Replace the entire file with the custom API client provided in Phase 1, Step 19 of the implementation plan.

**Summary of changes:**
- Replace Base44 SDK import with custom ApiClient class
- Implement JWT token management (localStorage)
- Create auth methods (login, register, me, updateMe)
- Create entities methods (Application, ExamSession, Question, etc.)
- Create integrations methods (UploadFile, SendEmail)

**Location:** `src/api/base44Client.js`

**Lines to change:** Entire file (~200 lines)

**Difficulty:** Medium (copy-paste from implementation plan)

---

### ✅ **2. src/pages/Login.jsx** (NEW FILE)

Create a new login page component.

**Summary:**
- Form with email and password fields
- Calls `base44.auth.login()`
- Redirects to home page on success
- Shows error message on failure

**Location:** `src/pages/Login.jsx`

**Lines to add:** ~60 lines

**Difficulty:** Easy (copy-paste from implementation plan)

---

### ✅ **3. src/pages/index.jsx** (MINOR CHANGE)

Add the Login page to routing.

**Changes needed:**
```javascript
// Add import
import Login from "./Login";

// Add to PAGES object
const PAGES = {
  // ... existing pages
  Login: Login,
};

// Add route
<Route path="/Login" element={<Login />} />
```

**Location:** `src/pages/index.jsx`

**Lines to add:** 3 lines

**Difficulty:** Very Easy

---

### ✅ **4. .env** (NEW FILE - ROOT)

Create environment configuration file.

**Content:**
```env
VITE_API_URL=http://localhost:8000/api/v1
```

**Location:** `/.env` (root of frontend project)

**Lines to add:** 1 line

**Difficulty:** Very Easy

---

### ✅ **5. src/components/application/DocumentUpload.jsx** (MINOR CHANGE)

Specify file types when uploading.

**Change needed:**
```javascript
// In handleFileUpload function, add file type parameter:
const fileType = field === 'diploma' ? 'diploma' : 'photo_id';

const result = await base44.integrations.Core.UploadFile({
  file,
  type: fileType  // Add this line
});
```

**Location:** `src/components/application/DocumentUpload.jsx`

**Lines to change:** 2 lines

**Difficulty:** Easy

---

## Files That DON'T Need Changes

The following files work as-is without any modifications:

✅ **All UI Components** (`src/components/ui/*`)
✅ **All Application Form Components** (`src/components/application/*`)
✅ **All Page Components** except Login
- Apply.jsx
- ApplicationStatus.jsx
- ApplicationDetail.jsx
- Applications.jsx
- AdminDashboard.jsx
- CheckIn.jsx
- TakeExam.jsx
- ExamManagement.jsx
- QuestionBank.jsx
- Rankings.jsx
- Verification.jsx
- Profile.jsx
- DispatchDashboard.jsx (planned)
- EmployerDashboard.jsx (planned)
- Indentures.jsx (planned)

✅ **All other files:**
- Layout.jsx
- App.jsx
- main.jsx
- index.css
- All configuration files (vite.config.js, tailwind.config.js, etc.)

---

## Step-by-Step Modification Guide

### Step 1: Backup Current Code

```bash
cd ~/projects/Base44-L39
git add .
git commit -m "Backup before backend integration"
git branch backup-base44-version
```

### Step 2: Create/Modify Required Files

```bash
# 1. Create .env file
echo "VITE_API_URL=http://localhost:8000/api/v1" > .env

# 2. Replace base44Client.js
# Copy content from IMPLEMENTATION_PLAN.md Phase 1, Step 19

# 3. Create Login.jsx
# Copy content from IMPLEMENTATION_PLAN.md Phase 1, Step 20

# 4. Update index.jsx
# Add Login import and route as shown above

# 5. Update DocumentUpload.jsx
# Add file type specification as shown above
```

### Step 3: Test Changes

```bash
# Install dependencies (if not already done)
npm install

# Start development server
npm run dev

# Test in browser
# 1. Visit http://localhost:5173
# 2. Try logging in with test credentials
# 3. Test application submission
```

---

## Detailed File Comparison

### Before (Base44 SDK):

```javascript
// src/api/base44Client.js (OLD)
import { createClient } from '@base44/sdk';

export const base44 = createClient({
  appId: "68eb358374b54cfb445cc615",
  requiresAuth: true
});
```

### After (Custom PHP Backend):

```javascript
// src/api/base44Client.js (NEW)
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

class ApiClient {
  constructor() {
    this.baseUrl = API_BASE_URL;
    this.token = localStorage.getItem('access_token');
  }

  async request(endpoint, options = {}) {
    // ... custom fetch implementation
  }

  auth = {
    login: async (email, password) => { /* ... */ },
    register: async (email, password, full_name) => { /* ... */ },
    me: async () => { /* ... */ },
    // ... etc
  };

  entities = {
    Application: { /* CRUD methods */ },
    ExamSession: { /* CRUD methods */ },
    Question: { /* CRUD methods */ },
    // ... etc
  };

  integrations = {
    Core: {
      UploadFile: async ({ file, type }) => { /* ... */ },
      SendEmail: async ({ to, subject, body }) => { /* ... */ }
    }
  };
}

export const base44 = new ApiClient();
```

---

## API Method Mapping

Here's how Base44 SDK calls map to your PHP backend:

| Base44 SDK Call | PHP Backend Endpoint | HTTP Method |
|----------------|---------------------|-------------|
| `base44.auth.login(email, password)` | `/api/v1/auth/login` | POST |
| `base44.auth.me()` | `/api/v1/auth/me` | GET |
| `base44.auth.updateMe(data)` | `/api/v1/auth/me` | PUT |
| `base44.entities.Application.create(data)` | `/api/v1/applications` | POST |
| `base44.entities.Application.list()` | `/api/v1/applications` | GET |
| `base44.entities.Application.find(id)` | `/api/v1/applications/{id}` | GET |
| `base44.entities.Application.update(id, data)` | `/api/v1/applications/{id}` | PUT |
| `base44.entities.Application.filter({created_by})` | `/api/v1/applications/my` | GET |
| `base44.entities.ExamSession.list()` | `/api/v1/exam-sessions` | GET |
| `base44.entities.ExamSession.create(data)` | `/api/v1/exam-sessions` | POST |
| `base44.entities.Question.list()` | `/api/v1/questions` | GET |
| `base44.entities.Question.create(data)` | `/api/v1/questions` | POST |
| `base44.entities.Question.delete(id)` | `/api/v1/questions/{id}` | DELETE |
| `base44.entities.ExamAttempt.create(data)` | `/api/v1/exams/start` | POST |
| `base44.entities.ExamResponse.create(data)` | `/api/v1/exams/attempts/{id}/responses` | POST |
| `base44.entities.Ranking.list()` | `/api/v1/rankings` | GET |
| `base44.integrations.Core.UploadFile({file})` | `/api/v1/files/upload` | POST |
| `base44.integrations.Core.SendEmail({to, subject, body})` | Server-side (automatic) | N/A |

---

## Testing Checklist

After making modifications, test each feature:

### Authentication
- [ ] User can register
- [ ] User can login
- [ ] User can logout
- [ ] Protected routes redirect to login
- [ ] Token refresh works
- [ ] "Remember me" persists session

### Application Submission
- [ ] User can fill out application form
- [ ] All form sections save correctly
- [ ] Document upload works (diploma, photo ID)
- [ ] Application submits successfully
- [ ] Confirmation email received
- [ ] Application status displays correctly

### Admin Features
- [ ] Admin can view all applications
- [ ] Admin can verify documents
- [ ] Admin can create exam sessions
- [ ] Admin can assign exams to applicants
- [ ] Admin can add questions manually
- [ ] Admin can import questions via CSV
- [ ] Admin can view rankings

### Exam Taking
- [ ] Applicant can start exam
- [ ] Questions display correctly
- [ ] Answers save correctly
- [ ] Exam timer works
- [ ] Exam submits successfully
- [ ] Scores calculate correctly
- [ ] Ranking generates automatically

### File Operations
- [ ] Files upload successfully
- [ ] File size limits enforced
- [ ] File type validation works
- [ ] Uploaded files are accessible
- [ ] File URLs are correct

---

## Common Issues & Solutions

### Issue 1: CORS Errors

**Symptom:** Browser console shows "CORS policy" error

**Solution:**
- Check backend CORS middleware is enabled
- Verify `FRONTEND_URL` in backend `.env` matches your frontend URL
- Ensure `Access-Control-Allow-Origin` header is set correctly

### Issue 2: 401 Unauthorized

**Symptom:** All authenticated requests fail with 401

**Solution:**
- Check JWT token is saved in localStorage
- Verify token is included in `Authorization` header
- Check token hasn't expired (15 min for access tokens)
- Try logging in again to get fresh token

### Issue 3: File Upload Fails

**Symptom:** File upload returns 413 or 400 error

**Solution:**
- Check file size doesn't exceed limits
- Verify MIME type is allowed
- Check `upload_max_filesize` in php.ini
- Verify storage directory permissions (755)

### Issue 4: API Returns 404

**Symptom:** API calls return "Not found" error

**Solution:**
- Verify `VITE_API_URL` in frontend `.env` is correct
- Check backend is running (`php -S localhost:8000 -t public`)
- Verify route exists in backend `public/index.php`
- Check for typos in endpoint URLs

### Issue 5: Login Doesn't Work

**Symptom:** Login form submits but doesn't redirect

**Solution:**
- Check network tab for API response
- Verify credentials are correct
- Check token is being saved to localStorage
- Verify redirect URL is correct

---

## Performance Optimization

### Frontend Optimizations

**1. Code Splitting:**
```javascript
// Use React lazy loading for routes
const AdminDashboard = React.lazy(() => import('./pages/AdminDashboard'));
```

**2. Image Optimization:**
```javascript
// Use WebP format for images
// Lazy load images below the fold
```

**3. API Response Caching:**
```javascript
// Cache static data like questions, locations
const cachedQuestions = localStorage.getItem('questions_cache');
if (cachedQuestions && Date.now() - cachedQuestions.timestamp < 3600000) {
  return JSON.parse(cachedQuestions.data);
}
```

### Backend Optimizations

**1. Database Query Optimization:**
- Use indexes on frequently queried columns
- Limit result sets with LIMIT clause
- Use prepared statements (already implemented)

**2. File Serving:**
- Use Nginx to serve static files directly
- Enable gzip compression
- Set appropriate cache headers

**3. API Response Caching:**
- Cache frequently requested data (questions, exam sessions)
- Use Redis for session storage
- Implement ETag headers

---

## Security Considerations

### Frontend Security

**1. XSS Prevention:**
- React automatically escapes JSX content
- Don't use `dangerouslySetInnerHTML` unless necessary
- Sanitize user input before display

**2. Token Security:**
- Store JWT in httpOnly cookies (if possible) instead of localStorage
- Implement token refresh mechanism
- Clear tokens on logout

**3. HTTPS Only:**
- Use HTTPS in production
- Set secure flag on cookies
- Enable HSTS header

### Backend Security

**1. Input Validation:**
- Validate all user input server-side
- Use parameterized queries (already implemented)
- Sanitize file uploads

**2. Authentication:**
- Use bcrypt for password hashing (already implemented)
- Implement rate limiting on login attempts
- Use strong JWT secrets (256-bit)

**3. File Upload Security:**
- Validate file types (already implemented)
- Limit file sizes (already implemented)
- Store files outside web root or restrict access
- Scan uploaded files for malware

---

## Migration Checklist

When migrating from Base44 to your PHP backend:

### Pre-Migration
- [ ] Backup current database (Base44)
- [ ] Export all application data
- [ ] Export all user accounts
- [ ] Export all uploaded files
- [ ] Test backup restore procedure

### Migration
- [ ] Set up PHP backend (follow Phase 1)
- [ ] Import users to MariaDB
- [ ] Import applications to MariaDB
- [ ] Import exam sessions and questions
- [ ] Copy uploaded files to new storage
- [ ] Update file URLs in database

### Post-Migration
- [ ] Test user login
- [ ] Test application submission
- [ ] Test file uploads
- [ ] Test admin features
- [ ] Test exam taking
- [ ] Verify all data migrated correctly
- [ ] Update DNS to point to new backend
- [ ] Monitor for errors

### Rollback Plan
- [ ] Keep Base44 backend running for 1 week
- [ ] Test rollback procedure
- [ ] Document rollback steps
- [ ] Have backup of both systems

---

## Deployment Configuration

### Development Environment

```env
# Frontend .env
VITE_API_URL=http://localhost:8000/api/v1

# Backend .env
APP_ENV=development
APP_DEBUG=true
FRONTEND_URL=http://localhost:5173
```

### Production Environment

```env
# Frontend .env
VITE_API_URL=https://api.local39.org/api/v1

# Backend .env
APP_ENV=production
APP_DEBUG=false
FRONTEND_URL=https://app.local39.org
```

---

## Final Notes

### Advantages of Custom Backend

✅ **Full Control:** Complete control over data and logic
✅ **Cost Effective:** No Base44 subscription fees
✅ **Customization:** Easy to add custom features
✅ **Performance:** Optimized for your specific needs
✅ **Data Ownership:** All data stays in your control
✅ **Scalability:** Scale on your own infrastructure

### Disadvantages

❌ **Maintenance:** You're responsible for updates and security
❌ **Development Time:** More time to build features
❌ **Hosting:** Need to manage servers and database
❌ **Backups:** Responsible for backup strategy

---

## Support Resources

**Documentation:**
- Full Implementation Plan: `docs/IMPLEMENTATION_PLAN.md`
- Database Schema: `docs/DATABASE_SCHEMA.md`
- Backend Architecture: `docs/PHP_BACKEND_ARCHITECTURE.md`

**Testing:**
- API Testing: Use Postman or cURL
- Frontend Testing: Use React DevTools
- Database Testing: Use MySQL Workbench or phpMyAdmin

**Community:**
- PHP Documentation: https://www.php.net/docs.php
- React Documentation: https://react.dev
- MariaDB Documentation: https://mariadb.org/documentation/

---

**Summary:** Only **5 files** need modification to switch from Base44 to your custom PHP backend. The bulk of the frontend code remains unchanged!
