# Multi-Language Compiler Playground 🚀

An online code playground that allows you to write, compile, and execute code in multiple programming languages in a secure, isolated environment. Perfect for learning, testing code snippets, and experimenting with different languages.

![Features](https://img.shields.io/badge/features-multi--language-blue)
![Security](https://img.shields.io/badge/security-sandboxed-green)
![License](https://img.shields.io/badge/license-MIT-yellow)

## ✨ Features

- **🌐 Multi-Language Support**: Write and execute code in Python, JavaScript, Java, C++, and C
- **⚡ Real-time Execution**: Get instant feedback on your code execution
- **🔒 Secure Sandboxing**: Code runs in isolated Docker containers with resource limits
- **💻 Modern Editor**: Monaco Editor with syntax highlighting, auto-completion, and more
- **👤 User Accounts**: Register, login, and save your code snippets
- **📊 Execution History**: Track your code execution logs
- **🎨 Beautiful UI**: Dark-themed, responsive interface
- **🔐 Security First**: Input validation, resource limits, and network isolation

## 📋 Table of Contents

- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running the Application](#running-the-application)
- [How to Use](#how-to-use)
- [API Documentation](#api-documentation)
- [Troubleshooting](#troubleshooting)
- [Development](#development)
- [Architecture](#architecture)

## 🔧 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **Docker** and **Docker Compose** - [Download](https://www.docker.com/get-started)
- **Git** - [Download](https://git-scm.com/)

### Verify Installation

```bash
node --version  # Should be v18 or higher
docker --version
docker-compose --version
```

## 📦 Installation

### Step 1: Clone the Repository

```bash
git clone <repository-url>
cd MLC
```

### Step 2: Install Dependencies

Install all dependencies for the root, frontend, and backend:

```bash
npm run install:all
```

This command will:
- Install root dependencies
- Install frontend dependencies
- Install backend dependencies

### Step 3: Set Up Environment Variables

#### Backend Configuration

Create a `.env` file in the `backend` directory:

```bash
cd backend
cp .env.example .env  # If .env.example exists, or create manually
```

Edit `backend/.env` with the following content:

```env
PORT=3001
NODE_ENV=development
DATABASE_URL=postgresql://mlc_user:mlc_password@localhost:5432/mlc_playground
JWT_SECRET=your-super-secret-jwt-key-change-in-production-min-32-chars
JWT_EXPIRES_IN=7d
DOCKER_SOCKET_PATH=/var/run/docker.sock
MAX_EXECUTION_TIME_MS=5000
MAX_MEMORY_MB=128
MAX_CPU_PERCENT=50
REDIS_URL=redis://localhost:6379
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=30
```

**Important**: Change `JWT_SECRET` to a strong, random string (at least 32 characters) for production use.

#### Frontend Configuration

Create a `.env` file in the `frontend` directory:

```bash
cd frontend
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:3001
VITE_WS_URL=ws://localhost:3001
```

### Step 4: Start Database Services

Start PostgreSQL and Redis using Docker Compose:

```bash
# From the root directory
docker-compose up -d
```

Verify services are running:

```bash
docker-compose ps
```

You should see `mlc_postgres` and `mlc_redis` containers running.

### Step 5: Run Database Migrations

Initialize the database schema:

```bash
cd backend
npm run migrate
```

You should see: `✅ Database migrations completed`

## 🚀 Running the Application

### Development Mode

From the root directory, start both frontend and backend servers:

```bash
npm run dev
```

This will start:
- **Backend server** on `http://localhost:3001`
- **Frontend server** on `http://localhost:3000`

### Individual Services

You can also run services individually:

```bash
# Backend only
npm run dev:backend

# Frontend only
npm run dev:frontend
```

### Access the Application

Open your browser and navigate to:
- **Frontend**: http://localhost:3000
- **Backend API Health Check**: http://localhost:3001/health

## 📖 How to Use

### 1. Register an Account

1. Open http://localhost:3000 in your browser
2. Click on "Register" or navigate to `/register`
3. Fill in:
   - **Email**: Your email address
   - **Username**: Choose a username (min 3 characters)
   - **Password**: Strong password (min 8 characters)
4. Click "Register"

### 2. Login

1. If you already have an account, go to `/login`
2. Enter your email and password
3. Click "Login"

### 3. Write and Execute Code

Once logged in, you'll see the main playground interface:

#### Editor Panel (Left Side)
- **Language Selector**: Choose from Python, JavaScript, Java, C++, or C
- **Code Editor**: Write your code with full Monaco Editor features:
  - Syntax highlighting
  - Auto-completion
  - Code folding
  - Multiple cursors
  - Find and replace

#### Output Panel (Right Side)
- **Input Field**: Provide stdin input for your program (if needed)
- **Output Display**: See your program's output and errors
- **Execution Time**: View how long your code took to execute

#### Running Code

1. Write your code in the editor
2. (Optional) Add input in the "Input (stdin)" field
3. Click the **"▶ Run"** button
4. Wait for execution (usually takes 1-5 seconds)
5. View results in the output panel

### 4. Example Code Snippets

#### Python
```python
print("Hello, World!")
for i in range(5):
    print(f"Number: {i}")
```

#### JavaScript
```javascript
console.log("Hello, World!");
const numbers = [1, 2, 3, 4, 5];
numbers.forEach(n => console.log(n * 2));
```

#### Java
```java
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
        for (int i = 0; i < 5; i++) {
            System.out.println("Number: " + i);
        }
    }
}
```

#### C++
```cpp
#include <iostream>
using namespace std;

int main() {
    cout << "Hello, World!" << endl;
    for (int i = 0; i < 5; i++) {
        cout << "Number: " << i << endl;
    }
    return 0;
}
```

#### C
```c
#include <stdio.h>

int main() {
    printf("Hello, World!\n");
    for (int i = 0; i < 5; i++) {
        printf("Number: %d\n", i);
    }
    return 0;
}
```

### 5. Handling Input

If your program requires user input, use the "Input (stdin)" field:

**Example Python code:**
```python
name = input("Enter your name: ")
age = int(input("Enter your age: "))
print(f"Hello {name}, you are {age} years old!")
```

**Input field:**
```
John
25
```

### 6. Understanding Output

- **Output**: Your program's stdout (standard output)
- **Error**: Compilation errors, runtime errors, or stderr output
- **Execution Time**: Time taken to execute your code in milliseconds

## 🔌 API Documentation

### Authentication Endpoints

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "username": "username",
  "password": "securepassword"
}
```

**Response:**
```json
{
  "token": "jwt-token-here",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "username": "username"
  }
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepassword"
}
```

**Response:** Same as register

### Code Execution

#### Execute Code
```http
POST /api/execute
Content-Type: application/json
Authorization: Bearer <jwt-token>

{
  "language": "python",
  "code": "print('Hello, World!')",
  "input": ""
}
```

**Response:**
```json
{
  "output": "Hello, World!\n",
  "error": "",
  "exitCode": 0,
  "executionTime": 234
}
```

**Supported Languages:**
- `python`
- `javascript`
- `java`
- `cpp`
- `c`

### Code Snippets (Requires Authentication)

#### Get All Snippets
```http
GET /api/snippets
Authorization: Bearer <jwt-token>
```

#### Create Snippet
```http
POST /api/snippets
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "title": "My Snippet",
  "language": "python",
  "code": "print('Hello')",
  "is_public": false
}
```

#### Update Snippet
```http
PUT /api/snippets/:id
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "title": "Updated Title",
  "code": "print('Updated')",
  "is_public": true
}
```

#### Delete Snippet
```http
DELETE /api/snippets/:id
Authorization: Bearer <jwt-token>
```

#### Get Public Snippet
```http
GET /api/snippets/shared/:token
```

## 🐛 Troubleshooting

### Docker Issues

**Problem**: Docker permission denied
```bash
# Solution: Add user to docker group
sudo usermod -aG docker $USER
# Log out and log back in
```

**Problem**: Docker daemon not running
```bash
# Start Docker service
sudo systemctl start docker
# Or on macOS/Windows, start Docker Desktop
```

### Database Connection Issues

**Problem**: Cannot connect to PostgreSQL
```bash
# Check if container is running
docker-compose ps

# Check logs
docker-compose logs db

# Restart database
docker-compose restart db
```

**Problem**: Migration fails
```bash
# Ensure database is running
docker-compose up -d db

# Wait a few seconds for database to be ready
sleep 5

# Run migration again
cd backend && npm run migrate
```

### Port Already in Use

**Problem**: Port 3000 or 3001 already in use

**Solution**: Change ports in configuration:
- Frontend: Edit `frontend/vite.config.ts` (change `port: 3000`)
- Backend: Change `PORT` in `backend/.env`

### Code Execution Fails

**Problem**: "Execution failed" error

**Possible causes:**
1. Docker not running
2. Docker socket permission issues
3. Code contains prohibited operations (file I/O, system commands)
4. Resource limits exceeded

**Solutions:**
- Check Docker is running: `docker ps`
- Verify Docker socket permissions
- Review code for prohibited operations
- Check execution logs in backend console

### Frontend Not Connecting to Backend

**Problem**: API calls fail with CORS or connection errors

**Solutions:**
1. Verify backend is running on port 3001
2. Check `VITE_API_URL` in `frontend/.env`
3. Ensure CORS is enabled in backend (should be by default)
4. Check browser console for specific errors

### Monaco Editor Not Loading

**Problem**: Editor shows blank or error

**Solutions:**
1. Clear browser cache
2. Check browser console for errors
3. Verify all frontend dependencies installed: `cd frontend && npm install`

## 🛠️ Development

### Project Structure

```
MLC/
├── frontend/              # React frontend application
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── api/          # API client
│   │   ├── store/        # State management (Zustand)
│   │   └── App.tsx       # Main app component
│   └── package.json
├── backend/               # Node.js backend
│   ├── src/
│   │   ├── routes/       # API routes
│   │   ├── services/     # Business logic (executor)
│   │   ├── middleware/   # Auth, error handling
│   │   ├── db/           # Database connection
│   │   └── websocket/    # WebSocket server
│   └── package.json
├── docker-compose.yml     # Database services
└── README.md
```

### Building for Production

#### Frontend
```bash
cd frontend
npm run build
# Output in frontend/dist/
```

#### Backend
```bash
cd backend
npm run build
# Output in backend/dist/
```

### Running Tests

```bash
# Backend tests (when implemented)
cd backend
npm test

# Frontend tests (when implemented)
cd frontend
npm test
```

### Code Style

- TypeScript strict mode enabled
- ESLint configured for both frontend and backend
- Follow existing code style and patterns

## 🏗️ Architecture

### System Overview

1. **Frontend**: React SPA with Monaco Editor
2. **Backend API**: Express REST API + WebSocket server
3. **Execution Engine**: Docker-based sandbox
4. **Database**: PostgreSQL for persistence
5. **Cache**: Redis (optional, for future use)

### Security Features

- ✅ Code validation (blocks dangerous operations)
- ✅ Docker container isolation
- ✅ Resource limits (memory, CPU, time)
- ✅ Network isolation (no network access)
- ✅ Input validation with Zod
- ✅ Rate limiting
- ✅ JWT authentication
- ✅ Password hashing with bcrypt

### Supported Languages

| Language | Version | Image |
|----------|---------|-------|
| Python | 3.11 | `python:3.11-alpine` |
| JavaScript | Node.js 20 | `node:20-alpine` |
| Java | 17 | `openjdk:17-alpine` |
| C++ | GCC | `gcc:latest` |
| C | GCC | `gcc:latest` |

## 📝 License

MIT License - see LICENSE file for details

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📞 Support

For issues, questions, or contributions:
- Open an issue on GitHub
- Check the documentation in `SETUP.md` and `ARCHITECTURE.md`

## 🎯 Roadmap

- [ ] More language support (Go, Rust, Ruby, etc.)
- [ ] Enhanced WebSocket streaming
- [ ] Code snippet sharing with public URLs
- [ ] Execution history dashboard
- [ ] Code templates and examples
- [ ] File upload support
- [ ] Collaborative editing
- [ ] Performance analytics

---

**Happy Coding! 🎉**
