# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**UIGen** — an AI-powered React component generator with live preview. Users describe components in chat; Claude generates JSX/TSX files into a virtual file system; a sandboxed iframe renders them in real-time.

## Commands

```bash
npm run setup          # Initial setup: install deps + Prisma generate + migrate
npm run dev            # Dev server with Turbopack (requires NODE_OPTIONS workaround)
npm run build          # Production build
npm run lint           # ESLint
npm run test           # Vitest (all tests)
npx vitest run <file>  # Run a single test file
npm run db:reset       # Reset database (destructive)
```

## Environment

Copy `.env` and set:
- `ANTHROPIC_API_KEY` — optional; without it, a `MockLanguageModel` is used that returns static component code
- `JWT_SECRET` — optional; falls back to `"development-secret-key"` in dev

## Architecture

### Core Data Flow

1. User sends chat message → `POST /api/chat` (`src/app/api/chat/route.ts`)
2. Server reconstructs `VirtualFileSystem` from serialized `files` in request body
3. Vercel AI SDK streams `streamText` with two tools: `str_replace_editor` and `file_manager`
4. Client processes streamed tool calls via `FileSystemContext.handleToolCall`
5. `PreviewFrame` detects `refreshTrigger` changes, calls `createImportMap()` + `createPreviewHTML()`, sets `iframe.srcdoc`

### Virtual File System (`src/lib/file-system.ts`)

All generated code lives in memory — nothing is written to disk. `VirtualFileSystem` is a tree of `FileNode` objects (files/directories). It supports CRUD, rename, serialize/deserialize. The `serialize()` method converts to a plain object for JSON storage in the DB (`Project.data` column).

### Preview Pipeline (`src/lib/transform/jsx-transformer.ts`)

- `transformJSX()` — compiles JSX/TSX to JS via `@babel/standalone` in the browser
- `createImportMap()` — builds an ES module import map; maps React to `esm.sh`, maps `@/` aliases, creates blob URLs for each file, generates placeholder modules for missing imports, and resolves third-party packages via `https://esm.sh/<pkg>`
- `createPreviewHTML()` — produces full HTML with the import map, Tailwind CDN, and an error boundary

### AI Tools

Both tools operate on the server-side `VirtualFileSystem` instance and return string results to the AI:
- **`str_replace_editor`** (`src/lib/tools/str-replace.ts`) — supports `view`, `create`, `str_replace`, `insert` commands
- **`file_manager`** (`src/lib/tools/file-manager.ts`) — supports `rename`, `delete` commands

### State Management

Two React contexts:
- **`FileSystemContext`** (`src/lib/contexts/file-system-context.tsx`) — wraps `VirtualFileSystem`, exposes CRUD + `handleToolCall` for processing streamed tool calls
- **`ChatContext`** (`src/lib/contexts/chat-context.tsx`) — manages Vercel AI SDK `useChat` hook, project persistence, message history

### Auth

JWT-based auth via `jose` stored in an httpOnly cookie (`auth-token`). `src/lib/auth.ts` is server-only. Anonymous users can use the app without signing in; projects are only persisted for authenticated users.

### Database

Prisma with SQLite (`prisma/dev.db`). Two models:
- `User` — email + bcrypt password
- `Project` — `messages` (JSON array of chat messages) + `data` (serialized VFS)

Prisma client is generated to `src/generated/prisma/`.

### AI Provider

`src/lib/provider.ts` exports `getLanguageModel()`:
- With `ANTHROPIC_API_KEY`: uses `claude-haiku-4-5` via `@ai-sdk/anthropic`
- Without: returns `MockLanguageModel` that generates static counter/form/card components

### Node Compatibility

`node-compat.cjs` is required via `NODE_OPTIONS` to polyfill Node.js APIs needed by Next.js with Turbopack. The `maxDuration = 120` export on the chat route sets the Vercel serverless timeout.

## Key File Locations

| Purpose | Path |
|---|---|
| Chat API route | `src/app/api/chat/route.ts` |
| Virtual file system | `src/lib/file-system.ts` |
| JSX transform + preview HTML | `src/lib/transform/jsx-transformer.ts` |
| AI provider (real + mock) | `src/lib/provider.ts` |
| System prompt | `src/lib/prompts/generation.tsx` |
| File system context | `src/lib/contexts/file-system-context.tsx` |
| Chat context | `src/lib/contexts/chat-context.tsx` |
| Preview iframe | `src/components/preview/PreviewFrame.tsx` |
| Auth utilities | `src/lib/auth.ts` |
| Prisma schema | `prisma/schema.prisma` |
