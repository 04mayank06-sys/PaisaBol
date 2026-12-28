# PaisaBol 💸🎙️

### Your Voice-Powered Personal Finance Assistant

**Built for the Sarvam Year-End Hackathon**

PaisaBol is an AI-powered, voice-first personal finance assistant designed to simplify everyday financial management through natural conversations.

Instead of manually entering transactions or navigating complicated financial dashboards, users can interact with PaisaBol using voice or text to record expenses, understand spending patterns, and receive financial insights.

Powered by Sarvam AI's speech and language technologies, PaisaBol combines conversational AI, financial data processing, and voice interaction to make personal finance more accessible and intuitive.

---

## ✨ Key Features

- **Voice-Based Interaction** — Record expenses and interact with the assistant through natural speech.
- **Speech-to-Text** — Convert voice recordings into text using Sarvam Saaras v4.
- **Smart Expense Extraction** — Extract transaction details such as amount, category, description, and transaction type.
- **AI Intent Detection** — Identify whether a user is recording an expense, asking a financial question, or having a general conversation.
- **Financial Insights** — Generate insights using transaction data, spending patterns, and budget information.
- **Conversational AI Assistant** — Ask questions and interact naturally in English, Hindi, and Hinglish.
- **Text-to-Speech Responses** — Generate spoken responses using Sarvam Bulbul v4 Pro.
- **Transaction Management** — Add, view, and delete income and expense records.
- **Dashboard & Analytics** — View spending summaries, income, expenses, budget usage, and category breakdowns.
- **Budget Management** — Set and update monthly budgets.

---

## 🧠 System Architecture

PaisaBol consists of three main components:

1. **Frontend:** Provides the user interface and communicates with the backend.
2. **Backend:** Handles API requests, database operations, financial calculations, and AI service integration.
3. **AI Engine:** Provides speech processing, intent detection, expense extraction, financial insights, and response generation.

### Application Architecture

```text
             USER
              |
              v
     React + Vite Frontend
              |
              | HTTP Requests
              v
       FastAPI Backend
              |
       +------+------+
       |             |
       v             v
   Database       AI Service
   (SQLite)           |
                      v
                 AI Engine
                      |
                +-----+------+
                |            |
                v            v
             Sarvam AI   Processing
             Services     Pipeline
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
          |                |
     +----+-----+          |
     |          |          |
     v          v          |
Expense     Financial     |
Extraction   Insights     |
     |          |          |
     +----------+----------+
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
| Intent Detection | Sarvam 105B | Identifies the user's intent |
| Expense Extraction | Sarvam 105B | Extracts structured financial information |
| Financial Insights | Sarvam 105B | Generates financial insights |
| General Conversation | Sarvam 105B | Handles general conversational requests |
| Text-to-Speech | Bulbul v4 Pro | Converts generated responses into audio |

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
| AI Platform | Sarvam AI |
| Speech Recognition | Saaras v4 |
| Language Understanding | Sarvam 105B |
| Speech Generation | Bulbul v4 Pro |
| Audio Processing | SoundDevice, SciPy, WAV processing |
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
│   │
│   ├── scripts/
│   ├── services/
│   │   ├── expense_extraction.py
│   │   ├── finance_pipeline.py
│   │   ├── financial_insights.py
│   │   ├── general_conversation.py
│   │   ├── intent_detection.py
│   │   ├── speech_service.py
│   │   └── transcription_service.py
│   │
│   ├── tests/
│   ├── main.py
│   └── requirements.txt
│
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   │   ├── ai.py
│   │   │   ├── analytics.py
│   │   │   ├── budgets.py
│   │   │   └── transactions.py
│   │   │
│   │   ├── services/
│   │   │   ├── ai_service.py
│   │   │   ├── mock_ai.py
│   │   │   └── sarvam_ai.py
│   │   │
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── deps.py
│   │   ├── main.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   └── seed.py
│   │
│   ├── requirements.txt
│   └── paisabol.db
│
├── documentation/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── pages/
│   │   ├── services/
│   │   │   ├── mock/
│   │   │   ├── api.ts
│   │   │   ├── config.ts
│   │   │   └── http.ts
│   │   ├── types/
│   │   └── utils/
│   │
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

Install the following before starting:

| Requirement | Purpose |
|---|---|
| Python 3.10+ | Backend and AI engine |
| Node.js (LTS) | Frontend |
| npm | Frontend dependencies |
| Git | Clone the repository |
| Sarvam AI API Key | Live AI functionality |

You can obtain a Sarvam AI API key through the official [Sarvam AI platform](https://dashboard.sarvam.ai/).

## 2. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd PaisaBol
```

Do not download or copy another developer's virtual environment or `node_modules`. Install dependencies separately on your machine.

## 3. Configure the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the `backend` directory:

```env
DATABASE_URL=sqlite:///./paisabol.db
FRONTEND_URL=http://localhost:5173
SARVAM_API_KEY=your_sarvam_api_key
MOCK_AI=False
DEMO_USER_EMAIL=demo@paisabol.app
```

