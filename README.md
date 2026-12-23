# StudyAI — AI-Powered PDF Learning Platform

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/import?s=https%3A%2F%2Fgithub.com%2FHIMAMANIKUMAR143%2FExam_Preparation&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY,SUPABASE_SERVICE_ROLE_KEY,OPENAI_API_KEY)

StudyAI is a modern SaaS platform combining interactive PDF reading, grounded AI tutoring with page citations, automatic active study-time tracking, explainable page-level progress scoring, and seamless session restoration.

## Key Features

- **HeyKivi-Inspired Landing Page (`/`)**: Always shown first for every visitor, featuring 9 independent floating UI card components with staggered entrance animations, subtle ambient float, pointer parallax, and smooth reversible scroll-linked dispersion powered by Framer Motion (`useScroll` / `useTransform`) and GSAP ScrollTrigger.
- **Global Light & Dark Theme System**: Zero-flash theme initialization, smooth crossfade transitions, system preference detection, and `localStorage` persistence across every route.
- **Authentication (`/login`, `/signup`, `/forgot-password`, `/onboarding`)**: Supabase email/password, Google OAuth, password reset, and protected route middleware.
- **Dashboard (`/dashboard`)**: Strict real-data architecture (no fake demo stats inside the authenticated dashboard), session restoration banner, drag-and-drop PDF upload modal with SHA-256 deduplication, rename/delete controls, and real Recharts weekly analytics.
- **Three-Panel PDF Learning Workspace (`/learn/[id]`)**:
  - **Left**: Page completion list, extracted Table of Contents, and full-text search.
  - **Center**: `pdfjs-dist` canvas renderer with local static worker (`/pdf.worker.min.mjs`), zoom, fullscreen, selectable text, highlights, bookmarks, manual status overrides, and active reading timer.
  - **Right**: Grounded AI tutor using pgvector semantic search (with lexical fallback), clickable source page citations, quick action chips (Explain page, Simplify, Examples, Summary, Revision notes), and interactive multiple-choice quizzes.
- **Explainable Progress Engine (`src/lib/progress/engine.ts`)**:
  - Active reading evidence: **40%**
  - AI learning interaction: **25%** (questions alone never mark a page as mastered)
  - Quiz performance (demonstrated mastery): **25%**
  - Content interaction (bookmarks/highlights/scroll): **10%**
- **Analytics (`/analytics`)**: Real weekly study time, pages studied vs. unvisited, quiz accuracy, revision recommendations, and clickable page heatmaps.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment variables:
   ```bash
   cp .env.example .env.local
   ```
   Fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` *(or legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`)*
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `OPENAI_API_KEY`
   - `OPENAI_CHAT_MODEL` (default `gpt-4o-mini`)
   - `OPENAI_EMBEDDING_MODEL` (default `text-embedding-3-small`)
   - `NEXT_PUBLIC_APP_URL`
3. Run the database migration inside your Supabase SQL Editor:
   - Paste and execute [`supabase/schema.sql`](supabase/schema.sql) (enables `pgvector`, creates all tables, RLS policies, `match_document_chunks` RPC, signup profile trigger, and private `documents` storage bucket).
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Build for production:
   ```bash
   npm run build && npm start
   ```
