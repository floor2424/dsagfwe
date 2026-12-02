# AuraChat — Ad-Funded AI Chat Web App for FreeLLMAPI

A consumer-ready **Ad-Funded AI Chat** web application built for **[tashfeenahmed/freellmapi](https://github.com/tashfeenahmed/freellmapi)** — designed from the ground up so **you never need a paid server**.

## ✨ Features

- **Chat Workspace UI**
  - Left sidebar with `+ New Chat`, `All Chats`, `Favorites`, `Archived`, and date-grouped conversation history (`Today`, `Yesterday`, `Earlier`)
  - Token-metered real model selector cards (live out-of-the-box with **Nemotron 3.5 Super VL**, **Nemotron 3 Nano 30B**, **ERNIE 5.5 Flash**, and **Nemotron 3.5 Lightning**, and dynamically updates to **Llama 3.3 70B Versatile**, **Qwen3 32B**, **Kimi K2 Instruct**, **Gemini 2.5 Flash**, **Gemma 3 27B IT**, or any ready model from your FreeLLMAPI `/v1/models` catalog)
  - Real-time SSE token streaming, Markdown + syntax code blocks with 1-click Copy, Regenerate, plus **File (`.py`, `.ts`, `.csv`, `.json`, `.md`)** and **Vision Image** attachments
- **Ad-Funded Landing Page**
  - Full marketing hero (*"Use powerful AI models for free with ads"*) with 3-step visual flow (`Watch Ads or Take Surveys` → `Earn Tokens` → `Chat with Powerful AI Models`) and 4-pillar value bar
- **Interactive "Earn Tokens" Center**
  - **Watch Ads**: Rewarded video player with tab-visibility countdown protection & instant token crediting
  - **Take Surveys**: Built-in 3-step pulse surveys + plug-and-play adapter hooks (`src/services/adRewards.ts`) for **CPX Research** and **BitLabs**
  - **Daily Streaks & Promo Codes**: Daily check-in streaks, promo codes (`FREELLM100`, `WELCOME50`), and live token ledger
- **Zero-Paid-Server Architecture**
  - **1-Click Free Hosting on Vercel / Cloudflare Pages**: `api/chat.ts` and `api/status.ts` run on Vercel's free Edge runtime, keeping your upstream keys hidden from browser DevTools.
  - **Connects to `freellmapi` OR Built-in Free Provider Pool**: Point `FREELLMAPI_BASE_URL` + `FREELLMAPI_API_KEY` at a FreeLLMAPI instance (including our free Hugging Face Docker Space template in `deploy/huggingface-freellmapi/Dockerfile`), **or** paste free-tier keys (`GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `CEREBRAS_API_KEY`, `MISTRAL_API_KEY`) directly into Vercel env vars for serverless multi-provider failover.
  - **Zero-Server Accounts**: Instant Sign Up (+250 bonus tokens), Sign In, Guest sessions, JSON portable backup/restore, plus optional **Supabase Free Tier** cross-device sync (`deploy/supabase-schema.sql`).

## 🚀 Quick Start (Local)

```bash
npm install
npm run dev
```

## ☁️ Deploy for $0/month (No Paid Server Required)

1. Push this repository to GitHub and import it on **[Vercel](https://vercel.com/new)** (Free Hobby Plan).
2. In Vercel **Settings → Environment Variables**, either:
   - Add free keys directly (`GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `CEREBRAS_API_KEY`), **or**
   - Deploy `deploy/huggingface-freellmapi/Dockerfile` to a free **[Hugging Face Docker Space](https://huggingface.co/new-space)** and set `FREELLMAPI_BASE_URL` + `FREELLMAPI_API_KEY`.
