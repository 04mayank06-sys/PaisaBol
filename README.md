# PaisaBol 💸🎙️
### Your Voice-Powered Personal Finance Assistant

**Built for the Sarvam Year-End Hackathon**

PaisaBol is an AI-powered, voice-first personal finance assistant designed to simplify everyday financial management through natural conversations.

Instead of manually entering transactions or navigating complicated financial dashboards, users can interact with PaisaBol using voice or text to record expenses, understand spending patterns, and receive financial insights.

Powered by Sarvam AI's speech and language technologies, PaisaBol combines conversational AI, financial data processing, and voice interaction to make personal finance more accessible and intuitive.

---

## ✨ Key Features

### AI & Voice Interaction
- **Voice-Based Interaction** — Record expenses and interact through natural speech.
- **Speech-to-Text** — Convert voice recordings into text using Sarvam Saaras v4.
- **Smart Expense Extraction** — Extract amounts, categories, descriptions and transaction types.
- **AI Intent Detection** — Identify financial queries, expense entries and general conversations.
- **Financial Insights** — Generate insights using transaction data and spending patterns.
- **Conversational AI** — Interact naturally in English, Hindi and Hinglish.
- **Text-to-Speech** — Generate spoken responses using Sarvam Bulbul v4 Pro.

### Financial Management
- **Dashboard & Analytics** — View income, expenses, spending summaries and budget usage.
- **Transaction Management** — Add, view and delete income and expense records.
- **Budget Management** — Set and update monthly budgets.
- **Financial Overview** — Understand spending patterns through visualisations.

### Authentication & Account Management
- **User Registration** — Create an individual PaisaBol account.
- **Secure Login** — Authenticate using email and password.
- **JWT Authentication** — Secure API requests using bearer tokens.
- **Password Hashing** — Store passwords using Argon2 hashing.
- **Persistent Sessions** — Remain logged in after refreshing the application.
- **Profile Management** — Update account name and language preference.
- **Settings Page** — Manage profile information and application preferences.
- **Logout Confirmation** — Confirm before ending an active session.
- **User-Specific Data** — Financial records are associated with authenticated users.

---

## 🧠 System Architecture

PaisaBol consists of three main components:

1. **Frontend:** React-based user interface and API communication.
2. **Backend:** Authentication, API requests, database operations, financial calculations and AI integration.
3. **AI Engine:** Speech processing, intent detection, expense extraction, financial insights and response generation.

### Application Architecture

```text
                  USER
                    |
                    v
            React + Vite Frontend
                    |
              HTTP Requests
                    |
                    v
              FastAPI Backend
                    |
          +---------+---------+
          |         |         |
          v         v         v
      Database    Auth     AI Service
      (SQLite)    (JWT)        |
                               v
                           AI Engine
                               |
                         +-----+-----+
                         |           |
                         v           v
                      Sarvam AI  Processing
                                Pipeline
```

### Authentication Flow

```text
          User
           |
           v
    Registration / Login
           |
           v
      FastAPI Auth API
           |
           v
   Password Verification
       / Hashing
           |
           v
      JWT Generation
           |
           v
    Token Returned to
        Frontend
           |
           v
    Token Stored Locally
           |
           v
  Authenticated API Requests
           |
           v
  JWT Verification Backend
           |
           v
   User-Specific Data Access
```

### AI Processing Pipeline

```text
        User Voice / Text
               |
               v
         Speech-to-Text
          (Saaras v4)
               |
               v
         Intent Detection
          (Sarvam 105B)
               |
               v
        Intent-Based Routing
               |
       +-------+--------+
       |                |
       v                v
 Finance Pipeline   General Conversation
       |
  +----+------+
  |           |
  v           v
Expense    Financial
Extraction  Insights
  |           |
  +-----+-----+
        |
        v
  Response Generation
        |
        v
    Text-to-Speech
    (Bulbul v4 Pro)
        |
        v
   Audio Response
```

