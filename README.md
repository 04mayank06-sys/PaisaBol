# PaisaBol 💸🎙️
### Your Voice-Powered Personal Finance Assistant

**Built for the Sarvam Year-End Hackathon**

PaisaBol is an AI-powered, voice-based personal finance assistant designed to simplify everyday financial management through natural conversations.

Instead of manually entering transactions or navigating complicated financial dashboards, users can interact with PaisaBol using their voice to record expenses, understand spending patterns, and receive personalized financial insights.

Powered by Sarvam AI's speech and language technologies, PaisaBol aims to make personal finance more accessible, intuitive, and conversational.

---

## ✨ Key Features

The platform is being developed around the following capabilities:

- **Voice-Based Interaction** — Interact with the financial assistant through natural speech.
- **Smart Expense Tracking** — Extract transaction details such as amount, category, description, and transaction type from everyday conversations.
- **AI Intent Detection** — Understand user requests and route them to the appropriate processing pipeline.
- **Financial Insights** — Generate insights into spending habits and financial activities.
- **Income & Expense Management** — Support tracking and categorization of financial transactions.
- **Conversational Financial Assistant** — Allow users to ask questions about their financial data.
- **Text-to-Speech Responses** — Deliver AI-generated responses through natural-sounding audio.

*Note: These represent the overall project capabilities. Individual components are at different stages of development and integration.*

---

## 🧠 AI Architecture

PaisaBol uses a voice-processing pipeline that combines speech recognition, intent detection, financial processing, and speech generation.

```text
          User Voice Input
                 |
                 v
           Speech-to-Text
            (Sarvam AI)
                 |
                 v
          Intent Detection
           (Sarvam 105B)
                 |
                 v
        Intent-Based Routing
                 |
          +------+------+
          |             |
          v             v
    Finance Pipeline   General
          |           Conversation
          v             |
    Expense Extraction |
    Financial Insights |
          |             |
          +------+------+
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
| Intent Detection | Sarvam 105B | Understands user intent and determines the appropriate processing path |
| Text-to-Speech | Bulbul v4 Pro | Converts generated responses into audio |

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Programming Language | Python |
| AI Platform | Sarvam AI |
| Speech Recognition | Saaras v4 |
| Language Understanding | Sarvam 105B |
| Speech Generation | Bulbul v4 Pro |
| Backend Development | FastAPI |
| Data Validation | Pydantic |
| Audio Processing | SoundDevice, WAV processing |

---

## 👨‍💻 AI Engine Development

My contribution to PaisaBol focuses on developing the AI and voice-processing capabilities.

### Work Completed / Implemented

- Integrated Sarvam AI services for speech and language processing.
- Developed speech-to-text functionality using Saaras v4.
- Implemented intent detection using Sarvam 105B.
- Developed expense extraction from natural-language inputs.
- Implemented financial insight generation based on transaction data.
- Integrated text-to-speech using Bulbul v4 Pro.
- Developed and tested the voice-processing pipeline connecting these services.

The AI components are being developed independently and are progressively being integrated with the broader application.

---

## 🔄 Development Status

PaisaBol is currently under active collaborative development as part of the Sarvam Year-End Hackathon.

| Component | Development Status |
|---|---|
| Speech-to-Text | Implemented and tested |
| Intent Detection | Implemented and tested |
| Expense Extraction | Implemented |
| Financial Insights | Implemented |
| Text-to-Speech | Implemented and tested |
| AI Voice-Processing Pipeline | Implemented and tested |
| Overall Backend Integration | In Progress |
| Frontend Integration | In Progress |
| Complete Application Integration | In Progress |

Individual components are being developed by different team members. Features and integrations will continue to evolve as development progresses.

---

## 🏆 Project Information

| Detail | Description |
|---|---|
| Project Name | PaisaBol |
| Event | Sarvam Year-End Hackathon |
| Domain | Artificial Intelligence / FinTech |
| Core Focus | Voice-powered personal finance management |
| AI Platform | Sarvam AI |
| Development Type | Collaborative Team Project |
| Status | Under Development |

---

## 🎯 Our Vision

We envision a financial assistant that makes managing money as simple as having a conversation.

PaisaBol aims to reduce the friction of manual expense tracking, help users understand their financial habits, and make financial insights accessible through natural voice interactions.

By combining conversational AI, speech technologies, and financial data processing, we aim to make personal finance management smarter and more intuitive.

---

**PaisaBol — Just speak. Stay financially aware.**