**Environment variable explanations:**

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Database connection string |
| `FRONTEND_URL` | Frontend origin permitted by backend CORS |
| `SARVAM_API_KEY` | Sarvam AI authentication key |
| `MOCK_AI` | Enables or disables mock AI responses |
| `DEMO_USER_EMAIL` | Demo user configuration |

For live Sarvam AI functionality, provide a valid API key and set `MOCK_AI=False`.

For testing without live AI integration, `MOCK_AI=True` enables the backend's mock AI implementation.

## 4. Configure the AI Engine

The AI engine contains the individual AI processing services.

Open a separate terminal:

```bash
cd PaisaBol/ai-engine
```

Create and activate a virtual environment:

```bash
python -m venv venv
```

Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install the AI engine dependencies:

```bash
pip install -r requirements.txt
```

Configure the Sarvam API key in the environment used by the AI services:

```env
SARVAM_API_KEY=your_sarvam_api_key
```

Use the same valid API key configured for the backend.

**Important:** The AI engine is integrated into the FastAPI backend through its service adapter. It is not a separate HTTP server that needs to be started alongside FastAPI.

`ai-engine/main.py` is an audio-generation test script, not the application server.

## 5. Configure the Frontend

Open another terminal:

```bash
cd PaisaBol/frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env.local` file inside the frontend directory:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_API_TIMEOUT_MS=60000
```

### Understanding the Frontend Backend URL

`VITE_API_BASE_URL` tells the frontend where the FastAPI backend is running.

For local development:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

If the backend is hosted on another server, replace this value with that server's actual API base URL.

For example:

```env
VITE_API_BASE_URL=https://your-backend-domain.com
```

Do not add `/api` to the end of the base URL. The frontend already appends the required API paths.

Restart the frontend whenever you change its environment variables.

---

# ▶️ Running the Application

PaisaBol has two application servers: the frontend development server and the FastAPI backend. The AI engine is called through the backend.

Start them in the following order.

### Terminal 1: Backend

```powershell
cd PaisaBol\backend
.\venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The backend should be available at:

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

Vite normally starts at:

```text
http://localhost:5173
```

Open the frontend in your browser.

### Terminal 3: AI Engine Tests (Optional)

To run the AI engine's intent detection tests:

```powershell
cd PaisaBol\ai-engine
.\venv\Scripts\Activate.ps1
python -m tests.test_intent
```

Run the other available tests using the same module-based approach.

---

# 🔌 First-Time Setup & Backend Connectivity

**This section is particularly important when cloning PaisaBol onto a new machine.**

A running frontend does not automatically mean the backend is running.

The frontend can operate in demo mode even when the backend is unavailable. Therefore, always verify the backend connection before assuming that live data is being used.

## Step 1: Verify the Backend

Open:

```text
http://127.0.0.1:8000/
```

Expected response:

```json
{
  "app": "PaisaBol",
  "status": "running",
  "docs": "/docs"
}
```

## Step 2: Verify Database Connectivity

Open:

```text
http://127.0.0.1:8000/health
```

Expected response when the database is connected:

```json
{
  "status": "ok",
  "database": "connected",
  "mock_ai": false
}
```

The `database` field should report `connected`.

The `mock_ai` field indicates whether mock AI processing is enabled.

## Step 3: Verify the Frontend Configuration

Check:

```text
frontend/.env.local
```

Make sure it contains the correct backend URL:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

If this URL is incorrect or empty, the frontend will not connect to the intended backend.

## Step 4: Check the Browser Network Tab

If the frontend is running but live data is not appearing:

1. Open the application.
2. Press `F12`.
3. Navigate to the Network tab.
4. Refresh the page.
5. Look for requests to the backend.
6. Check their URLs, HTTP status codes, and responses.

A successful frontend launch alone is not proof of a successful backend connection.

---

# 🌐 Backend Deployment & CORS

The backend uses FastAPI's CORS middleware to allow requests from the configured frontend origin.

The current backend configuration permits:

- The origin specified by `FRONTEND_URL`.
- `http://localhost:3000`.

Since Vite normally runs on port `5173`, the local backend configuration should use:

```env
FRONTEND_URL=http://localhost:5173
```

If your frontend is deployed, configure `FRONTEND_URL` with its actual origin.

For example:

```env
FRONTEND_URL=https://your-frontend-domain.com
```

The frontend and backend do not have to be hosted on the same machine, but the frontend must point to a reachable backend URL and the backend must allow the frontend origin.

**Remember:**

- The backend must be running or deployed.
- The frontend API URL must point to the correct backend.
- CORS must permit the frontend's origin.
- The database must be accessible to the backend.
- Sarvam API credentials must be configured for live AI processing.

---

# 🗄️ Database Configuration

PaisaBol currently uses **SQLite by default**, with SQLAlchemy handling database operations.

The default configuration is:

```env
DATABASE_URL=sqlite:///./paisabol.db
```

The database file is created relative to the backend's working directory.

