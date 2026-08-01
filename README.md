# ⚡ VyaparBuddy — AI-Powered Business Intelligence Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/Frontend-React_19_%7C_Vite-61DAFB.svg)](https://react.dev/)
[![Django](https://img.shields.io/badge/Backend-Django_6.0_%7C_DRF-092E20.svg)](https://www.djangoproject.com/)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1.svg)](https://www.postgresql.org/)

**VyaparBuddy** is a modern, AI-powered business intelligence, bookkeeping, and inventory management platform engineered specifically for Indian small-to-medium business owners (MSMEs/Vyaparis). It streamlines daily sales entries, customer credit ledgers (Khata), GST snapshot reporting, and inventory management with real-time AI assistant integration.

---

## 🌟 Key Features

- **Today-First Operations Dashboard**: Instant visibility into daily sales, collections, pending debts, and priority tasks.
- **Operations & Directory Hub**: Unified management for Products, Customers, Suppliers, Sales Invoices, Purchase Bills, and Expense Registries.
- **GST & Financial Reports**: One-click GST tax summaries, financial growth analytics, and downloadable PDF/HTML reports.
- **Gemini AI Business Assistant**: Natural language querying for inventory lookups, sales trends, and intelligent restock alerts.
- **Trilingual Localization**: Native support for English, Hindi (हिंदी), and Gujarati (ગુજરાતી).
- **Import Hub**: Quick CSV/Excel import tools to onboard legacy data seamlessly.

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: React 19 + Vite
- **Styling**: Vanilla CSS Design System (Design Tokens, Glassmorphism, Aurora Gradients)
- **Charts & Icons**: Recharts & Lucide React
- **Internationalization**: i18next / react-i18next

### Backend
- **Framework**: Django 6.0 + Django REST Framework (DRF)
- **Authentication**: SimpleJWT (JSON Web Tokens)
- **Async Workers**: Celery + Redis
- **Database**: PostgreSQL
- **AI Integration**: Google GenAI SDK (Gemini REST Integration)

---

## 🚀 Quickstart & Installation

### Option 1: Docker Compose (Recommended)

To run the complete stack (Frontend, Backend, PostgreSQL, Redis, Celery, Nginx):

```bash
# Clone the repository
git clone https://github.com/VyaparBuddy/SEM4_PROJECT.git
cd SEM4_PROJECT/VyaparBuddy

# Launch all services
docker-compose up --build -d
```

- **Frontend / Application**: `http://localhost`
- **Backend API**: `http://localhost/api/` (or `http://localhost:8000/api/`)

---

### Option 2: Local Development Setup

#### 1. Backend Setup

```bash
cd VyaparBuddy/backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run migrations & start dev server
python manage.py migrate
python manage.py runserver 8000
```

#### 2. Frontend Setup

```bash
cd VyaparBuddy/frontend

# Install dependencies
npm install

# Start Vite dev server
npm run dev
```

Visit `http://localhost:5173` in your browser.

---

## 📁 Repository Structure

```
VyaparBuddy/
├── backend/                  # Django REST API application
│   ├── config/               # Project settings & root URL routing
│   ├── users/                # Authentication & User profiles
│   ├── products/             # Inventory & Stock management
│   ├── customers/            # Customer directory & Credit ledgers
│   ├── suppliers/            # Supplier & Vendor management
│   ├── transactions/         # Sales, Purchases & Expenses engine
│   ├── dashboard/            # Real-time analytics & KPIs
│   ├── reports/              # GST & Financial reports
│   └── ai_engine/            # Gemini AI Assistant integration
├── frontend/                 # React 19 SPA frontend
│   ├── src/
│   │   ├── api/              # Axios HTTP client & Auth services
│   │   ├── components/       # Core UI & Design System components
│   │   │   ├── common/       # Reusable primitives (Logo, Button, Card, Modal, etc.)
│   │   │   └── dashboard/    # Today, Ledgers, Reports & Settings views
│   │   └── locales/          # English, Hindi, and Gujarati translations
├── docs/                     # Architecture & API documentation
├── docker-compose.yml        # Multi-container orchestration
└── README.md
```

---

## 📄 Documentation & API Spec

Detailed technical specifications are available in the [`docs/`](docs/) directory:
- [API Documentation](docs/API_Documentation.md)
- [Database Design](docs/Database_Design.md)
- [Project Architecture](docs/System_Architecture.md)

---

## 📜 License

Distributed under the MIT License. See `LICENSE` for details.