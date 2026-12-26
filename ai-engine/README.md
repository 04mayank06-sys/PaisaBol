# PaisaBol – AI-Powered Voice-Based Personal Finance Assistant

## Overview

PaisaBol is an AI-powered personal finance assistant that allows users to interact with their financial information through natural voice conversations.

The AI engine processes spoken input, identifies user intent, extracts financial transactions, analyses spending patterns and generates spoken responses.

It supports Hindi, English and Hinglish input.

## Features

- **Speech-to-Text:** Converts user speech into text using Sarvam Saaras v4.
- **Intent Detection:** Identifies whether the user wants to record an expense, ask a financial question or have a general conversation.
- **Expense Extraction:** Extracts structured financial transactions using Sarvam 105B.
- **Multiple Transaction Extraction:** Supports multiple expenses in a single sentence.
- **Financial Insights:** Analyses spending patterns, category-wise expenditure and monthly budgets.
- **Text-to-Speech:** Generates spoken responses using Sarvam Bulbul v4 Pro.
- **Unified Voice Pipeline:** Coordinates the different AI services based on detected user intent.
- **Live Microphone Input:** Supports microphone recording through the recording script.

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Core development |
| Sarvam Saaras v4 | Speech-to-Text |
| Sarvam 105B | Intent detection, expense extraction and financial insights |
| Sarvam Bulbul v4 Pro | Text-to-Speech |
| Pydantic | Transaction data validation |
| python-dotenv | Environment variable management |
| SoundDevice | Microphone recording |
| SciPy | Audio file handling |

## Project Structure

```text
PaisaBol/
│
└── ai-engine/
    │
    ├── audio/
    │   ├── input/
    │   └── output/
    │
    ├── scripts/
    │   └── record_audio.py
    │
    ├── services/
    │   ├── expense_extraction.py
    │   ├── finance_pipeline.py
    │   ├── financial_insights.py
    │   ├── intent_detection.py
    │   ├── speech_service.py
    │   └── transcription_service.py
    │
    ├── tests/
    │   ├── __init__.py
    │   ├── test_expense.py
    │   ├── test_financial_question.py
    │   ├── test_insights.py
    │   ├── test_intent.py
    │   ├── test_pipeline.py
    │   ├── test_transcription.py
    │   ├── test_unified_pipeline.py
    │   └── test_voice_financial_question.py
    │
    ├── .gitignore
    ├── main.py
    ├── requirements.txt
    └── README.md
```

**Note:** The `.env` file and virtual environment (`venv/`) are kept locally and excluded from GitHub for security and portability. Audio recordings and generated WAV files are also excluded from version control.

## Installation and Setup

### 1. Clone the repository

```bash
git clone <repository-url>
cd PaisaBol/ai-engine
```

Replace `<repository-url>` with the URL of the main PaisaBol GitHub repository.

### 2. Create a virtual environment

```bash
python -m venv venv
```

### 3. Activate the virtual environment

Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

### 4. Install dependencies

```bash
pip install -r requirements.txt
```

### 5. Configure the API key

Create a `.env` file in the `ai-engine` project root.

Add:

```env
SARVAM_API_KEY=your_sarvam_api_key
```

Replace the placeholder with your actual Sarvam API key.

Never commit the actual `.env` file to GitHub.

## Running the Application

### Test Text-to-Speech

```bash
python main.py
```

### Run individual tests

```bash
python -m tests.test_transcription
python -m tests.test_expense
python -m tests.test_intent
python -m tests.test_insights
python -m tests.test_financial_question
python -m tests.test_pipeline
python -m tests.test_voice_financial_question
python -m tests.test_unified_pipeline
```

### Run live microphone input

```bash
python -m scripts.record_audio
```

The recording script captures microphone input and passes the resulting audio file to the unified AI pipeline.

## AI Processing Architecture

```text
             USER VOICE INPUT
                    |
                    v
              SPEECH-TO-TEXT
              Sarvam Saaras v4
                    |
                    v
              INTENT DETECTION
                Sarvam 105B
                    |
          +---------+---------+
          |         |         |
          v         v         v
       EXPENSE   FINANCIAL   GENERAL
       RECORDING QUESTION   CONVERSATION
          |         |         |
          v         v         v
       EXPENSE   FINANCIAL   GENERAL
      EXTRACTION  INSIGHTS   RESPONSE
          |         |         |
          +---------+---------+
                    |
                    v
              TEXT-TO-SPEECH
             Bulbul v4 Pro
                    |
                    v
              AUDIO RESPONSE
```

## Backend Integration

The main integration function is:

```python
from services.finance_pipeline import process_user_voice

result = process_user_voice(
    audio_path=audio_path,
    transactions=user_transactions,
    monthly_budget=user_monthly_budget
)
```

### Input Parameters

| Parameter | Type | Description |
|---|---|---|
| audio_path | str | Path to the user's recorded audio |
| transactions | list | User's financial transaction history |
| monthly_budget | float | User's monthly budget |

### Supported Intents

1. `expense_recording`
2. `financial_question`
3. `general_conversation`
4. `unclear`

### Backend Responsibilities

The AI engine handles voice processing, intent detection, transaction extraction and financial insights.

The backend is responsible for:

- User authentication.
- Database management.
- Transaction storage.
- Retrieving actual user transactions.
- Managing monthly budgets.
- Providing financial information to the AI engine.
- Delivering generated audio responses to the frontend.

**Important:** Expense extraction does not automatically save transactions to the database. The backend must persist the returned structured transaction data.

## Output Audio

Generated audio files are saved inside:

```text
audio/output/
```

The AI pipeline returns the generated audio file path.

The backend must make the audio accessible to the frontend through an appropriate file-serving or audio-response mechanism.

## Environment Variables

The application requires:

```env
SARVAM_API_KEY=
```

Keep API credentials private.

## Testing Status

The following components have been individually tested:

- Speech-to-Text.
- Intent Detection.
- Expense Extraction.
- Financial Insights.
- Text-to-Speech.
- Financial Question Pipeline.
- Voice Financial Question Pipeline.
- Unified Voice Pipeline.
- Live Microphone Integration.

## Current Development Status

The core AI engine has been implemented and tested using sample financial data.

Integration with the actual backend database and frontend remains a separate integration task.

## Project Scope

This repository contains the AI engine and its supporting voice-processing services for PaisaBol.
