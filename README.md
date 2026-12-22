# LifeOS — Personal Life Management System

Track habits, expenses, tasks, goals, and personal progress in one place.

## Tech Stack

| Layer    | Technology                                                  |
| -------- | ----------------------------------------------------------- |
| Frontend | React 19 · TypeScript · Vite · Vanilla CSS · Recharts      |
| Backend  | Java 21+ · Spring Boot · Spring Security · Spring Data JPA  |
| Database | PostgreSQL 18 · Flyway migrations                           |

## Project Structure

```
lifeos/
├── frontend/      React + Vite application
├── backend/       Spring Boot REST API
└── docs/          Documentation
```

## Getting Started

### Prerequisites

- Java 21+
- Node.js 18+
- PostgreSQL 15+

### Database Setup

```sql
CREATE USER lifeos_user WITH PASSWORD 'your_password';
CREATE DATABASE lifeos OWNER lifeos_user;
```

### Backend

```bash
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173` and proxies API requests to the backend at `http://localhost:8080`.

### Desktop Application (Tauri v2)

LifeOS can run as a native, ultra-lightweight desktop application powered by **Tauri v2** with an integrated background Spring Boot manager:

1. **One-click launch (Windows):**
   Double-click [run-desktop.bat](file:///c:/Users/hp/Desktop/LifeOS/run-desktop.bat) or run:
   ```cmd
   .\run-desktop.bat
   ```

2. **Or run via npm:**
   ```bash
   cd frontend
   npm run desktop:dev
   ```

3. **Build Desktop Installer (.exe / .msi):**
   ```bash
   cd frontend
   npm run desktop:build
   ```

**All-in-One Process Management:**
- The desktop app detects whether the Spring Boot backend is already running on port 8080.
- If not running, it automatically spawns `lifeos-backend-0.1.0.jar` in the background with hidden console window.
- When you close the LifeOS desktop application, it cleanly terminates the managed Spring Boot process.
- An interactive status widget in the sidebar displays real-time connection status.

## Design

Strict monochrome visual system — black sidebar, white content, grey accents. No gradients, no neon, no clutter.

## License

Private — personal use only.
