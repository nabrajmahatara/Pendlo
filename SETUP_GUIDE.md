# Pendlo Setup Guide

Follow these steps to run **Pendlo** locally.

## 1. Prerequisites
- **Node.js** v20+ (`node -v`)
- **MongoDB** (Local MongoDB Community Server or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)
- **Gmail Account** (optional, for email notifications via App Password)

## 2. Install Dependencies
From the root directory:
```bash
npm run install:backend
npm run install:frontend
```

## 3. Configure Backend Environment (`pendlo-backend/.env`)
Copy `pendlo-backend/.env.example` to `pendlo-backend/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/pendlo
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_URL=http://localhost:5173

# Gmail SMTP (16-char App Password from Google Account > Security > App Passwords)
GMAIL_USER=yourname@gmail.com
GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx

# Web Push VAPID Keys (generate with: npx web-push generate-vapid-keys)
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:yourname@gmail.com
```

### Generating VAPID Keys
```bash
cd pendlo-backend
npx web-push generate-vapid-keys
```
Copy the Public Key into both `pendlo-backend/.env` (`VAPID_PUBLIC_KEY`) and `pendlo-frontend/.env` (`VITE_VAPID_PUBLIC_KEY`).

### Setting Up Gmail App Password
1. Enable **2-Step Verification** on your Google Account.
2. Go to **Google Account → Security → App passwords**.
3. Create an app password for **Mail** and paste the 16-character password into `GMAIL_APP_PASSWORD`.

## 4. Run Development Servers
In two terminals:
```bash
# Terminal 1 (Backend)
npm run dev:backend

# Terminal 2 (Frontend)
npm run dev:frontend
```

Open `http://localhost:5173`.

---

## 5. Deploying to Production (Render + Vercel)

### A. Backend on Render (`pendlo-backend`)
1. Go to [Render Dashboard](https://dashboard.render.com/) → **New +** → **Web Service** (or **Blueprint** using `render.yaml`).
2. Connect `https://github.com/nabrajmahatara/Pendlo.git`.
3. Set:
   - **Root Directory:** `pendlo-backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Add **Environment Variables**:
   - `MONGODB_URI` — your MongoDB Atlas URI
   - `JWT_SECRET` — a strong random secret
   - `CLIENT_URL` — your Vercel URL (e.g. `https://pendlo.vercel.app`, comma-separated if multiple)
   - `GMAIL_USER` — your Gmail address
   - `GMAIL_APP_PASSWORD` — your 16-char Gmail App Password
   - `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`
5. Deploy and copy your Render URL (e.g. `https://pendlo-backend.onrender.com`).

### B. Frontend on Vercel (`pendlo-frontend`)
1. Go to [Vercel Dashboard](https://vercel.com/new) → import `nabrajmahatara/Pendlo`.
2. Set **Root Directory** to `pendlo-frontend` (Framework Preset: **Vite**).
3. Add **Environment Variables**:
   - `VITE_API_URL` — your Render backend URL (`https://pendlo-backend.onrender.com`)
   - `VITE_VAPID_PUBLIC_KEY` — same `VAPID_PUBLIC_KEY` as backend
4. Deploy! Then copy your live Vercel URL back into Render's `CLIENT_URL` variable so CORS & Socket.io allow it.
