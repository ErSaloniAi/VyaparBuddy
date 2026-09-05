<div align="center">

# 🏪 VyaparBuddy

### AI-Powered Business Intelligence Platform for Indian SMEs

**Simplifying sales, inventory, customer dues, business reports, and daily decisions — all in one place.**

<p>
  <a href="https://github.com/ErSaloniAi/VyaparBuddy">
    <img src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github" />
  </a>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Django-6.0-092E20?style=for-the-badge&logo=django&logoColor=white" />
  <img src="https://img.shields.io/badge/PostgreSQL-Neon-336791?style=for-the-badge&logo=postgresql&logoColor=white" />
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white" />
  <img src="https://img.shields.io/badge/AI-Gemini-4285F4?style=for-the-badge&logo=google" />
</p>

<p>
  <strong>React + Django REST Framework + PostgreSQL + Redis + Gemini + Docker</strong>
</p>

<p>
  🇮🇳 Built for Indian Vyaparis • 🌐 English / Hindi / Gujarati • 🤖 AI-assisted
</p>

</div>

---

## 🚀 Live Application

| Service | Platform | Status |
|---|---|---|
| 🎨 Frontend | Vercel | 🟢 Live |
| ⚙️ Backend API | Render | 🟢 Live |
| 🗄️ PostgreSQL | Neon | 🟢 Configured |
| ⚡ Redis | Upstash | 🟢 Configured |
| 🐳 Local Development | Docker Compose | 🟢 Supported |

### 🌐 Frontend

**VyaparBuddy:**  
https://vyapar-buddy.vercel.app

### ⚙️ Backend API

**Django API:**  
https://vyaparbuddybackend.onrender.com

---

# 📌 Table of Contents

