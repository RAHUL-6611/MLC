# Multi-Language Compiler Playground - System Flow Diagram

## Overview
This document provides comprehensive flow diagrams showing how the Multi-Language Compiler Playground works, including user interactions, system architecture, and data flows.

---

## 1. System Architecture Overview

```mermaid
graph TB
    subgraph "Client Layer"
        Browser[Web Browser]
        React[React Frontend<br/>Port 3000]
    end
    
    subgraph "API Layer"
        Express[Express Backend<br/>Port 3001]
        WS[WebSocket Server]
        Auth[Auth Middleware]
        RateLimit[Rate Limiter]
    end
    
    subgraph "Business Logic"
        Executor[Code Executor Service]
        AuthService[Auth Service]
        SnippetService[Snippet Service]
    end
    
    subgraph "Infrastructure"
        Docker[Docker Engine]
        PostgreSQL[(PostgreSQL<br/>Database)]
        Redis[(Redis<br/>Cache)]
    end
    
    Browser --> React
    React -->|HTTP/REST| Express
    React -->|WebSocket| WS
    Express --> Auth
    Express --> RateLimit
    Express --> Executor
    Express --> AuthService
    Express --> SnippetService
    Executor --> Docker
    AuthService --> PostgreSQL
    SnippetService --> PostgreSQL
    WS --> Executor
```

---

## 2. User Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Database
    participant AuthStore

    Note over User,AuthStore: Registration Flow
    User->>Frontend: Fill registration form
    Frontend->>Backend: POST /api/auth/register<br/>{email, username, password}
    Backend->>Backend: Validate input (Zod)
    Backend->>Backend: Hash password (bcrypt)
    Backend->>Database: Check if user exists
    Database-->>Backend: User not found
    Backend->>Database: INSERT new user
    Database-->>Backend: User created
    Backend->>Backend: Generate JWT token
    Backend-->>Frontend: {token, user}
    Frontend->>AuthStore: Store token & user
    Frontend->>Frontend: Navigate to playground

    Note over User,AuthStore: Login Flow
    User->>Frontend: Fill login form
    Frontend->>Backend: POST /api/auth/login<br/>{email, password}
    Backend->>Database: Find user by email
    Database-->>Backend: User data
    Backend->>Backend: Verify password (bcrypt.compare)
    Backend->>Backend: Generate JWT token
    Backend-->>Frontend: {token, user}
    Frontend->>AuthStore: Store token & user
    Frontend->>Frontend: Navigate to playground
```

---

## 3. Code Execution Flow (REST API)

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Executor
    participant Docker
    participant Database

    User->>Frontend: Write code & click Run
    Frontend->>Frontend: Validate code locally
    Frontend->>Backend: POST /api/execute<br/>{language, code, input}
    Backend->>Backend: Rate limit check
    Backend->>Backend: Code security validation<br/>(prohibited patterns)
    
    alt Code validation fails
        Backend-->>Frontend: 400 Error
    else Code validation passes
        Backend->>Executor: executeCode(language, code, input)
        
        Note over Executor,Docker: Container Setup
        Executor->>Docker: Check if image exists
        Executor->>Docker: Pull image if needed
        Executor->>Docker: Create container<br/>(tail -f /dev/null)
        Executor->>Docker: Start container
        
        Note over Executor,Docker: File Writing
        Executor->>Docker: Exec: mkdir -p /app
        Executor->>Docker: Write file via tar-stream<br/>(putArchive)
        
        Note over Executor,Docker: Compilation (if needed)
        alt Compiled language (Java, C, C++)
            Executor->>Docker: Exec: compile command
            Docker-->>Executor: Compilation result
            alt Compilation fails
                Executor-->>Backend: Error result
                Backend-->>Frontend: Error response
            end
        end
        
        Note over Executor,Docker: Execution
        Executor->>Docker: Exec: run command
        Docker->>Docker: Execute code in container
        Docker-->>Executor: stdout/stderr streams
        Executor->>Executor: Parse Docker stream format<br/>(header + payload)
        Executor->>Docker: Stop container
        Executor-->>Backend: {output, error, exitCode}
        
        Backend->>Backend: Calculate execution time
        Backend->>Database: Log execution (async)<br/>(if authenticated)
        Backend-->>Frontend: {output, error, exitCode, executionTime}
        Frontend->>Frontend: Display results
    end
```

---

## 4. Code Execution Flow (Detailed Docker Interaction)

