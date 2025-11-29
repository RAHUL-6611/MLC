# Architecture Overview

## System Components

### Frontend (React + TypeScript)

- **Location**: `frontend/`
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Key Libraries**:
  - Monaco Editor for code editing
  - React Router for navigation
  - Zustand for state management
  - Axios for API calls

**Components**:
- `CompilerPlayground`: Main editor interface with split-pane layout
- `Login/Register`: Authentication forms
- API client with JWT token management

### Backend (Node.js + Express)

- **Location**: `backend/`
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Key Features**:
  - RESTful API endpoints
  - WebSocket server for real-time output
  - JWT authentication
  - Rate limiting
  - Input validation with Zod

**API Routes**:
- `/api/auth/*`: Authentication (login, register)
- `/api/execute`: Code execution
- `/api/snippets/*`: Code snippet management

### Execution Engine

- **Technology**: Docker containers
- **Isolation**: Each code execution runs in an isolated container
- **Resource Limits**:
  - Memory: Configurable (default 128MB)
  - CPU: 50% quota
  - Execution time: Configurable (default 5 seconds)
  - Network: Disabled (no network access)

**Supported Languages**:
- Python 3.11
- JavaScript (Node.js 20)
- Java 17
- C++ (GCC)
- C (GCC)

### Database

- **Type**: PostgreSQL
- **Schema**:
  - `users`: User accounts
  - `code_snippets`: Saved code snippets
  - `execution_logs`: Execution history

### Security Measures

1. **Code Validation**: Regex-based pattern matching to block dangerous operations
2. **Container Isolation**: Each execution in separate Docker container
3. **Resource Limits**: Memory, CPU, and time constraints
4. **Network Isolation**: Containers have no network access
5. **Input Sanitization**: All user inputs validated with Zod schemas
6. **Rate Limiting**: API rate limiting to prevent abuse
7. **JWT Authentication**: Secure token-based authentication

## Data Flow

### Code Execution Flow

1. User writes code in Monaco Editor
2. Frontend sends code to `/api/execute` endpoint
3. Backend validates code for security
4. Backend creates Docker container with language-specific image
5. Code is written to container filesystem
6. Code is compiled (if needed) and executed
7. Output/errors are captured and returned
8. Container is stopped and removed
9. Results sent back to frontend

### Authentication Flow

1. User registers/logs in via `/api/auth/*`
2. Backend validates credentials
3. JWT token generated and returned
4. Frontend stores token in Zustand store (persisted)
5. Token included in subsequent API requests
6. Backend validates token on protected routes

## Scalability Considerations

- **Horizontal Scaling**: Backend can be scaled with load balancer
- **Queue System**: Bull queue ready for async execution (not yet implemented)
- **Database Connection Pooling**: PostgreSQL connection pooling configured
- **Caching**: Redis available for caching (not yet implemented)

## Future Enhancements

- WebSocket-based real-time output streaming (partially implemented)
- Code snippet sharing with public URLs
- Execution history and analytics
- Support for more languages
- File upload support
- Collaborative editing
- Code templates and examples


