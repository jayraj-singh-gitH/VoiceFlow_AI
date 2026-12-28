# Voiceflow AI

An intelligent voice-driven smart task manager and personal journal built on the MERN stack.

## Project Structure

```
Voiceflow AI/
├── backend/                 # Node.js + Express REST API (ES Modules)
│   ├── server.js            # Entry point & graceful shutdown
│   ├── .env.example
│   └── src/
│       ├── app.js           # Express app, security headers, CORS, routes
│       ├── config/          # Environment and MongoDB connection setup
│       ├── controllers/     # Request handlers
│       ├── middleware/      # 404 & centralized error handling
│       ├── models/          # Mongoose schemas (Phase 2+)
│       ├── routes/          # Express route definitions
│       ├── services/        # Business logic & AI integrations (Phase 2+)
│       └── utils/           # Response helpers & shared utilities
├── frontend/                # React + Vite + Tailwind CSS
│   ├── .env.example
│   ├── vite.config.js       # Dev server & /api proxy
│   └── src/
│       ├── components/      # Reusable UI components
│       ├── context/         # React contexts (Auth, etc.)
│       ├── hooks/           # Custom hooks
│       ├── layouts/         # Page shells
│       ├── pages/           # Route pages
│       ├── services/        # Axios API client
│       └── utils/
├── .env.example             # Overview of all environment variables
└── .gitignore
```

## Prerequisites

- Node.js `>= 20`
- npm `>= 10`
- MongoDB Atlas cluster (required starting Phase 2)

## Local Setup

1. **Install dependencies**

   ```powershell
   cd backend
   npm install

   cd ..\frontend
   npm install
   ```

2. **Configure environment variables**

   ```powershell
   copy backend\.env.example backend\.env
   copy frontend\.env.example frontend\.env
   ```

   Fill in `MONGODB_URI` and `JWT_SECRET` in `backend/.env` when moving to Phase 2. AI provider keys are only needed in Phase 5+.

3. **Run development servers**

   In terminal 1 (backend — `http://localhost:5000`):
   ```powershell
   cd backend
   npm run dev
   ```

   In terminal 2 (frontend — `http://localhost:5173`):
   ```powershell
   cd frontend
   npm run dev
   ```

4. **Verify Phase 1**
   - Backend health check: `GET http://localhost:5000/api/health`
   - Frontend: `http://localhost:5173` (displays live backend and database status)

## Deployment Plan

- **Database:** MongoDB Atlas
- **Backend:** Render (root directory `backend`, build `npm install`, start `npm start`)
- **Frontend:** Vercel (root directory `frontend`, build `npm run build`, output `dist`)

Set `CORS_ORIGIN` on Render to your deployed Vercel URL, and `VITE_API_BASE_URL` on Vercel to `https://<your-render-service>.onrender.com/api`.