### Sarvam AI Integration

| Component | Model / Technology | Purpose |
|---|---|---|
| Speech-to-Text | Saaras v4 | Converts voice input into text |
| Intent Detection | Sarvam 105B | Identifies user intent |
| Expense Extraction | Sarvam 105B | Extracts structured financial information |
| Financial Insights | Sarvam 105B | Generates financial insights |
| General Conversation | Sarvam 105B | Handles conversational requests |
| Text-to-Speech | Bulbul v4 Pro | Converts responses into audio |

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS 4 |
| Backend | Python, FastAPI |
| Database | SQLite |
| ORM | SQLAlchemy |
| Data Validation | Pydantic |
| Authentication | JWT, PyJWT |
| Password Security | Argon2, pwdlib |
| AI Platform | Sarvam AI |
| Speech Recognition | Saaras v4 |
| Language Understanding | Sarvam 105B |
| Speech Generation | Bulbul v4 Pro |
| Version Control | Git, GitHub |

---

## 📁 Project Structure

```text
PaisaBol/
│
├── ai-engine/
│   ├── audio/
│   │   ├── input/
│   │   └── output/
│   ├── scripts/
│   ├── services/
│   │   ├── expense_extraction.py
│   │   ├── finance_pipeline.py
│   │   ├── financial_insights.py
│   │   ├── general_conversation.py
│   │   ├── intent_detection.py
│   │   ├── speech_service.py
│   │   └── transcription_service.py
│   ├── tests/
│   ├── main.py
│   └── requirements.txt
│
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   │   ├── ai.py
│   │   │   ├── analytics.py
│   │   │   ├── auth.py
│   │   │   ├── budgets.py
│   │   │   └── transactions.py
│   │   ├── services/
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── deps.py
│   │   ├── main.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   └── seed.py
│   ├── requirements.txt
│   └── paisabol.db
│
├── documentation/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── assistant/
│   │   │   ├── auth/
│   │   │   └── layout/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── pages/
│   │   │   ├── BudgetPage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── SettingsPage.tsx
│   │   │   └── TransactionsPage.tsx
│   │   ├── services/
│   │   │   ├── mock/
│   │   │   ├── api.ts
│   │   │   ├── config.ts
│   │   │   └── http.ts
│   │   ├── types/
│   │   └── utils/
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.ts
│
├── .gitignore
└── README.md
```

---

# 🚀 Getting Started

Follow these instructions to set up PaisaBol on a new machine.

## 1. Prerequisites

| Requirement | Purpose |
|---|---|
| Python 3.10+ | Backend and AI engine |
| Node.js (LTS) | Frontend |
| npm | Frontend dependencies |
| Git | Repository management |
| Sarvam AI API Key | Live AI functionality |

