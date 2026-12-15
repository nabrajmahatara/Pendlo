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
