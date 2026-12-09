# PulseWorks AI — Backend

Express, MongoDB (Mongoose), and Socket.IO backend for the PulseWorks AI task collaboration application.

## Requirements
- Node.js 20+ and npm
- MongoDB Atlas cluster or local MongoDB instance

## Setup

```bash
npm install
```

Create a `.env` file in `backend/` with the following variables:

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | Port for the HTTP and Socket.IO server |
| `MONGO_URI` | Yes | — | MongoDB connection string (Atlas `mongodb+srv://...` or local `mongodb://127.0.0.1:27017/pulseworks_ai`) |
| `JWT_SECRET` | Yes | — | Secret used to sign and verify JWT session cookies |
| `CLIENT_URL` | No | `http://localhost:5173` | Allowed CORS origin for the frontend |
| `COOKIE_SECURE` | No | `false` | Set `"true"` in production over HTTPS |
| `GEMINI_API_KEY` | Optional | — | Google Gemini API key for task summarization (`/api/ai/summarize/:taskId`) |
| `CLOUDINARY_CLOUD_NAME` | Optional | — | Cloudinary cloud name for file uploads (`/api/uploads`) |
| `CLOUDINARY_API_KEY` | Optional | — | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Optional | — | Cloudinary API secret |

## Scripts

- `npm run dev` — Start the API in watch mode with `nodemon src/server.js`
- `npm start` — Start the API with `node src/server.js`

## API Endpoints

- `GET /api/health` — Health check (`{ "status": "ok" }`)
- `/api/auth` — Register, login, logout, current user (`/me`)
- `/api/tasks` — Task CRUD and task status stats
- `/api/users` — Profile and admin user management
- `/api/ai` — Gemini task summarization
- `/api/uploads` — Cloudinary PNG/JPG/PDF attachment uploads (max 5 MB)
- `/api/collaboration` — Team chat messages and notifications

Real-time events (`presence`, `tasks:changed`, `chat:message`) are emitted via Socket.IO using JWT cookie authentication.

## Folder Structure

```text
backend/
  src/
    config/       Database and Cloudinary configuration
    middleware/   JWT auth guard and error handlers
    models/       Mongoose schemas (User, Task, Message, Notification)
    routes/       Express route handlers
    utils/        Winston logger (console + logs/app.log)
    server.js     App, middleware, Socket.IO, and server entry point
```
