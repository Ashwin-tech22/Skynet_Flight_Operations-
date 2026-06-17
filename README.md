# Skynet Flight Operations SaaS Platform

Skynet is an intelligent, high-fidelity operations and training progress SaaS developed for **AIRMAN Aeronautics Pvt. Ltd.** It provides flight schools and aviation academies with unified flight dispatching, role-based safety gates, cadet grading, fleet readiness diagnostics, and full audit transparency.

---

## 1. Project Overview
The platform addresses two critical operational challenges:
*   **Flight Dispatching & Telemetry**: Enforcing safety compliance before release, tracking live aircraft status, and coordinating post-flight recovery.
*   **Cadet Training Logs**: Automating grading sheets for touch-and-go runs, providing instructor grading panels, and enforcing Chief Flying Instructor (CFI) lesson sign-offs.

---

## 2. Tech Stack Used
*   **Backend**: Python 3.11+, FastAPI (REST API), SQLModel (ORM integrating SQLAlchemy & Pydantic), SQLite (Relational Database), Pytest.
*   **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4 (native `@tailwindcss/vite` plugin), Axios, TanStack Query (React Query) for server-state caching.

---

## 3. Setup Instructions

### Prerequisites
*   Python 3.10 or higher
*   Node.js 18 or higher (with npm)

### Step 1: Clone the Repository
```bash
git clone https://github.com/Ashwin-tech22/Skynet_Flight_Operations-.git
cd Skynet_Flight_Operations-
```

---

## 4. Environment Variable Instructions

### Backend Environment Variables (`backend/.env` optional, default values provided)
If custom variables are needed, create a `.env` file in the `backend/` directory:
*   `DATABASE_URL`: Connection string (defaults to `sqlite:///./test.db`)
*   `SECRET_KEY`: Secret used to sign JWT tokens (defaults to a built-in developmental key)
*   `ALGORITHM`: Token signing algorithm (defaults to `HS256`)
*   `ACCESS_TOKEN_EXPIRE_MINUTES`: Expiry duration (defaults to `60`)

### Frontend Environment Variables (`frontend/.env` optional, default values provided)
If custom variables are needed, create a `.env` file in the `frontend/` directory:
*   `VITE_API_URL`: Backend API base URL (defaults to `http://localhost:8000/api/v1`)

---

## 5. How to Run Backend
1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Initialize and activate a Python virtual environment:
   ```bash
   python -m venv .venv
   # On Windows (PowerShell):
   .venv\Scripts\Activate.ps1
   # On macOS/Linux:
   source .venv/bin/activate
   ```
3. Install the required dependencies:
   ```bash
   python -m pip install --upgrade pip
   python -m pip install -r requirements.txt
   ```
4. Start the FastAPI development server:
   ```bash
   uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
   ```
   *The server is now live at `http://127.0.0.1:8000`. You can inspect the Swagger REST documentation at `http://127.0.0.1:8000/docs`.*

---

## 6. How to Run Frontend
1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Run the Vite React development server:
   ```bash
   npx vite --host 127.0.0.1 --port 5173
   ```
   *Open your web browser and navigate to `http://127.0.0.1:5173` to interact with the frontend app.*

---

## 7. How to Run Migrations / Seed Data
*   **Database Initializing**: The database tables and schemas are created dynamically on application startup via SQLModel's `metadata.create_all()` hook.
*   **Automatic Seeding**: The backend checks if the database is seeded. If empty, it automatically runs seeds creating bases (MFC, BAA), pre-seeded users for all 5 roles, 3 aircraft, 5 sorties in various states, and historical audit logs.
*   No manual commands are needed. Just start the backend server once!

---

## 8. How to Run Tests
To run the automated integration tests checking RBAC, state machine integrity, and aircraft grounding:
1. Open a terminal in the `backend` directory.
2. Activate your virtual environment.
3. Run pytest:
   ```bash
   $env:PYTHONPATH="."
   python -m pytest -v
   ```

---

## 9. API Summary

The backend exposes the following REST API endpoints:

| Method | Endpoint | Description | Guarded Roles |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/v1/auth/login` | Returns JWT access token for mock user credentials | None |
| **GET** | `/api/v1/users/me` | Fetch active user information | Authenticated Users |
| **GET** | `/api/v1/sorties` | List sorties (cadets see own; instructors see assigned) | Authenticated Users |
| **POST** | `/api/v1/sorties` | Create a new scheduled flight sortie | `DISPATCHER`, `ADMIN` |
| **PATCH** | `/api/v1/sorties/{id}/release` | Transition sortie status to `RELEASED` | `DISPATCHER`, `ADMIN` |
| **PATCH** | `/api/v1/sorties/{id}/airborne`| Transition sortie to `AIRBORNE` and aircraft to `AIRBORNE` | `DISPATCHER`, `ADMIN` |
| **PATCH** | `/api/v1/sorties/{id}/landed` | Transition sortie to `LANDED` and aircraft to `LANDED` | `DISPATCHER`, `ADMIN` |
| **PATCH** | `/api/v1/sorties/{id}/close` | Move landed sortie to `CLOSED` | `DISPATCHER`, `ADMIN` |
| **POST** | `/api/v1/training-progress` | Submit Cadet grading evaluation | `INSTRUCTOR`, `ADMIN` |
| **PATCH** | `/api/v1/training-progress/{id}/approve` | Sign-off cadet training progress | `CFI`, `ADMIN` |
| **PATCH** | `/api/v1/aircraft/{id}/ground`| Move aircraft to `GROUNDED` state | `MAINTENANCE_OFFICER`, `ADMIN` |
| **POST** | `/api/v1/defects` | Log a maintenance defect | `MAINTENANCE_OFFICER`, `INSTRUCTOR`, `ADMIN` |
| **GET** | `/api/v1/audit-logs` | List history ledger (filterable by entity_id) | Authenticated Users |

---

## 10. User Roles and Permissions

The system implements a strict Role-Based Access Control (RBAC) matrix:

*   **`ADMIN`**: Bypass access: can view, edit, and perform any action on the platform.
*   **`DISPATCHER`**: Can schedule flights, release sorties, cancel flights, mark them airborne/landed, and close them.
*   **`INSTRUCTOR`**: Can view assigned flights, submit cadet training evaluations, and report defects.
*   **`CFI` (Chief Flying Instructor)**: Reviews cadet training sheets and either approves (endorses) or rejects them.
*   **`CADET`**: Can only view their own sorties and approved grades (read-only access).
*   **`MAINTENANCE_OFFICER`**: Can view fleet, toggle aircraft grounding, report defects, and mark defects as resolved.

---

## 11. Business Rules Implemented
1.  **Safety Grounding Restraints**: If an aircraft is flagged as `GROUNDED`, it cannot be scheduled for a new sortie, nor can an existing sortie using it be released.
2.  **Sortie Lifecycle Integrity**: Flight state transitions are strictly sequential: `Scheduled` ➔ `Released` ➔ `Airborne` ➔ `Landed`.
3.  **Grade Validation before Close**: A sortie cannot be set to `CLOSED` until the instructor has submitted the training sheet and the CFI has endorsed it.
4.  **Airworthiness Locks**: If a landed flight logs a critical defect, the plane is immediately grounded. A dispatcher cannot close the flight until a Maintenance Officer logs a recovery decision.

---

## 12. Known Limitations
*   **Local State Mock-Auth**: User profiles are mock-seeded and persist via JWT token signing without full password authentication (simplifies assessment evaluation).
*   **SQLite Constraints**: The SQLite relational database is stored locally (`test.db`) and utilizes basic file locks. It is not optimized for high-concurrency production setups.
*   **Audit Records**: Audit logs are read-only and cannot be manually modified or deleted, preserving security.

---

## 13. What we would Improve with More Time
1.  **Real-Time Telemetry Updates**: Integrate WebSockets or Server-Sent Events (SSE) to stream live aircraft coordinates and status updates directly onto the map/dashboard.
2.  **PostgreSQL Migration**: Adapt the backend configuration and environment variables to connect to an external PostgreSQL database for scalability.
3.  **Dockerization**: Write a multi-stage `Dockerfile` and a `docker-compose.yml` to spin up the entire full-stack application and DB with a single command.
4.  **Unit Test Expansion**: Increase code coverage on the frontend React components using Jest or Vitest.

---

## 14. AI Usage Disclosure
This platform was built in collaboration with **Antigravity**, an advanced AI coding assistant developed by Google DeepMind. Antigravity assisted in generating structural REST schemas, styling dashboard elements, writing clean SQLModel relations, and constructing the automated test suites.
