<div align="center">

# QuizForge.ai

**AI-Powered Dynamic Assessment & Quiz Platform**

[![Next.js](https://img.shields.io/badge/Next.js_15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Google Gemini](https://img.shields.io/badge/Gemini_2.5_Flash-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Vercel](https://img.shields.io/badge/Deploy_on_Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)

</div>

---

### Overview

**QuizForge.ai** is an intelligent full-stack quiz application that generates custom, timed multiple-choice assessments on any topic in seconds. Built with **Next.js App Router** and **Google Gemini AI**, it combines structured JSON generation with interactive game mechanics, real-time analytics, and persistent score tracking.

---

### Core Capabilities

| Feature | Description |
| :--- | :--- |
| **Dynamic AI Engine** | Uses Gemini 2.5 Flash with strict JSON Schema validation to produce accurate MCQs and instant 1-sentence explanations. |
| **Game Mechanics** | Includes a **50/50 Lifeline**, streak multipliers, synthesized Web Audio sound effects, and confetti celebrations. |
| **Timer & Shortcuts** | 20-second visual countdown bar per question with full keyboard support (`1–4` to answer, `Enter` to advance). |
| **Post-Quiz Analytics** | Calculates accuracy percentage, average response time, performance tier (`S-Tier` to `B-Grade`), and printable PDF reports. |
| **Hall of Fame** | Automatically ranks and persists top 10 player scores locally in the browser. |

---

### Tech Stack

* **Frontend:** React 19, Next.js 15 (App Router), Tailwind CSS, Lucide Icons, Canvas Confetti
* **Backend:** Next.js Route Handlers (`/api/generate-quiz`)
* **AI Integration:** `@google/genai` SDK (`gemini-2.5-flash`)

---

### Quick Deployment

1. Click **[Import Project on Vercel](https://vercel.com/new)** and select this repository.
2. Open **Project Settings → Environment Variables** and add:
   ```env
   GEMINI_API_KEY=your_google_ai_studio_api_key
