# Taskman — Next.js + Fastify

Проект разделён на две независимые части:

- `front/` — Next.js 15 App Router, TypeScript, TanStack Query, Zustand, Axios interceptors, Lucide.
- `back/` — исходный Fastify + TypeScript + Prisma backend с PostgreSQL. Backend сохранён отдельно.

## 1. Требования

- Node.js 20+
- PostgreSQL 14+

## 2. Backend

```bash
cd back
cp .env.example .env
```

Открой `.env` и укажи существующую PostgreSQL базу в `DATABASE_URL`, а также два разных случайных секрета длиной минимум 32 символа:

```env
PORT=4000
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/task_management
JWT_ACCESS_SECRET=replace-with-a-random-secret-at-least-32-characters
JWT_REFRESH_SECRET=replace-with-another-random-secret-at-least-32-characters
CORS_ORIGIN=http://localhost:3001
FRONTEND_URL=http://localhost:3001
```

Затем:

```bash
npm install
npx prisma generate
npm run prisma:migrate
npm run dev
```

Backend работает на `http://localhost:4000`; health check: `http://localhost:4000/health`.

## 3. Frontend

В другом терминале:

```bash
cd front
cp .env.example .env.local
npm install
npm run dev -- --port 3001
```

Открой `http://localhost:3001`.

## 4. Что подключено

- Регистрация: `POST /api/v1/auth/register`.
- Вход: `POST /api/v1/auth/login`.
- Получение профиля: `GET /api/v1/auth/me`.
- Обновление access token через refresh endpoint в Axios response interceptor.
- Реальные workspaces, projects, project states и issues через backend.
- Создание workspace, создание project, создание issue, изменение статуса и удаление issue.
- TanStack Query для загрузки данных и обновления кэша; Zustand для текущего пользователя.

## 5. Важно

`.env` и `.env.local` не включены в архив. Создай их по примерам и не публикуй секреты. Для первого запуска зарегистрируй аккаунт, создай workspace, затем project. При создании проекта backend автоматически создаёт стандартные статусы.

Не все дополнительные backend-модули (уведомления, циклы, модули, комментарии, вложения, приглашения и расширенное управление участниками) пока выведены в интерфейс. Их API-маршруты сохранены в `back/`.
