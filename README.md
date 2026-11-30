# 🧠 QuizForge.ai — AI-Powered Dynamic Quiz Platform

An intelligent, full-stack quiz application built with **Next.js**, **Tailwind CSS**, and **Google Gemini AI**. Generate custom, timed multiple-choice quizzes on any topic in seconds with instant AI explanations, keyboard navigation, performance analytics, and a persistent Hall of Fame leaderboard.

## ✨ Key Features
- **Dynamic AI Quiz Generation:** Uses Gemini 2.5 Flash with Structured JSON Schema outputs for reliable MCQs.
- **Customizable Difficulty & Length:** Choose between Easy, Medium, or Hard across 5, 10, or 15 questions.
- **Live Countdown & Keyboard Controls:** 20-second visual timer per question with `1–4` hotkeys and `Enter` navigation.
- **Post-Quiz Analytics:** Tracks accuracy percentage, average response speed, tier ranking (`S-Tier` to `B-Grade`), and shareable scorecards.
- **Local Leaderboard:** Saves top 10 performances automatically in browser storage.

## 🛠️ Tech Stack
- **Framework:** Next.js 15 (App Router)
- **Styling:** Tailwind CSS & Lucide Icons
- **AI Engine:** Google GenAI SDK (`@google/genai`)

## 🚀 Deployment
1. Import this repository into [Vercel](https://vercel.com).
2. Add `GEMINI_API_KEY` in **Project Settings → Environment Variables**.
3. Click **Deploy**.