```mermaid
graph TD
    Start[User Submits Code] --> Validate[Validate Code Security]
    Validate -->|Invalid| Reject[Reject Request]
    Validate -->|Valid| CheckImage{Image<br/>Exists?}
    
    CheckImage -->|No| PullImage[Pull Docker Image]
    CheckImage -->|Yes| CreateContainer[Create Container]
    PullImage --> CreateContainer
    
    CreateContainer[Create Container<br/>Cmd: tail -f /dev/null] --> StartContainer[Start Container]
    StartContainer --> CreateDir[Exec: mkdir -p /app]
    
    CreateDir --> WriteFile[Write Code File<br/>via tar-stream]
    WriteFile -->|Python/JS| Execute[Exec: Run Command]
    WriteFile -->|Java/C/C++| Compile[Exec: Compile Command]
    
    Compile -->|Success| Execute
    Compile -->|Failure| ReturnError[Return Compilation Error]
    
    Execute --> CaptureOutput[Capture stdout/stderr<br/>Parse Docker Stream]
    CaptureOutput --> StopContainer[Stop Container]
    StopContainer --> Cleanup[Container Auto-Removed]
    Cleanup --> ReturnResult[Return Result to User]
    
    ReturnError --> StopContainer
```

---

## 5. Docker Stream Parsing Flow

```mermaid
graph LR
    Stream[Docker Exec Stream] --> Receive[Receive Buffer Chunk]
    Receive --> CheckHeader{Header<br/>Length >= 8?}
    
    CheckHeader -->|No| Wait[Wait for More Data]
    Wait --> Receive
    
    CheckHeader -->|Yes| ParseHeader[Parse Header]
    ParseHeader --> ExtractType[Extract Stream Type<br/>Byte 0: 1=stdout, 2=stderr]
    ExtractType --> ExtractSize[Extract Size<br/>Bytes 4-7: uint32 BE]
    
    ExtractSize --> CheckPayload{Payload<br/>Complete?}
    CheckPayload -->|No| Wait
    CheckPayload -->|Yes| ExtractData[Extract Payload<br/>Bytes 8+]
    
    ExtractData --> Route{Stream Type?}
    Route -->|1 stdout| AddOutput[Add to output string]
    Route -->|2 stderr| AddError[Add to error string]
    
    AddOutput --> NextChunk{More<br/>Chunks?}
    AddError --> NextChunk
    NextChunk -->|Yes| Receive
    NextChunk -->|No| End[Stream End Event]
    End --> Return[Return Result]
```

---

## 6. Request Flow Through Backend

```mermaid
graph TD
    Request[HTTP Request] --> CORS[CORS Middleware]
    CORS --> JSON[JSON Parser]
    JSON --> Routes{Route<br/>Matcher}
    
    Routes -->|/api/auth/*| AuthRoute[Auth Router]
    Routes -->|/api/execute| RateLimit[Rate Limiter<br/>30 req/min]
    Routes -->|/api/snippets| SnippetRoute[Snippet Router]
    Routes -->|/health| Health[Health Check]
    
    RateLimit -->|Pass| ExecRoute[Execution Router]
    RateLimit -->|Fail| RateLimitError[429 Too Many Requests]
    
    ExecRoute --> OptionalAuth[Optional Auth Middleware]
    OptionalAuth --> ValidateInput[Validate Input<br/>Zod Schema]
    ValidateInput -->|Invalid| ValidationError[400 Bad Request]
    ValidateInput -->|Valid| SecurityCheck[Code Security Check<br/>Prohibited Patterns]
    
    SecurityCheck -->|Unsafe| SecurityError[400 Unsafe Code]
    SecurityCheck -->|Safe| Executor[Executor Service]
    
    Executor --> DockerExec[Docker Execution]
    DockerExec --> Result[Execution Result]
    Result --> LogExecution[Log to DB<br/>Async if authenticated]
    LogExecution --> Response[200 OK Response]
    
    AuthRoute --> AuthMiddleware[Auth Logic]
    SnippetRoute --> RequireAuth[Require Auth]
    RequireAuth -->|No Token| AuthError[401 Unauthorized]
    RequireAuth -->|Valid Token| SnippetLogic[Snippet Logic]
```

---

## 7. Frontend Component Flow

```mermaid
graph TD
    App[App.tsx<br/>Router] --> CheckAuth{User<br/>Authenticated?}
    
    CheckAuth -->|No| Login[Login Component]
    CheckAuth -->|No| Register[Register Component]
    CheckAuth -->|Yes| Playground[CompilerPlayground]
    
    Login --> LoginForm[Login Form]
    LoginForm --> APICall[POST /api/auth/login]
    APICall --> AuthStore[Update AuthStore<br/>Zustand]
    AuthStore --> Navigate[Navigate to /]
    
    Register --> RegisterForm[Register Form]
    RegisterForm --> APICall2[POST /api/auth/register]
    APICall2 --> AuthStore
    
    Playground --> Editor[Monaco Editor]
    Playground --> LanguageSelect[Language Selector]
    Playground --> InputField[Input Field]
    Playground --> RunButton[Run Button]
    Playground --> OutputPanel[Output Panel]
    
    RunButton --> ExecuteAPI[POST /api/execute]
    ExecuteAPI --> Loading[Show Loading]
    ExecuteAPI --> Result[Receive Result]
    Result --> OutputPanel
    OutputPanel --> DisplayOutput[Display Output/Error]
```

