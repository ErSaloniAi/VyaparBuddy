<div align="center">

# 🏪 VyaparBuddy

**AI-Powered Business Intelligence & Bookkeeping for Indian SMEs**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-Bundler-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Django](https://img.shields.io/badge/Django-6.0-092E20?logo=django&logoColor=white)](https://www.djangoproject.com/)
[![DRF](https://img.shields.io/badge/DRF-REST%20Framework-red)](https://www.django-rest-framework.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-336791?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![Build Status](https://img.shields.io/badge/build-passing-brightgreen)](#)
[![Deployment](https://img.shields.io/badge/deploy-active-blue)](#)

*Made with ❤️ for Indian SMEs (Vyaparis)*

</div>

---

## 📖 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Screenshots](#-screenshots)
- [Feature Comparison](#-feature-comparison)
- [Architecture](#-architecture)
- [Installation & Setup](#-installation--setup)
  - [Option A: Docker Compose](#option-a-docker-compose-recommended)
  - [Option B: Local Development](#option-b-local-development)
- [Environment Configuration](#-environment-configuration)
- [Project Structure](#-project-structure)
- [Core Design Patterns](#-core-design-patterns)
- [Feature Deep-Dive](#-feature-deep-dive)
- [API Documentation](#-api-documentation)
- [Development Guide](#-development-guide)
- [Database Schema](#-database-schema-quick-reference)
- [Troubleshooting & FAQs](#-troubleshooting--faqs)
- [Deployment Guide](#-deployment-guide)
- [Performance & Scalability](#-performance--scalability)
- [Contributing](#-contributing)
- [Roadmap](#-roadmap)
- [License](#-license--attribution)
- [Support & Community](#-support--community)

*⏱ Estimated reading time: ~18 minutes*

---

## 🎯 Overview

**VyaparBuddy** is a modern AI-powered business intelligence, bookkeeping, and inventory management platform engineered specifically for Indian SMEs (MSMEs/Vyaparis).

Running a small business in India means juggling paper khatas, WhatsApp reminders for pending payments, manual GST calculations, and spreadsheets that never quite match up. VyaparBuddy replaces that chaos with a single, unified dashboard that speaks your language — literally, with native English, Hindi (हिंदी), and Gujarati (ગુજરાતી) support.

Whether you run a kirana store, a cloth shop, or a wholesale supply business, VyaparBuddy gives you a **today-first view** of your sales, dues, and stock — powered by an AI assistant that answers questions like *"कितनी शर्ट बची है?"* in plain conversation.

> 💡 **Example use case:** A cloth retailer sets a reorder threshold of 50 units per SKU. VyaparBuddy's AI engine monitors stock levels automatically and sends a restock alert the moment inventory dips below that line — before a customer ever has to walk away empty-handed.

---

## ✨ Key Features

| Feature | Description |
|---|---|
| 📊 **Today-First Dashboard** | Instant visibility into daily sales (आज का विक्रय), collections, pending debts (बकाया), and priority tasks |
| 🤖 **AI-Powered Gemini Assistant** | Natural language querying for inventory lookups, sales trend analysis, and intelligent restock alerts |
| 📒 **Unified Ledger System (Khata)** | Customer credit ledgers, supplier accounts, and daily cash management in one place |
| 🧾 **GST & Financial Reports** | One-click GST summaries, tax snapshots, and growth analytics — downloadable as PDF/HTML/CSV |
| 📦 **Inventory Management** | Real-time stock tracking, product categorization, and supplier order management |
| 🌐 **Multi-Language Support** | Native support for English, Hindi (हिंदी), and Gujarati (ગુજરાતી) |
| 📥 **Import Hub** | Bulk CSV/Excel import for legacy data migration with validation and error handling |
| 🔒 **Multi-Tenant Architecture** | Secure data isolation per business using PostgreSQL Row-Level Security (RLS) policies |
| ⚙️ **Async Task Processing** | Celery + Redis for background reporting, email alerts, and AI processing without blocking the UI |

---

## 🛠 Tech Stack

### Frontend Architecture
- **React 19** — Hooks-based components with lazy code splitting
- **Vite** — Rapid development server and optimized production builds
- **Vanilla CSS + Design Tokens** — Glassmorphism and aurora-gradient visual language
- **Recharts** — Responsive, interactive data visualizations
- **Lucide React** — Comprehensive icon library
- **i18next** — Robust internationalization (EN / HI / GU)
- **React Hook Form + Zod** — Type-safe, performant form validation
- **Axios** — HTTP client with JWT token interceptors and refresh logic

### Backend Architecture
- **Django 6.0** with **Django REST Framework (DRF)**
- **SimpleJWT** — Stateless JWT authentication
- **PostgreSQL** — Multi-tenant data isolation via advanced RLS policies
- **Celery** — Asynchronous task queue
- **Redis** — Caching layer and Celery message broker
- **Google GenAI SDK (Gemini API)** — Conversational AI and business intelligence features
- **SMTP Integration** — Transactional email and alerting
- **DRF-YASG** — Auto-generated Swagger/OpenAPI documentation

---

## 🖼 Screenshots

> _Screenshots go here once available. Suggested captures:_
- `docs/screenshots/dashboard.png` — Today-first operations dashboard
- `docs/screenshots/khata.png` — Customer ledger / Khata view
- `docs/screenshots/ai-assistant.png` — Gemini AI chat panel
- `docs/screenshots/reports.png` — GST report generation flow

*(Add real screenshots to `docs/screenshots/` and reference them here with descriptive alt text, e.g. `![VyaparBuddy Dashboard showing today's sales and dues](docs/screenshots/dashboard.png)`)*

---

## 📊 Feature Comparison

| Capability | VyaparBuddy | Excel/Spreadsheets | GST Portal |
|---|:---:|:---:|:---:|
| Real-time inventory tracking | ✅ | ⚠️ Manual | ❌ |
| Multi-language interface | ✅ | ❌ | ⚠️ Limited |
| AI-powered insights | ✅ | ❌ | ❌ |
| Automated GST summaries | ✅ | ❌ | ✅ |
| Customer credit ledger (Khata) | ✅ | ⚠️ Manual | ❌ |
| Multi-device sync | ✅ | ⚠️ Manual (cloud only) | ✅ |
| Automated restock alerts | ✅ | ❌ | ❌ |
| No accounting expertise required | ✅ | ❌ | ❌ |

---

## 🏗 Architecture

```
                    ┌─────────────────────────┐
                    │      React 19 SPA        │
                    │   (Vite • i18next • RHF)  │
                    └────────────┬──────────────┘
                                 │ JWT / HTTPS
                    ┌────────────▼──────────────┐
                    │   Django REST Framework    │
                    │  (Auth • DRF • DRF-YASG)   │
                    └───┬─────────────┬──────────┘
                        │             │
           ┌────────────▼──┐   ┌──────▼───────────┐
           │  PostgreSQL     │   │   Celery + Redis  │
           │  (RLS Tenancy)  │   │ (Async Tasks/Cache)│
           └─────────────────┘   └──────┬─────────────┘
                                          │
                                 ┌────────▼─────────┐
                                 │  Google Gemini API │
                                 │  (AI Engine)        │
                                 └─────────────────────┘
```

---

## 🚀 Installation & Setup

### Option A: Docker Compose (Recommended)

Get up and running in under 5 minutes with a single command.

**Prerequisites:** Docker & Docker Compose installed.

```bash
git clone https://github.com/ErSaloniAi/VyaparBuddy.git
cd VyaparBuddy
cp .env.example .env  # Configure with your API keys
docker-compose up --build
```

Once running:
- **Frontend:** http://localhost
- **API:** http://localhost/api/
- **API Docs (Swagger):** http://localhost/api/docs/

**Required environment variables:** `SECRET_KEY`, `POSTGRES_PASSWORD`, `GEMINI_API_KEY`, and SMTP/email credentials (see [Environment Configuration](#-environment-configuration)).

### Option B: Local Development

#### 1. Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env       # Configure environment variables
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

#### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env       # Set VITE_API_BASE_URL
npm run dev
```

#### 3. Redis Setup (required for Celery)
```bash
# macOS
brew install redis && redis-server

# Ubuntu/Debian
sudo apt install redis-server && redis-server
```

#### 4. Celery Worker & Beat Scheduler
```bash
# In separate terminals, from /backend
celery -A config worker --loglevel=info
celery -A config beat --loglevel=info
```

#### 5. Testing Endpoints
```bash
# Login example
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"username": "demo", "password": "demo1234"}'

# Authenticated request
curl -X GET http://localhost:8000/api/dashboard/today/ \
  -H "Authorization: Bearer <access_token>"
```

Or import the Postman collection at `docs/postman/VyaparBuddy.postman_collection.json` (if available).

---

## ⚙️ Environment Configuration

**Backend (`backend/.env`):**
```env
SECRET_KEY=your-django-secret-key
DEBUG=False
ALLOWED_HOSTS=localhost,127.0.0.1

# Database
POSTGRES_DB=vyaparbuddy
POSTGRES_USER=vyaparbuddy_user
POSTGRES_PASSWORD=your-secure-password
POSTGRES_HOST=db
POSTGRES_PORT=5432

# AI
GEMINI_API_KEY=your-gemini-api-key
AI_MODEL=gemini-2.0-flash

# Redis / Celery
REDIS_URL=redis://redis:6379/0

# CORS
CORS_ALLOWED_ORIGINS=http://localhost,http://localhost:5173

# Email
EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_HOST_USER=your-email@example.com
EMAIL_HOST_PASSWORD=your-email-password

# JWT
ACCESS_TOKEN_LIFETIME_MINUTES=60
REFRESH_TOKEN_LIFETIME_DAYS=7
```

**Frontend (`frontend/.env`):**
```env
VITE_API_BASE_URL=http://localhost/api
```

> ⚠️ Never commit `.env` files. Use `.env.example` as a template and manage real secrets via your deployment platform's secret store.

---

## 📁 Project Structure

```
VyaparBuddy/
├── backend/                  # Django REST API
│   ├── config/                # Django settings, URLs, Celery config
│   ├── users/                 # Authentication, BusinessProfile, multi-tenancy RLS
│   ├── products/               # Inventory, stock levels, categories
│   ├── customers/               # Customer directory, credit limits
│   ├── suppliers/                # Vendor management, purchase orders
│   ├── transactions/              # Sales invoices, purchase bills, expenses
│   ├── dashboard/                  # Real-time KPIs, financial health metrics
│   ├── reports/                     # GST reports, PDF/Excel export, email automation
│   └── ai_engine/                    # Gemini integration, chat, recommendations
├── frontend/                  # React 19 Vite SPA
│   ├── src/
│   │   ├── api/                 # HTTP services, Auth, API clients
│   │   ├── components/           # Reusable UI components + layouts
│   │   ├── locales/                # i18n translations (EN, HI, GU)
│   │   ├── services/                # Business logic, data fetching
│   │   └── context/                  # React Context for global state
│   ├── public/                # Static assets, logos
│   └── Dockerfile             # Multi-stage production build
├── docs/                      # Architecture, API specs, database design
├── docker-compose.yml         # Complete stack orchestration
├── .env.example                # Template environment variables
└── README.md
```

---

## 🧩 Core Design Patterns

- **Multi-Tenancy** — All tenant-scoped models inherit from a shared `TenantScopedModel` base, with `BusinessProfile` acting as the isolation boundary. PostgreSQL Row-Level Security (RLS) policies enforce that a business can only ever see its own rows, even if application-layer filtering is bypassed.
- **Idempotency** — Mutating endpoints (invoice creation, payments) accept an idempotency key, tracked via `IdempotencyRecord`, to safely handle retried requests from flaky mobile connections.
- **Transaction Safety** — Critical write paths use deadlock-retry decorators and consistent lock ordering to keep concurrent ledger updates consistent.
- **Async Processing** — Report generation, email dispatch, and AI calls are offloaded to Celery tasks so the UI never blocks on slow I/O.
- **AI Integration** — The `ai_engine` app wraps Gemini chat sessions, business recommendation generation, and includes cost-control mechanisms (token budgets, request throttling) to keep API usage predictable.
- **Error Handling** — A custom DRF exception handler normalizes error responses and provides graceful fallbacks when external services (Gemini, SMTP) are unavailable.

---

## 🔍 Feature Deep-Dive

### Dashboard & Daily Operations
- "Today" view with a quick cash-entry form
- Real-time transaction tracking as sales happen
- Pending debt aggregation across all customers
- One-tap quick-action buttons for common tasks

### Ledger System (Khata)
- Customer credit tracking with running balance
- Supplier payment history
- Aging reports at 30/60/90-day intervals

### AI Assistant
- Natural language queries, e.g. *"कितनी शर्ट बची है?"* or *"Latest customer payment?"*
- Proactive business recommendations
- Inventory reorder alerts based on configurable thresholds
- Cost optimization tips derived from sales patterns

### Reporting
- GST reconciliation (GSTR-1, GSTR-2)
- Monthly/quarterly financial summaries
- Profit & loss statements
- Cash flow projections
- Export formats: PDF, Excel, CSV, HTML

---

## 📚 API Documentation

Full interactive API reference is available via Swagger/OpenAPI at:

```
http://localhost/api/docs/
```

**Authentication flow:**
```bash
# Obtain tokens
curl -X POST http://localhost/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"username": "demo", "password": "demo1234"}'

# Refresh access token
curl -X POST http://localhost/api/auth/refresh/ \
  -H "Content-Type: application/json" \
  -d '{"refresh": "<refresh_token>"}'
```

| Endpoint | Method | Description |
|---|---|---|
| `/api/auth/login/` | POST | Obtain JWT access/refresh tokens |
| `/api/auth/refresh/` | POST | Refresh an expired access token |
| `/api/dashboard/today/` | GET | Today's sales, dues, and priority tasks |
| `/api/products/` | GET/POST | List or create inventory items |
| `/api/customers/{id}/ledger/` | GET | Customer khata / running balance |
| `/api/reports/gst/` | GET | Generate GST summary report |
| `/api/ai/chat/` | POST | Send a query to the Gemini assistant |

- **Rate limiting:** Standard DRF throttling is applied per-user and per-endpoint (see `config/settings.py`).
- **Response format:** All responses follow a consistent `{ "success": bool, "data": ..., "error": ... }` envelope.

---

## 🧑‍💻 Development Guide

**Recommended IDEs:** VS Code (with Python, ESLint, Prettier extensions) or PyCharm Professional for backend-heavy work.

**Backend:**
```bash
python manage.py startapp <app_name>       # New Django app
python manage.py makemigrations             # After model changes
python manage.py migrate
pytest                                        # Run test suite
black . && isort .                            # Format code
flake8                                          # Lint
```

**Frontend:**
```bash
npm run dev          # Dev server
npm run build         # Production build
npm run lint            # ESLint
npm run test              # Test suite
```

**Git Workflow:**
- Branch naming: `feature/<short-description>`, `fix/<short-description>`, `chore/<short-description>`
- Commit messages: Conventional Commits style, e.g. `feat(dashboard): add today cash-entry widget`
- Open a PR against `main`, ensure CI passes, and request at least one review before merging

---

## 🗄 Database Schema Quick Reference

**Core tables:** `User`, `BusinessProfile`, `Customer`, `Product`, `Supplier`

**Transaction tables:** `Invoice`, `Bill`, `Expense`, `DailyCashEntry`

**Supporting tables:** Audit logs, `IdempotencyRecord`, `ReportFile`

📄 See [`docs/Database_Design.md`](docs/Database_Design.md) for the full entity-relationship diagram and column-level documentation.

---

## 🩹 Troubleshooting & FAQs

<details>
<summary><strong>Docker container won't start</strong></summary>

Check that the Docker daemon is running and you have sufficient free disk space. Run `docker-compose logs` to inspect the failing service.
</details>

<details>
<summary><strong>CORS errors in the browser console</strong></summary>

Add your frontend origin to `CORS_ALLOWED_ORIGINS` in the backend `.env` file and restart the backend service.
</details>

<details>
<summary><strong>Celery tasks not running</strong></summary>

Verify Redis is reachable at the configured `REDIS_URL` and check worker logs with `celery -A config worker --loglevel=debug`.
</details>

<details>
<summary><strong>Gemini API errors</strong></summary>

Confirm `GEMINI_API_KEY` is valid, check your API quota in Google AI Studio, and ensure the configured `AI_MODEL` name is currently available.
</details>

<details>
<summary><strong>Authentication failures</strong></summary>

Check JWT access token expiry and confirm the refresh token hasn't expired or been revoked.
</details>

<details>
<summary><strong>Database migration issues</strong></summary>

Run `python manage.py migrate --run-syncdb` for a clean setup, and verify RLS policies were applied via the migration in `users/migrations/`.
</details>

<details>
<summary><strong>Image upload fails</strong></summary>

Verify the media directory has write permissions and there's sufficient storage space on the volume.
</details>

---

## 🚢 Deployment Guide

**Production checklist:**
- [ ] Build and deploy via `docker-compose -f docker-compose.prod.yml up --build -d`
- [ ] Store secrets in a secrets manager (AWS Secrets Manager, Vault, etc.) — **never** in a committed `.env`
- [ ] Configure PostgreSQL automated backups and test restore procedures regularly
- [ ] Enable Redis persistence (AOF or RDB snapshots) for durability
- [ ] Terminate TLS with Nginx and enforce HTTPS redirects
- [ ] Set up centralized logging and uptime monitoring (e.g. Sentry, Grafana)
- [ ] Tune PostgreSQL query performance with appropriate indexes and connection pooling

---

## ⚡ Performance & Scalability

- Designed to comfortably handle **1,000+ daily transactions** per tenant without degradation
- **Caching strategy:** Redis caches dashboard aggregates with short TTLs to balance freshness and load
- **Database optimization:** Indexed foreign keys, composite indexes on frequently filtered columns, and RLS policies scoped for minimal overhead
- **Frontend optimization:** Route-based code splitting and lazy loading keep initial bundle size small
- **Load testing:** Recommended tools include `locust` or `k6` against a staging environment before major releases

---

## 🤝 Contributing

We welcome contributions from developers of all experience levels!

1. Fork the repository and create a branch: `feature/<short-description>`
2. Set up your local development environment (see [Development Guide](#-development-guide))
3. Follow existing code style — `black`/`isort` for Python, `eslint`/`prettier` for JS
4. Ensure `pytest` and `npm run test` pass before opening a PR
5. Update relevant documentation for any new feature
6. Use Conventional Commits for commit messages
7. Submit a PR with a clear description; at least one maintainer review is required before merge

---

## 🗺 Roadmap

- [ ] Mobile app (React Native)
- [ ] Additional language support (Tamil, Marathi, Punjabi)
- [ ] Advanced predictive analytics
- [ ] Integration with GST portal APIs
- [ ] Offline-first PWA capabilities
- [ ] Role-based access control (RBAC)
- [ ] Custom report builder
- [ ] API webhooks for third-party integrations

---

## 📄 License & Attribution

This project is licensed under the **MIT License** — see the [`LICENSE`](LICENSE) file for details.

**Acknowledgments:**
- Google Gemini API for AI capabilities
- The Django and React open-source communities
- All contributors who have helped shape VyaparBuddy

---

## 💬 Support & Community

- 🐛 **Bug reports:** [GitHub Issues](https://github.com/ErSaloniAi/VyaparBuddy/issues)
- 💡 **Feature requests:** [GitHub Discussions](https://github.com/ErSaloniAi/VyaparBuddy/discussions)
- 📧 **Business inquiries:** contact via the repository's listed email
- 📘 **Docs:** [`/docs`](docs/) folder for architecture and database design references

---

<div align="center">

**Made with ❤️ for Indian SMEs**

[Documentation](docs/) · [API Reference](http://localhost/api/docs/) · [GitHub](https://github.com/ErSaloniAi/VyaparBuddy)

*Last updated: August 2026*

</div>
