# 🚀 LaunchPadAI — SOEN341 Web App

> **One platform. Every step of your job search.**

LaunchPadAI is a full-stack web platform that centralizes resume management, job discovery, application tracking, and AI-powered career tools so job seekers can focus on landing the role — not juggling spreadsheets.

---

## 👥 Team Members

| Name | Student ID |
|---|---|
| Sudhansu Mohanty | 40292289 |
| Cheyma Abidi | 40340971 |
| Othmane Balmouddane | 40284183 |
| Fatmagul Dedek | 40340486 |
| Ahcene Chouyoukh | 40278160 |

---

## 🎯 Identified Problem

Job seekers must find postings scattered across dozens of platforms, each with its own application format. Once they apply, tracking statuses, deadlines, and follow-ups becomes its own full-time job — information ends up buried across tabs, emails, and spreadsheets. On top of this, it is increasingly hard to get hired without existing connections inside a company, and most platforms offer no way to build them before applying.

---

## 💡 Proposed Solution

LaunchPadAI merges **resume management**, **job discovery**, **application tracking**, and **AI-driven career coaching** into a single platform. Users get a centralized view of their entire job search, reducing cognitive load and missed deadlines. Our original **Networking** feature lets job seekers find contacts at the same company as a posting, so they can reach out and build a relationship before submitting an application. Our **AI Resume Scanner** provides an ATS-style score with actionable feedback, and **Job Match Recommendations** automatically surface the postings that best fit a candidate's skills.

---

## ✨ Core Features

### 🤖 AI Resume Scanner (Feature 4)
Upload a PDF resume and receive an instant ATS-style score (0–100) broken down across six categories — skills match, experience, education, formatting, keywords, and overall impact. The AI engine extracts text via a FastAPI backend, calls a large language model (Groq API), and returns structured feedback with concrete wording suggestions for both strengths and weaknesses.

### 💼 Job Match Recommendations (Feature 5)
After uploading a resume, the platform computes a skill-based match score against live job postings, persists the results in Supabase, and lets users filter by match quality (Strong ≥60%, Moderate 30–59%, Any). Results survive page refreshes without re-uploading.

### 🔍 Job Search & Discovery
Search and filter job postings by keyword, location, and salary range. Results load incrementally (pagination) to handle large datasets without timeouts. Recruiters have a dedicated portal to post and manage listings.

### 📋 Application Tracker
Track every application in one place — status, deadlines, and resume snapshots. View the exact PDF submitted for each role via time-limited signed URLs. A progress bar on the profile page shows how complete a candidate's profile is.

### 🤝 Networking
Find contacts who work at the same company as a job posting and reach out before applying — giving candidates a human edge over the competition.

### 👤 Profile & Authentication
Secure sign-up and login via Supabase Auth. Users manage contact info, skills, experience, and education, with a completeness indicator showing exactly what is missing.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────┐
│          Browser (Next.js 14)           │
│  Static export · Tailwind · Three.js    │
│  Deployed on Vercel / GitHub Pages      │
└──────────────┬──────────────────────────┘
               │  HTTPS
       ┌───────┴────────┐
       │                │
┌──────▼──────┐  ┌──────▼──────────────────┐
│  Supabase   │  │  FastAPI Backend (Python)│
│  ─────────  │  │  ───────────────────     │
│  Auth       │  │  POST /resume/extract    │
│  PostgreSQL │  │  · PDF text extraction   │
│  Storage    │  │  · Groq LLM API call     │
│  RLS        │  │  · Score JSON response   │
│  Edge Fns   │  └──────────────────────────┘
│  (Deno)     │             │
└─────────────┘        ┌────▼────┐
                        │  Groq  │
                        │  LLM   │
                        └────────┘
```

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 14, React, TypeScript (strict), Tailwind CSS v4, Three.js, Motion (Framer Motion) |
| **Auth & Database** | Supabase (PostgreSQL, Row-Level Security, Supabase Auth) |
| **File Storage** | Supabase Storage Buckets (private `resumes` bucket, signed URLs) |
| **Edge Functions** | Supabase Edge Functions (Deno/TypeScript) — `analyze-resume` |
| **AI Backend** | FastAPI (Python), PyMuPDF / pdfplumber for text extraction |
| **LLM** | Groq API (`openai/gpt-oss-20b`) |
| **CI/CD** | GitHub Actions (lint → type-check → Vitest → pytest → build) |
| **Deployment** | Vercel (frontend), Railway / Render (FastAPI backend) |

---

## 🛠️ Local Setup & Installation

### Prerequisites
- Node.js v20+
- npm or pnpm
- Python 3.11+
- A Supabase project (free tier works)
- A Groq API key (free at console.groq.com)

### 1. Clone the repository
```bash
git clone https://github.com/sudhansu-mohanty/SOEN341-launchpadai.git
cd SOEN341-launchpadai
```

### 2. Install frontend dependencies
```bash
cd frontend
npm install
```

### 3. Configure environment variables
Create `frontend/.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
```

### 4. Start the frontend
```bash
npm run dev
# → http://localhost:3000
```

### 5. Start the FastAPI backend
```bash
cd backend
pip install -r requirements.txt
GROQ_API_KEY=your_groq_key uvicorn main:app --reload
# → http://localhost:8000
```

---

## 🧪 Running Tests

```bash
# Frontend unit tests (Vitest)
cd frontend && npm run test

# Backend unit tests (Pytest)
cd backend && pytest

# Type-check
cd frontend && npm run type-check
```

---

## 📁 Project Structure

```
SOEN341-launchpadai/
├── frontend/               # Next.js 14 app
│   └── src/app/
│       ├── dashboard/      # Application tracker, resume manager
│       ├── find-jobs/      # Job search & discovery
│       ├── network/        # Networking feature
│       ├── profile/        # User profile
│       ├── recruiter/      # Recruiter portal
│       └── score/          # AI resume scorer & job matches
├── backend/                # FastAPI resume scoring service
│   ├── main.py
│   ├── services/           # pdf_extractor, groq_client
│   └── prompts/            # resume_analysis prompt builder
├── supabase/
│   └── functions/          # Deno edge functions (analyze-resume)
├── AI_Log/                 # Per-member AI usage logs (course requirement)
├── docs/                   # Sprint task lists, AI validation docs
└── meeting_minutes/        # Sprint meeting notes
```

---

## 🔄 CI/CD Pipeline

Every pull request targeting `main` runs:
1. **ESLint + TypeScript** type-check
2. **Vitest** unit tests (with coverage gate)
3. **Pytest** for the FastAPI backend
4. **`next build`** static export verification

Branch protection requires a green CI run and at least one peer-review approval before merging. No direct pushes to `main`.

---

## 📜 License

This project was developed as part of **SOEN341 — Software Process** at Concordia University, Montreal.
