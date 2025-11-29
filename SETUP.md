# Setup Guide

## Prerequisites

1. **Node.js** (v18 or higher)
2. **Docker** and **Docker Compose**
3. **PostgreSQL** (or use Docker Compose)

## Installation Steps

### 1. Install Dependencies

```bash
# Install root dependencies
npm install

# Install frontend and backend dependencies
npm run install:all
```

### 2. Set Up Environment Variables

Create `.env` file in the `backend` directory:

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` with your configuration:

```env
PORT=3001
NODE_ENV=development
DATABASE_URL=postgresql://mlc_user:mlc_password@localhost:5432/mlc_playground
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d
DOCKER_SOCKET_PATH=/var/run/docker.sock
MAX_EXECUTION_TIME_MS=5000
MAX_MEMORY_MB=128
MAX_CPU_PERCENT=50
REDIS_URL=redis://localhost:6379
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=30
```

Create `.env` file in the `frontend` directory:

```env
VITE_API_URL=http://localhost:3001
VITE_WS_URL=ws://localhost:3001
```

### 3. Start Database Services

```bash
# Start PostgreSQL and Redis using Docker Compose
docker-compose up -d

# Verify services are running
docker-compose ps
```

### 4. Run Database Migrations

```bash
cd backend
npm run migrate
```

### 5. Start Development Servers

From the root directory:

```bash
npm run dev
```

This will start:
- Backend server on `http://localhost:3001`
- Frontend server on `http://localhost:3000`

### 6. Access the Application

Open your browser and navigate to:
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001/health

## Docker Setup for Code Execution

The application uses Docker to execute code in isolated containers. Make sure:

1. Docker daemon is running
2. Your user has permission to access Docker socket (usually requires adding user to `docker` group)
3. Docker images for supported languages will be automatically pulled on first use:
   - `python:3.11-alpine`
   - `node:20-alpine`
   - `openjdk:17-alpine`
   - `gcc:latest`

## Troubleshooting

### Docker Permission Issues

If you get permission errors with Docker:

```bash
sudo usermod -aG docker $USER
# Log out and log back in
```

### Database Connection Issues

Verify PostgreSQL is running:

```bash
docker-compose ps db
```

Check connection string in `backend/.env` matches Docker Compose configuration.

### Port Already in Use

If ports 3000 or 3001 are already in use, you can change them:
- Frontend: Edit `frontend/vite.config.ts`
- Backend: Change `PORT` in `backend/.env`

## Production Deployment

For production deployment:

1. Build frontend: `cd frontend && npm run build`
2. Build backend: `cd backend && npm run build`
3. Set `NODE_ENV=production` in backend `.env`
4. Use a process manager like PM2 for the backend
5. Serve frontend build with a web server (nginx, Apache, etc.)
6. Use a production PostgreSQL database
7. Set up proper SSL/TLS certificates
8. Configure firewall rules
9. Set up monitoring and logging