When running the backend from the `backend` directory, the default database location is:

```text
backend/paisabol.db
```

The backend automatically creates the database tables during application startup.

### Using a Different Database

The backend uses SQLAlchemy, and its database connection is configurable through `DATABASE_URL`.

If you configure another database, make sure its driver is installed and the database server is accessible.

Do not assume that a database hosted by another developer is automatically available on your machine.

---

# ⚙️ Environment Variables

PaisaBol uses separate environment configurations for the frontend and backend.

| File | Location | Purpose |
|---|---|---|
| `.env` | `backend/` | Backend and database configuration |
| `.env.local` | `frontend/` | Frontend API configuration |
| `.env` | `ai-engine/` | AI engine credentials, where required by its services |

### Important Security Practices

- Never commit actual API keys.
- Never upload `.env` or `.env.local` files containing credentials.
- Keep `.env.example` files free of real secrets.
- Each developer should configure their own local environment.
- Do not share database credentials or private deployment URLs publicly.

---

# 🧰 Troubleshooting

### 1. Frontend Opens, But Backend Is Not Connected

**Possible causes:**
- Backend server is not running.
- Incorrect `VITE_API_BASE_URL`.
- Backend is hosted at a different address.
- Network or firewall restrictions.

**Solution:**

Verify the backend at:

```text
http://127.0.0.1:8000/health
```

Then verify the frontend's `.env.local` configuration.

### 2. CORS Error in Browser

**Possible cause:**

The backend does not allow the frontend's current origin.

**Solution:**

Check `FRONTEND_URL` in the backend `.env` file.

For local Vite development:

```env
FRONTEND_URL=http://localhost:5173
```

Restart the backend after changing the configuration.

### 3. Frontend Automatically Enters Demo Mode

**Possible cause:**

The frontend has no configured backend URL or cannot reach the backend.

The current frontend includes automatic demo fallback behaviour for certain connection and API errors.

**Solution:**

1. Check `VITE_API_BASE_URL`.
2. Verify that FastAPI is running.
3. Check `/health`.
4. Inspect browser Network requests.
5. Confirm that the frontend is not silently using mock data.

### 4. Database Connection Error

**Possible causes:**
- Incorrect `DATABASE_URL`.
- Database file or directory permissions.
- Missing database driver.
- Database server unavailable when using an external database.

**Solution:**

Check the backend `.env` and visit:

```text
http://127.0.0.1:8000/health
```

### 5. Sarvam AI API Errors

**Possible causes:**
- Missing API key.
- Invalid API key.
- API usage or credit limitations.
- Incorrect AI service configuration.

**Solution:**

Verify `SARVAM_API_KEY` and ensure:

```env
MOCK_AI=False
```

For mock testing, use:

```env
MOCK_AI=True
```

### 6. Python Module Import Errors

**Possible cause:**

The wrong virtual environment is active or dependencies have not been installed.

**Solution:**

Activate the appropriate virtual environment and install the corresponding requirements.

Do not reuse the virtual environment from another developer's machine.

---

# 👨‍💻 AI Engine Development

The AI engine is responsible for the core conversational and voice-processing capabilities of PaisaBol.

### Implemented Components

- Speech-to-text using Saaras v4.
- Intent detection using Sarvam 105B.
- Expense extraction from natural-language inputs.
- Financial insight generation.
- General conversation handling.
- Text-to-speech using Bulbul v4 Pro.
- Unified processing pipeline connecting the AI services.

The backend communicates with these components through an adapter layer, allowing AI processing to be integrated into the main application.

---

# 🔄 Development Status

| Component | Status |
|---|---|
| React/Vite Frontend | Implemented |
| FastAPI Backend | Implemented |
| SQLite Database Integration | Implemented |
| Speech-to-Text | Implemented and tested |
| Intent Detection | Implemented and tested |
| Expense Extraction | Implemented |
| Financial Insights | Implemented |
| General Conversation | Implemented and tested |
| Text-to-Speech | Implemented and tested |
| AI Voice-Processing Pipeline | Implemented and tested |
| Frontend–Backend API Integration | Implemented |
| Dashboard & Transaction Management | Implemented |
| Budget Management | Implemented |
| Authentication | Not yet implemented in backend |

*Note: The frontend currently includes demo-mode fallbacks. Authentication endpoints referenced by the frontend are not yet implemented in the current backend.*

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

---

## 👥 Team Members

| Name | Role & Contribution |
|---|---|
| **Mayank Srivastava** | AI Development & Integration |
| **Garv Rajput** | Frontend Development & Database |
| **Sarthak Vats** | Backend Development & Integration |

# 🎯 Our Vision

We envision a financial assistant that makes managing money as simple as having a conversation.

PaisaBol aims to reduce the friction of manual expense tracking, help users understand their financial habits, and make financial insights accessible through natural voice interactions.

By combining conversational AI, speech technologies, and financial data processing, we aim to make personal finance management smarter and more intuitive.

---

**PaisaBol — Just speak. Stay financially aware.**
