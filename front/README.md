# Taskman — Task Management

A Plane-inspired project management frontend built with Next.js 15, TypeScript, TanStack Query, Zustand, Axios and Lucide React.

## Start the project

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## What's included

- Responsive workspace layout with sidebar and project navigation
- Board view with Backlog, Todo, In Progress and Done columns
- List and Activity views
- Create, inspect, move and delete issues
- Search and priority filtering
- Zustand state persisted in the browser, so demo changes survive refresh
- TanStack Query provider
- Axios client with JWT bearer-token request interceptor

## Connect your API

Set `NEXT_PUBLIC_API_URL` in `.env.local` to the base URL of your backend. The supplied API specification describes JWT auth and routes under `/auth` and `/workspaces/{workspaceSlug}/projects/{projectId}/issues/`.

The current screen starts with local demo tasks so it can be demonstrated without a running backend. The API client is ready for endpoint integration; the demo data is not represented as data fetched from your server.
