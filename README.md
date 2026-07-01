# Rakshak AI - AI-Driven Crime Analytics & Visualization Platform

Rakshak AI is a production-ready, high-fidelity crime intelligence and security analytics platform. Modeled after defense intelligence command systems (similar to IBM Watson, Palantir Gotham, and Microsoft Power BI), it equips law enforcement administrators, investigators, analysts, and supervisors with advanced visual tools to examine incident trends, query geo-spatial hotspots, study syndicates via link-analysis graphs, and view ML forecasting metrics.

---

## 🛡️ Architecture & Technology Stack

The platform is designed with clean architecture principles, separating the FastAPI backend service from the React 19 frontend service.

### Frontend
- **React 19** & **Vite**: Ultra-fast hot-reloading rendering engine.
- **Tailwind CSS v4**: Utility-first CSS styling using Vite's native compilation plugin (`@tailwindcss/vite`).
- **TypeScript**: Strict type boundaries for robust compilation.
- **React Router Dom & React Query**: Advanced layout routing, protected clearance guards, and cached state querying.
- **Recharts**: High-fidelity line, area, and bar visualizations.
- **Leaflet Maps**: GIS coordinate rendering showing incident densities on CartoDB Dark Matter.
- **Cytoscape.js**: Link analysis representing nodes and command/financial edges of syndicates.
- **Framer Motion & Lucide Icons**: Responsive layout transitions and icons.

### Backend
- **FastAPI**: Asynchronous Python microservice framework with auto OpenAPI documentation (`/docs`).
- **SQLAlchemy & SQLite/PostgreSQL**: ORM layer supporting automated user seeding and transactions.
- **JWT & Passlib (Bcrypt)**: Password cryptography and bearer tokens.
- **Role-Based Access Control (RBAC)**: Custom API route checkers validation.

---

## 👥 Seeding & Role Access Clearance

Upon startup, the backend automatically seeds the database with the following simulation users. 

> [!TIP]
> Use the **Simulation Credential Injector** buttons at the bottom of the Login Page to instantly populate and authenticate these clearance profiles:

| Profile | Username | Security Passphrase | Clearance Level | Restricted Modules |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Root Access | None (Full Access) |
| **Supervisor** | `supervisor` | `supervisor123` | High Clearance | None |
| **Analyst** | `analyst` | `analyst123` | Analytical Clearance | Settings (Deny), Reports Approval (Deny) |
| **Investigator** | `investigator` | `investigator123` | Tactical Clearance | Predictions (Deny), Settings (Deny), Reports Approval (Deny) |

---

## 🚀 Getting Started

### Method A: Docker Compose (Recommended)
Launch the database, backend API, and frontend server in unified Docker containers:

```bash
# From the root directory
docker-compose up --build
```
- **Frontend Dashboard**: Open [http://localhost:3000](http://localhost:3000)
- **FastAPI Server**: Running at [http://localhost:8000](http://localhost:8000) (Swagger Docs at `/docs`)

---

### Method B: Local Manual Setup

#### 1. Backend Service
Requires Python 3.8+ (tested on Python 3.14):

```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv
# Activate on Windows:
.\venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### 2. Frontend Service
Requires Node.js 18+ (tested on Node v24):

```bash
# Navigate to frontend
cd ../frontend

# Install dependencies
npm install

# Start Vite dev server
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📁 Repository Structure

```text
RakshakAI/
├── backend/
│   ├── app/
│   │   ├── core/           # Security, cryptography, and RBAC middleware dependencies
│   │   ├── models/         # SQLAlchemy schemas (User model, etc.)
│   │   ├── routers/        # API route handlers (Auth endpoints, Analytics datasets)
│   │   ├── schemas/        # Pydantic validation schemas
│   │   ├── config.py       # Pydantic Settings loaders
│   │   ├── database.py     # SQLite/Postgre engine instantiations
│   │   └── main.py         # Application root, CORS middleware, and DB seeding
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── .env
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/     # Master layouts, Navbar, Sidebar
│   │   │   └── ui/         # Protected routes clearance wrappers
│   │   ├── context/        # Auth context, Theme context (light/dark states)
│   │   ├── pages/          # Login, Dashboard, Analytics, Hotspots, Cytoscape Network, Predictions, Reports, Settings
│   │   ├── services/       # Axios wrappers with token interception
│   │   ├── utils/          # Tailwind merger helpers
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   └── index.css       # Tailwind v4 configuration
│   ├── Dockerfile
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── docker-compose.yml
└── README.md
```

---

## 🔒 Security Compliance

1. **JWT Session Lifecycle**: Signed payloads with custom claims (`sub` and `role`) expire dynamically based on `.env` configuration.
2. **Access Control (RBAC)**: Checked server-side at route level using dependency injection wrappers (`RoleChecker(["Admin", "Supervisor"])`) and matching client-side path restriction checks in `<ProtectedRoute>`.