Obtain a Sarvam AI API key from the [Sarvam AI Dashboard](https://dashboard.sarvam.ai/).

## 2. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd PaisaBol
```

Do not copy another developer's virtual environment or `node_modules`. Install dependencies separately.

## 3. Configure the Backend

Navigate to the backend:

```powershell
cd backend
```

Create a virtual environment:

```powershell
python -m venv venv
```

Activate it:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
pip install -r requirements.txt
```

### Create the Backend Environment File

Create:

```text
backend/.env
```

Add:

```env
DATABASE_URL=sqlite:///./paisabol.db
FRONTEND_URL=http://localhost:5173

SARVAM_API_KEY=your_sarvam_api_key
MOCK_AI=False

DEMO_USER_EMAIL=demo@paisabol.app

SECRET_KEY=your_generated_secret_key
ACCESS_TOKEN_EXPIRE_MINUTES=60
```

### Important: Generate the JWT Secret Key

PaisaBol uses a secret key to sign and verify authentication tokens.

Generate a secure key using Python:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Copy the generated value into:

```env
SECRET_KEY=your_generated_secret_key
```

**Important security practices:**
- Generate your own secret key for every environment.
- Never share your actual secret key.
- Never commit your `.env` file to GitHub.
- Do not replace the key with a predictable string.
- If the secret key changes, previously issued JWT tokens will no longer validate.

### Backend Environment Variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Database connection string |
| `FRONTEND_URL` | Allowed frontend origin for CORS |
| `SARVAM_API_KEY` | Sarvam AI authentication key |
| `MOCK_AI` | Enables or disables mock AI responses |
| `DEMO_USER_EMAIL` | Demo user configuration |
| `SECRET_KEY` | Secret used for JWT signing and verification |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT token expiration time in minutes |

## 4. Configure the AI Engine

Open another terminal:

```powershell
cd PaisaBol\ai-engine
```

Create the virtual environment:

```powershell
python -m venv venv
```

Activate:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
pip install -r requirements.txt
```

Configure the Sarvam API key in the environment used by the AI services:

```env
SARVAM_API_KEY=your_sarvam_api_key
```

Use the same valid API key configured for the backend.

**Important:** The AI engine is integrated into the FastAPI backend through its service adapter. It is not a separate HTTP server that needs to be started.

`ai-engine/main.py` is an audio-generation test script, not the application server.

## 5. Configure the Frontend

Open another terminal:

```powershell
cd PaisaBol\frontend
```

Install dependencies:

```powershell
npm install
```

Create:

```text
frontend/.env.local
```

Add:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_API_TIMEOUT_MS=60000
```

`VITE_API_BASE_URL` tells the frontend where the FastAPI backend is running.

Do not add `/api` at the end. The frontend already appends the required API paths.

Restart the frontend after changing environment variables.

---

# ▶️ Running the Application

PaisaBol requires two application servers.

### Terminal 1: Backend

```powershell
cd PaisaBol\backend
.\venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### Terminal 2: Frontend

```powershell
cd PaisaBol\frontend
npm run dev
```

Open:

```text
http://localhost:5173
```

### Optional: AI Engine Tests

```powershell
cd PaisaBol\ai-engine
.\venv\Scripts\Activate.ps1
python -m tests.test_intent
```

---

# 🔐 Authentication & Account Management

PaisaBol uses JWT-based authentication for account access.

### Implemented Authentication Features

| Feature | Implementation |
|---|---|
| Registration | POST `/api/auth/register` |
| Login | POST `/api/auth/login` |
| Current User | GET `/api/auth/me` |
| Profile Update | PUT `/api/auth/me` |
| Logout | POST `/api/auth/logout` |
| Password Hashing | Argon2 |
| Authentication Tokens | JWT |
| Token Verification | Backend dependency |
| Session Persistence | Frontend token storage |

### How Authentication Works

1. A user registers using their name, email and password.
2. The backend hashes the password using Argon2.
3. The user is stored in the database.
4. The backend generates a JWT access token.
5. The frontend stores the token and sends it with authenticated API requests.
6. The backend verifies the token before allowing access to protected endpoints.
7. On logout, the frontend clears the local token and account state.

### Security Notes

- Passwords are stored as hashes, not plain text.
- Protected endpoints require valid authentication.
- Financial data endpoints use the authenticated user's ID.
- Access tokens expire according to `ACCESS_TOKEN_EXPIRE_MINUTES`.
- Logout clears the client-side session. The current logout endpoint does not maintain a server-side token revocation list.

---

# 🗄️ Database Configuration

PaisaBol currently uses SQLite by default, with SQLAlchemy handling database operations.

Default configuration:

```env
DATABASE_URL=sqlite:///./paisabol.db
```

When running the backend from its directory, the database file is located at:

```text
backend/paisabol.db
```

The backend automatically creates database tables during application startup.

User accounts, transactions, budgets and related financial information are stored through the backend database models.

---

# ⚙️ Environment Variables & Security

PaisaBol uses separate environment configurations.

| File | Location | Purpose |
|---|---|---|
| `.env` | `backend/` | Backend, authentication and database configuration |
| `.env.local` | `frontend/` | Frontend API configuration |
| `.env` | `ai-engine/` | AI service credentials, where required |

### Never Commit These Files

```text
backend/.env
frontend/.env.local
ai-engine/.env
```

Also avoid committing:
- Actual API keys.
- JWT secret keys.
- Private database credentials.
- Local database files containing personal information.

Each developer should configure their own environment.

For collaboration, use example files containing placeholder values rather than sharing actual credentials.

---

# 🧰 Troubleshooting

### 1. Frontend Opens but Backend Is Not Connected

Check whether FastAPI is running:

```text
http://127.0.0.1:8000/health
```

Verify `VITE_API_BASE_URL` in `frontend/.env.local`.

### 2. CORS Error

Check:

```env
FRONTEND_URL=http://localhost:5173
```

Restart the backend after changing the configuration.

### 3. Authentication Fails

Check:
- Whether the backend is running.
- Whether `SECRET_KEY` is configured.
- Whether the JWT token has expired.
- Whether the account credentials are correct.
- Whether the frontend is pointing to the correct backend.

### 4. JWT Secret Key Error

Generate a new key:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Add it to `backend/.env`.

Remember that changing the secret invalidates previously generated tokens.

### 5. Sarvam AI API Errors

Verify:

```env
SARVAM_API_KEY=your_sarvam_api_key
MOCK_AI=False
```

For mock AI testing:

```env
MOCK_AI=True
```

### 6. Python Import Errors

Activate the correct virtual environment and install the appropriate requirements.

### 7. Frontend Build Errors

From the frontend directory:

```powershell
npm install
npm run build
```

Check the VS Code Problems panel for TypeScript errors.

---

# 🔄 Development Status

| Component | Status |
|---|---|
| React/Vite Frontend | Implemented |
| FastAPI Backend | Implemented |
| SQLite Database Integration | Implemented |
| User Registration | Implemented |
| User Login | Implemented |
| JWT Authentication | Implemented |
| Argon2 Password Hashing | Implemented |
| Persistent Login Sessions | Implemented |
| Logout Functionality | Implemented |
| User-Specific Financial Data | Implemented |
| Profile Management | Implemented |
| Settings Page | Implemented |
| Language Preferences | Implemented (frontend preference storage) |
| Logout Confirmation | Implemented |
| Speech-to-Text | Implemented and tested |
| Intent Detection | Implemented and tested |
| Expense Extraction | Implemented |
| Financial Insights | Implemented |
| General Conversation | Implemented and tested |
| Text-to-Speech | Implemented and tested |
| AI Voice-Processing Pipeline | Implemented and tested |
| Dashboard & Transaction Management | Implemented |
| Budget Management | Implemented |
| Frontend–Backend Integration | Implemented |

---

# 🏆 Project Information

| Detail | Description |
|---|---|
| Project Name | PaisaBol |
| Event | Sarvam Year-End Hackathon |
| Domain | Artificial Intelligence / FinTech |
| Core Focus | Voice-powered personal finance management |
| AI Platform | Sarvam AI |
| Development Type | Collaborative Team Project |

## 👥 Team Members

| Name | Role & Contribution |
|---|---|
| **Mayank Srivastava** | AI Development & Integration |
| **Garv Rajput** | Frontend Development & Database |
| **Sarthak Vats** | Backend Development & Integration |

---

# 🎯 Our Vision

We envision a financial assistant that makes managing money as simple as having a conversation.

PaisaBol aims to reduce the friction of manual expense tracking, help users understand their financial habits, and make financial insights accessible through natural voice interactions.

By combining conversational AI, speech technologies, and financial data processing, we aim to make personal finance management smarter and more intuitive.

---

**PaisaBol — Just speak. Stay financially aware.**