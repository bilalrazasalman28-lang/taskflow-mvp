# TaskFlow MVP

A full-stack task management MVP built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase**, and **OpenRouter AI**.

## Features

- **Dashboard (`/`)**: Live KPI cards (Total, To Do, In Progress, Completed), completion progress bar, priority and status breakdowns, high-priority focus panel, recent tasks with quick status cycling, and quick task creation/editing.
- **Tasks (`/tasks`)**: Complete task management with real-time search, status and priority filters, sorting, **List** and **Board** views, create/edit modal with validation, inline status updates, and delete confirmation modal.
- **AI Assistant (`/assistant`)**: Dedicated chat interface backed by the server-side `POST /api/ai/chat` route, grounded in live workspace tasks. Shows honest configuration status when `OPENROUTER_API_KEY` is not yet configured (no fake AI responses).
- **Backend API Architecture**:
  - `GET /api/health` — Returns active storage mode (`supabase` or `local`) and OpenRouter readiness without exposing secrets.
  - `GET /api/tasks` — Lists tasks with `search`, `priority`, `status`, and `sort` query parameters.
  - `POST /api/tasks` — Validates and creates a task.
  - `GET /api/tasks/[id]` — Retrieves a single task.
  - `PATCH /api/tasks/[id]` — Validates and updates a task.
  - `DELETE /api/tasks/[id]` — Deletes a task.
  - `POST /api/ai/chat` — Sends conversation history plus live task context to OpenRouter.

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Storage Modes

- **Local MVP Fallback (default before Supabase keys are added)**: Automatically persists tasks to `.data/tasks.json` (gitignored) via the same `/api/tasks` endpoints so CRUD works immediately across refreshes and restarts.
- **Supabase Database**: Run `supabase/schema.sql` in your Supabase SQL Editor, copy `.env.example` to `.env.local`, and set:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY` (server-only; preferred) or `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## OpenRouter AI Setup

Add your server-only OpenRouter credentials to `.env.local`:

```env
OPENROUTER_API_KEY=your_openrouter_key_here
OPENROUTER_MODEL=openai/gpt-4o-mini
```

Restart `npm run dev`. Never prefix secret keys with `NEXT_PUBLIC_`.

## Project Structure

```text
taskflow-mvp/
├── .env.example
├── supabase/
│   └── schema.sql
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── ai/chat/route.ts
    │   │   ├── health/route.ts
    │   │   └── tasks/
    │   │       ├── route.ts
    │   │       └── [id]/route.ts
    │   ├── assistant/page.tsx
    │   ├── tasks/page.tsx
    │   ├── layout.tsx
    │   └── page.tsx
    ├── components/
    │   ├── assistant/
    │   ├── dashboard/
    │   ├── layout/
    │   ├── tasks/
    │   └── ui/
    ├── lib/
    │   ├── api-client.ts
    │   ├── env-status.ts
    │   ├── openrouter.ts
    │   ├── supabase.ts
    │   ├── tasks-store.ts
    │   ├── utils.ts
    │   └── validation.ts
    └── types/
        └── task.ts
```