- [About VyaparBuddy](#-about-vyaparbuddy)
- [The Problem](#-the-problem)
- [The Solution](#-the-solution)
- [Key Features](#-key-features)
- [AI Assistant](#-ai-assistant)
- [Tech Stack](#️-tech-stack)
- [System Architecture](#️-system-architecture)
- [Production Deployment](#-production-deployment)
- [Project Structure](#-project-structure)
- [Local Installation](#-local-installation)
- [Environment Variables](#-environment-variables)
- [Database Architecture](#️-database-architecture)
- [Authentication](#-authentication)
- [API Overview](#-api-overview)
- [Background Processing](#-background-processing)
- [Security](#-security)
- [Development](#-development)
- [Troubleshooting](#-troubleshooting)
- [Roadmap](#️-roadmap)
- [Contributing](#-contributing)
- [License](#-license)

---

# 🎯 About VyaparBuddy

**VyaparBuddy** is an AI-powered business intelligence platform designed for Indian small and medium-sized businesses.

Small businesses often manage their operations using:

- 📒 Physical khatas
- 📊 Spreadsheets
- 📱 WhatsApp reminders
- 🧾 Manual reports
- 📦 Manual stock tracking
- 🧮 Repetitive calculations

VyaparBuddy brings these operations into a single digital platform.

The goal is simple:

> **Give business owners a clear picture of their business without requiring them to be accounting or technology experts.**

---

# ❗ The Problem

A typical small business owner may need to manually track:

```text
Sales
  ↓
Customer dues
  ↓
Supplier payments
  ↓
Inventory
  ↓
Expenses
  ↓
Profit
  ↓
Reports
```

This creates several problems:

- Data gets scattered across multiple places.
- Stock information becomes outdated.
- Customer dues are difficult to track.
- Business insights require manual calculations.
- Reports take time to prepare.
- Important business decisions are often based on incomplete information.

---

# 💡 The Solution

VyaparBuddy provides a centralized business dashboard where owners can manage:

```text
┌─────────────────────────────────────┐
│          VYAPARBUDDY                │
├─────────────────────────────────────┤
│ 📊 Dashboard                        │
│ 📦 Inventory                        │
│ 👥 Customers                        │
│ 🏭 Suppliers                        │
│ 💰 Transactions                     │
│ 📒 Khata / Ledger                   │
│ 📑 Reports                          │
│ 🤖 AI Assistant                     │
└─────────────────────────────────────┘
```

The platform combines business data with AI-assisted insights to make daily operations easier.

---

# ✨ Key Features

## 📊 Today-First Dashboard

Get an immediate overview of:

- Today's sales
- Collections
- Customer dues
- Expenses
- Cash position
- Business performance
- Priority actions

---

## 📦 Inventory Management

Manage products and stock from one place.

Features include:

- Product management
- Stock quantity tracking
- Product categorization
- Low-stock monitoring
- Supplier management
- Stock-related alerts

---

## 📒 Digital Khata

Replace manual customer ledgers with a digital system.

Track:

- Customer balances
- Credit transactions
- Payment history
- Running balances
- Supplier payment records

---

## 👥 Customer Management

Maintain customer information and transaction history.

```text
Customer
   ↓
Transactions
   ↓
Payments
   ↓
Outstanding Balance
```

---

## 🏭 Supplier Management

Manage supplier information and purchase-related records.

---

## 💰 Transaction Management

Track important business transactions such as:

- Sales
- Purchases
- Expenses
- Payments
- Cash entries

---

## 📑 Business Reports

Generate useful business reports including:

- Financial summaries
- GST-related summaries
- Profit & loss information
- Cash-flow insights
- Sales analysis

Supported export formats include:

- PDF
- Excel
- CSV
- HTML

---

# 🤖 AI Assistant

One of VyaparBuddy's main features is its AI-powered business assistant.

The assistant is designed to allow business owners to interact with their business data using natural language.

### Example

Instead of searching through inventory manually:

> **"कितनी शर्ट बची है?"**

The AI can be used to answer business-related questions based on available business information.

Other examples:

```text
"Which products are running low?"

"Show my recent sales."

"Which customers have pending payments?"

"What was my latest customer payment?"

"How is my business performing?"
```

### AI Technology

VyaparBuddy integrates **Google Gemini** for conversational business intelligence and AI-powered recommendations.

---

# 🌐 Multi-Language Support

VyaparBuddy is designed with Indian users in mind.

Currently supported:

| Language | Support |
|---|---|
| 🇬🇧 English | ✅ |
| 🇮🇳 Hindi | ✅ |
| 🇮🇳 Gujarati | ✅ |

The goal is to make business technology accessible to users who may be more comfortable communicating in their native language.

---

# 🛠️ Tech Stack

## Frontend

| Technology | Purpose |
|---|---|
| React 19 | UI |
| Vite | Frontend tooling |
| Tailwind / CSS | Styling |
| Recharts | Data visualization |
| Axios | API communication |
| React Hook Form | Form management |
| Zod | Validation |
| i18next | Internationalization |
| Lucide React | Icons |

---

## Backend

| Technology | Purpose |
|---|---|
| Django 6.0 | Backend framework |
| Django REST Framework | REST APIs |
| SimpleJWT | Authentication |
| PostgreSQL | Primary database |
| Celery | Background processing |
| Redis | Message broker / caching |
| Google Gemini API | AI functionality |
| SMTP | Email functionality |
| DRF-YASG | API documentation |

---

## Infrastructure

| Technology | Role |
|---|---|
| Vercel | Frontend deployment |
| Render | Backend deployment |
| Neon | PostgreSQL hosting |
| Upstash | Redis hosting |
| Docker | Containerization |
| GitHub | Source control |

---

# 🏗️ System Architecture

## Production Architecture

```text
                       INTERNET
                           │
                           ▼
              ┌─────────────────────────┐
              │        Vercel           │
              │     React + Vite        │
              │       Frontend          │
              └────────────┬────────────┘
                           │
                           │ HTTPS
                           │
                           ▼
              ┌─────────────────────────┐
              │        Render           │
              │ Django + DRF Backend    │
              │       REST API          │
              └───────┬─────────┬───────┘
                      │         │
             ┌────────▼───┐ ┌───▼──────────┐
             │    Neon    │ │   Upstash    │
             │ PostgreSQL │ │    Redis     │
             └────────────┘ └──────┬───────┘
                                   │
                                   ▼
                             Celery Tasks
                                   │
                                   ▼
                         Background Processing


                      ┌─────────────────┐
                      │ Google Gemini   │
                      │      API        │
                      └────────┬────────┘
                               │
                               ▼
                         AI Engine
```

---

# 🔐 Authentication Flow

VyaparBuddy uses JWT-based authentication.

```text
User
 │
 ▼
Login
 │
 ▼
Django REST API
 │
 ├── Access Token
 │
 └── Refresh Token
       │
       ▼
Authenticated API Requests
```

Access tokens are used for API authentication while refresh tokens are used to obtain new access tokens.

---

# 🏢 Multi-Tenant Architecture

VyaparBuddy is designed to keep business data isolated between businesses.

The backend uses:

- Business profiles
- Tenant-scoped models
- PostgreSQL Row-Level Security (RLS)
- Business-aware middleware

Conceptually:

```text
Business A
 ├── Customers
 ├── Products
 ├── Suppliers
 └── Transactions

Business B
 ├── Customers
 ├── Products
 ├── Suppliers
 └── Transactions
```

Business A should never be able to access Business B's records.

---

# 🗄️ Database Architecture

The primary database is PostgreSQL.

Core entities include:

```text
User
 │
 └── BusinessProfile
       │
       ├── Customers
       ├── Products
       ├── Suppliers
       ├── Invoices
       ├── Bills
       ├── Expenses
       └── DailyCashEntry
```

Supporting entities include:

- Audit logs
- Idempotency records
- Report files

Production PostgreSQL is hosted using **Neon**.

---

# ⚡ Background Processing

Time-consuming operations can be handled asynchronously using:

```text
Django
   │
   ▼
Celery
   │
   ▼
Redis
   │
   ▼
Background Worker
```

This architecture can be used for:

- Report generation
- Email notifications
- AI processing
- Scheduled tasks

---

# 🚀 Production Deployment

VyaparBuddy is currently deployed using a split-cloud architecture.

### Frontend

```text
GitHub
   ↓
Vercel
   ↓
React Production Build
```

Frontend:

```text
https://vyapar-buddy.vercel.app
```

### Backend

```text
GitHub
   ↓
Render
   ↓
Docker
   ↓
Django + Gunicorn
```

Backend:

```text
https://vyaparbuddybackend.onrender.com
```

### Database

```text
Render Backend
      ↓
Neon PostgreSQL
```

### Redis

```text
Render Backend
      ↓
Upstash Redis
```

---

# 🔗 Frontend → Backend Connection

The frontend uses the Vite environment variable:

```env
VITE_API_BASE_URL=https://vyaparbuddybackend.onrender.com/api
```

The frontend API configuration supports environment-specific URLs.

For local development:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

For production:

```env
VITE_API_BASE_URL=https://vyaparbuddybackend.onrender.com/api
```

---

# 🌍 CORS Configuration

The backend must allow the deployed frontend origin.

Production configuration:

```env
CORS_ALLOWED_ORIGINS=https://vyapar-buddy.vercel.app
```

Notice that `/api` is **not** included in the CORS origin.

---

# 🐳 Local Development with Docker

Docker Compose is the recommended way to run the complete application locally.

## Prerequisites

Install:

- Docker Desktop
- Git

---

## Clone Repository

```bash
git clone https://github.com/ErSaloniAi/VyaparBuddy.git
cd VyaparBuddy
```

---

## Configure Environment

Create your environment file from the example:

```bash
cp .env.example .env
```

On Windows, you can create/copy the file manually if `cp` is unavailable.

Configure the required variables before starting the application.

---

## Start the Application

```bash
docker compose up --build
```

Run in detached mode:

```bash
docker compose up --build -d
```

---

## Stop the Application

```bash
docker compose down
```

---

## View Logs

```bash
docker compose logs
```

Backend logs:

```bash
docker compose logs vyaparbuddy-backend
```

Frontend logs:

```bash
docker compose logs vyaparbuddy-frontend
```

---

# 🔧 Django Commands with Docker

Create migrations:

```bash
docker compose exec vyaparbuddy-backend python manage.py makemigrations
```

Apply migrations:

```bash
docker compose exec vyaparbuddy-backend python manage.py migrate
```

Check Django:

```bash
docker compose exec vyaparbuddy-backend python manage.py check
```

Create superuser:

```bash
docker compose exec vyaparbuddy-backend python manage.py createsuperuser
```

View migrations:

```bash
docker compose exec vyaparbuddy-backend python manage.py showmigrations
```

---

# 💻 Local Development Without Docker

## Backend

```bash
cd backend

python -m venv venv
```

### Windows

```bash
venv\Scripts\activate
```

### macOS / Linux

```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Run migrations:

```bash
python manage.py migrate
```

Start Django:

```bash
python manage.py runserver
```

---

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Build production frontend:

```bash
npm run build
```

---

# ⚙️ Environment Variables

## Backend

Example:

```env
DJANGO_DEBUG=False
DJANGO_SECRET_KEY=your-secret-key

DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1

DB_ENGINE=django.db.backends.postgresql
DB_NAME=your-database-name
DB_USER=your-database-user
DB_PASSWORD=your-database-password
DB_HOST=your-database-host
DB_PORT=5432

REDIS_URL=your-redis-url

GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.0-flash

CORS_ALLOWED_ORIGINS=http://localhost:5173

ACCESS_TOKEN_LIFETIME_MIN=60
REFRESH_TOKEN_LIFETIME_DAYS=7

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_HOST_USER=your-email
EMAIL_HOST_PASSWORD=your-app-password
DEFAULT_FROM_EMAIL=your-email
```

## Frontend

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

For production:

```env
VITE_API_BASE_URL=https://vyaparbuddybackend.onrender.com/api
```

> ⚠️ **Never commit `.env` files or API keys to GitHub.**

---

# 📁 Project Structure

```text
VyaparBuddy/
│
├── backend/
│   ├── config/
│   │   ├── settings.py
│   │   ├── urls.py
│   │   └── celery.py
│   │
│   ├── users/
│   ├── business/
│   ├── products/
│   ├── customers/
│   ├── suppliers/
│   ├── transactions/
│   ├── dashboard/
│   ├── reports/
│   ├── ai_engine/
│   └── Dockerfile
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── locales/
│   │   └── services/
│   │
│   ├── public/
│   ├── Dockerfile
│   └── package.json
│
├── docs/
│   ├── API_Documentation.md
│   └── Database_Design.md
│
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

# 📚 API Overview

Main API areas include:

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/auth/login/` | POST | User login |
| `/api/auth/refresh/` | POST | Refresh JWT |
| `/api/dashboard/today/` | GET | Dashboard data |
| `/api/products/` | GET/POST | Product management |
| `/api/customers/` | GET/POST | Customer management |
| `/api/suppliers/` | GET/POST | Supplier management |
| `/api/reports/` | GET | Business reports |
| `/api/ai/chat/` | POST | AI assistant |

---

# 📖 API Documentation

During local development, API documentation is available through Swagger/OpenAPI.

```text
http://localhost:8000/api/docs/
```

When running through the Docker stack:

```text
http://localhost/api/docs/
```

---

# 🧠 Core Engineering Patterns

### Multi-Tenancy

Business data is isolated using tenant-aware models and PostgreSQL Row-Level Security.

### JWT Authentication

Stateless authentication using access and refresh tokens.

### Idempotency

Important mutation requests can use idempotency records to prevent duplicate operations.

### Transaction Safety

Critical database writes use transaction management and locking strategies.

### Async Processing

Celery handles operations that should not block API requests.

### AI Abstraction

The `ai_engine` application separates AI functionality from the rest of the business logic.

### Centralized Error Handling

The API uses consistent error responses for easier frontend integration.

---

# 🔒 Security

Security considerations include:

- JWT authentication
- PostgreSQL Row-Level Security
- Tenant isolation
- CORS restrictions
- Environment-based secrets
- HTTPS in production
- Django security configuration
- Protected API endpoints
- Refresh-token handling

### Important

Never commit:

```text
.env
API keys
Database passwords
SMTP passwords
JWT secrets
Cloud credentials
```

---

# 🧪 Testing & Development

Backend:

```bash
pytest
```

Frontend:

```bash
npm run lint
npm run test
```

Production build:

```bash
npm run build
```

Django checks:

```bash
python manage.py check
```

---

# 🩹 Troubleshooting

## CORS Error

If the browser shows a CORS error, check:

```env
CORS_ALLOWED_ORIGINS=https://your-frontend-domain
```

Then restart/redeploy the backend.

---

## Database Connection Error

Check:

```text
DB_NAME
DB_USER
DB_PASSWORD
DB_HOST
DB_PORT
```

For production PostgreSQL, ensure the database connection uses SSL.

---

## Redis Connection Error

Check:

```env
REDIS_URL=your-redis-url
```

Make sure the Redis service is available.

---

## JWT Authentication Error

Check:

- Access token expiry
- Refresh token expiry
- Token storage
- Backend JWT configuration

---

## Gemini API Error

Check:

```text
GEMINI_API_KEY
GEMINI_MODEL
```

Also verify that the selected Gemini model is available for your API account.

---

# 📈 Performance & Scalability

The application is structured to scale through:

- Database indexing
- PostgreSQL
- Redis caching
- Celery background workers
- API pagination
- Frontend code splitting
- Lazy loading
- Asynchronous processing

The architecture separates:

```text
Frontend
Backend
Database
Cache
Background Workers
AI Services
```

This makes individual components easier to scale independently.

---

# 🗺️ Roadmap

## Completed / Current

- [x] React frontend
- [x] Django REST backend
- [x] PostgreSQL database
- [x] JWT authentication
- [x] Customer management
- [x] Supplier management
- [x] Product management
- [x] Transaction management
- [x] Dashboard
- [x] Reports
- [x] Multi-language UI
- [x] Gemini AI integration
- [x] Dockerized application
- [x] Vercel frontend deployment
- [x] Render backend deployment
- [x] Neon PostgreSQL production setup
- [x] Upstash Redis production setup

## Planned

- [ ] Mobile application
- [ ] More Indian languages
- [ ] Advanced predictive analytics
- [ ] GST portal integrations
- [ ] Offline-first PWA
- [ ] Role-based access control
- [ ] Custom report builder
- [ ] Third-party webhooks
- [ ] Advanced business forecasting

---

# 🤝 Contributing

Contributions are welcome.

### 1. Fork the repository

```bash
git clone https://github.com/ErSaloniAi/VyaparBuddy.git
```

### 2. Create a feature branch

```bash
git checkout -b feature/your-feature
```

### 3. Make your changes

### 4. Test the application

```bash
pytest
npm run build
```

### 5. Commit

```bash
git add .
git commit -m "feat: add your feature"
```

### 6. Push

```bash
git push origin feature/your-feature
```

### 7. Open a Pull Request

---

# 📜 License

This project is licensed under the **MIT License**.

See:

```text
LICENSE
```

---

# 👩‍💻 Developer

### Saloni Gorsiya

Computer Engineering Student & Full-Stack Developer

Interested in:

- Full-Stack Development
- Backend Engineering
- AI Applications
- Data & Business Intelligence
- Cloud & DevOps
- Web3 / Blockchain

---

# ⭐ Support the Project

If you find VyaparBuddy interesting:

⭐ Star the repository  
🍴 Fork the project  
🐛 Report bugs  
💡 Suggest features  
🤝 Contribute

---

<div align="center">

## 🏪 VyaparBuddy

**Business intelligence made simpler for Indian Vyaparis.**

Built with ❤️ using

**React • Django • PostgreSQL • Redis • Gemini • Docker**

<br>

<a href="https://github.com/ErSaloniAi/VyaparBuddy">
GitHub Repository
</a>

<br><br>

*Last updated: September 2026*

</div>