---

## 8. Database Schema & Relationships

```mermaid
erDiagram
    USERS ||--o{ CODE_SNIPPETS : creates
    USERS ||--o{ EXECUTION_LOGS : executes
    
    USERS {
        int id PK
        string email UK
        string username UK
        string password_hash
        timestamp created_at
        timestamp updated_at
    }
    
    CODE_SNIPPETS {
        int id PK
        int user_id FK
        string title
        string language
        text code
        boolean is_public
        string share_token UK
        timestamp created_at
        timestamp updated_at
    }
    
    EXECUTION_LOGS {
        int id PK
        int user_id FK
        string language
        string code_hash
        int execution_time_ms
        string status
        text error_message
        timestamp created_at
    }
```

---

## 9. Security Flow

```mermaid
graph TD
    Code[User Code Input] --> InputValidation[Input Validation<br/>Zod Schema]
    InputValidation --> SecurityCheck[Security Pattern Check]
    
    SecurityCheck --> Check1{Contains<br/>os.system?}
    Check1 -->|Yes| Reject1[Reject: System Calls]
    
    SecurityCheck --> Check2{Contains<br/>file operations?}
    Check2 -->|Yes| Reject2[Reject: File I/O]
    
    SecurityCheck --> Check3{Contains<br/>network calls?}
    Check3 -->|Yes| Reject3[Reject: Network Access]
    
    SecurityCheck --> Check4{Contains<br/>dangerous imports?}
    Check4 -->|Yes| Reject4[Reject: Dangerous Imports]
    
    Check1 -->|No| Check2
    Check2 -->|No| Check3
    Check3 -->|No| Check4
    Check4 -->|No| DockerSecurity[Docker Security]
    
    DockerSecurity --> ResourceLimits[Resource Limits<br/>Memory: 128MB<br/>CPU: 50%<br/>Time: 5s]
    ResourceLimits --> NetworkIsolation[Network: None]
    NetworkIsolation --> ContainerIsolation[Isolated Container]
    ContainerIsolation --> Execute[Execute Code]
```

---

## 10. Complete End-to-End Flow

```mermaid
sequenceDiagram
    autonumber
    participant U as User
    participant F as Frontend
    participant B as Backend API
    participant E as Executor
    participant D as Docker
    participant DB as Database

    Note over U,DB: Initial Setup
    U->>F: Open http://localhost:3000
    F->>F: Check AuthStore for token
    F->>F: Redirect to /login (no token)
    
    Note over U,DB: Authentication
    U->>F: Enter credentials
    F->>B: POST /api/auth/login
    B->>DB: Query user
    DB-->>B: User data
    B->>B: Verify password
    B->>B: Generate JWT
    B-->>F: {token, user}
    F->>F: Store in AuthStore
    F->>F: Navigate to /
    
    Note over U,DB: Code Execution
    U->>F: Write code in editor
    U->>F: Click Run button
    F->>B: POST /api/execute<br/>{language, code, input}
    B->>B: Rate limit check
    B->>B: Security validation
    B->>E: executeCode()
    
    E->>D: Ensure image exists
    E->>D: Create container
    E->>D: Start container
    E->>D: Exec: mkdir /app
    E->>D: Write file (tar-stream)
    E->>D: Exec: compile (if needed)
    E->>D: Exec: run code
    D-->>E: Stream output
    E->>E: Parse Docker stream
    E->>D: Stop container
    E-->>B: {output, error, exitCode}
    
    B->>DB: Log execution (async)
    B-->>F: {output, error, exitCode, executionTime}
    F->>F: Display results
    F-->>U: Show output in UI
```

---

## Key Components Summary

### Frontend (React + TypeScript)
- **Port**: 3000
- **Framework**: React 18, Vite
- **State Management**: Zustand
- **Editor**: Monaco Editor
- **Routing**: React Router

### Backend (Node.js + Express)
- **Port**: 3001
- **Framework**: Express.js
- **Authentication**: JWT
- **Validation**: Zod
- **Rate Limiting**: express-rate-limit

### Execution Engine
- **Technology**: Docker
- **Isolation**: Per-execution container
- **Resource Limits**: Memory (128MB), CPU (50%), Time (5s)
- **Network**: Disabled

### Database
- **Type**: PostgreSQL
- **Tables**: users, code_snippets, execution_logs
- **Connection**: Connection pooling

### Security Layers
1. Input validation (Zod)
2. Code pattern checking (regex)
3. Docker container isolation
4. Resource limits
5. Network isolation
6. Rate limiting
7. JWT authentication

---

## Notes

- All code execution happens in isolated Docker containers
- Containers are automatically removed after execution
- Execution logs are stored asynchronously (non-blocking)
- WebSocket support available for real-time streaming (optional)
- Rate limiting: 30 requests per minute per IP
- Maximum code size: 100KB

