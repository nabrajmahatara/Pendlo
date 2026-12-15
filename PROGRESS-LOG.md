# Project Progress Log & Master Blueprint

> **Status:** Core MERN App Built & Verified — Pushed to GitHub (`main`)  
> **Tech Stack:** MongoDB · Express.js · React (Vite) · Node.js (MERN) + Socket.io + Web Push + Nodemailer (Gmail)  
> **Last Updated:** 2026-12-15

---

## 1. App Identity: Name & Domain Suggestions

Goal: A unique, memorable, modern name that hasn't been overused, reflecting **pending work, day countdowns, reminders, and working together with teammates**.

| Name | Vibe / Meaning | Suggested Domains *(verify availability on registrar)* |
| :--- | :--- | :--- |
| **Pendlo** *(Top Pick)* | Blends *Pending* + *Pendulum* (time ticking / work left) | `pendlo.app`, `getpendlo.com`, `pendlo.io` |
| **Deylo** | Blends *Day* + *Halo/Flow* (daily countdowns & team flow) | `deylo.app`, `usedeylo.com`, `deylo.co` |
| **Kairoo** | From Greek *Kairos* (the right/critical moment to act) | `kairoo.app`, `kairoo.io`, `kairoohq.com` |
| **Syloq** | Crisp, tech-forward, sounds like *Sync + Clock* | `syloq.app`, `syloq.io`, `syloq.dev` |
| **Tactly** | Staying *on tact / on track* together as a team | `tactly.app`, `gettactly.com`, `tactly.co` |

> **Recommendation:** **Pendlo** (`pendlo.app`) or **Deylo** (`deylo.app`) — short, easy to spell, unique, and directly tied to countdowns and pending work.

---

## 2. Revised Product Vision & Core Features

### A. "What Work Is Left & How Many Days" Engine
- **Clear Work Definition ("What"):** Task title, rich description, subtasks/checklist with progress bar (e.g., `3/5 subtasks done`), priority (`Low`, `Medium`, `High`, `Urgent`), and category/tags.
- **Clear Time & Countdown ("When"):** Start date, exact due date & time, and live countdown badges:
  - `Overdue by 2 days` (red)
  - `Due today · 4h 20m left` (amber/orange)
  - `3 days left` (blue/neutral)
  - `Completed` (green)
- **Smart Views:**
  - **Left To Do Dashboard:** Summary cards (Total Left, Due Today, Overdue, Completed This Week) + tasks grouped by urgency.
  - **Timeline / Calendar View:** Visual breakdown of when each task is due.
  - **Team Board View:** Filter by teammate, status (`Todo`, `In Progress`, `Review`, `Done`), or workspace.

### B. Multi-Channel Reminders & Notifications
1. **In-App Notification Center:** Real-time bell icon with unread badge, toast popups, and notification history (mark as read / clear all).
2. **Browser Push Notifications (Web Push):** Native OS/browser notifications via Service Worker + VAPID keys — works even when the browser tab is closed; clicking opens the exact task.
3. **Gmail Message Notify:** Automated HTML email notifications sent via Gmail for:
   - Task due reminders (e.g., 24 hours before, 1 hour before, or custom reminder time).
   - Daily Morning Digest ("Here is what work you have left today & this week").
   - Teammate alerts (assigned a task, @mentioned in a comment, or task completed).

### C. "Teammate Together" Collaboration Mode
- **Shared Workspaces:** Create personal or team workspaces; invite teammates via email or invite link.
- **Task Assignment & Ownership:** Assign tasks to one or multiple teammates and see who is responsible for what.
- **Real-Time Live Sync (Socket.io):** When a teammate creates, edits, comments on, or completes a task, everyone in the workspace sees it update immediately without refreshing.
- **Comments & Activity Feed:** Discuss tasks inline and track team progress (`"Sam completed 'API Setup' 10 mins ago"`).

---

## 3. Technical Research Summary (MERN Stack)

### Architecture Overview
```text
to-do/
├── pendlo-backend/         # Node.js + Express + Mongoose + Socket.io + Cron
│   ├── config/             # DB connection, VAPID setup, Mailer transport
│   ├── models/             # MongoDB schemas (User, Workspace, Task, Notification, PushSub)
│   ├── routes/             # REST API routes (/auth, /workspaces, /tasks, /notifications)
│   ├── services/
│   │   ├── mailService.js  # Nodemailer (Gmail SMTP + App Password / OAuth2)
│   │   ├── pushService.js  # web-push VAPID sender + 404/410 cleanup
│   │   └── reminderCron.js # node-cron scheduler for due/upcoming task alerts
│   └── sockets/            # Socket.io rooms per workspace for real-time teammate sync
├── pendlo-frontend/        # React + Vite + Tailwind CSS + Socket.io-client
│   ├── public/
│   │   └── service-worker.js   # Handles Web Push events & notification clicks
│   └── src/
│       ├── api/            # Axios/fetch API client
│       ├── components/     # UI components (TaskCard, CountdownBadge, NotificationBell, etc.)
│       ├── context/        # Auth, Socket, Workspace state
│       └── pages/          # Dashboard, TeamWorkspace, Calendar, Settings
├── .gitignore
├── PROGRESS-LOG.md         # Step-by-step build log & checklist
├── README.md               # Project overview & feature docs
├── SETUP_GUIDE.md          # MongoDB, Gmail App Password, & VAPID setup guide
├── check.mjs               # Root health/verification script
└── package.json            # Root scripts (dev, build, check)
```

### Key Research Findings & Best Practices
1. **Gmail Notifications (`nodemailer`):**
   - **MVP / Dev:** Use Gmail SMTP (`smtp.gmail.com`, port `587`) with a Google **16-character App Password** (requires 2-Step Verification). Fast to set up and reliable for testing & small teams.
   - **Production / Scale:** Regular Gmail caps at ~500 emails/day. Abstract `mailService.js` so we can easily switch to **Gmail API OAuth2** or a dedicated transactional provider (Resend / SendGrid / SES) later without changing app logic.
2. **Web Push Notifications (`web-push` + Service Worker):**
   - Generate VAPID public/private keys (`npx web-push generate-vapid-keys`).
   - Place `service-worker.js` at the root (`client/public/service-worker.js`) so its scope covers the entire app.
   - **UX Rule:** Never call `Notification.requestPermission()` on initial page load; use a friendly in-app "Enable Reminders" button/banner first.
   - **Hygiene:** Automatically remove subscriptions from MongoDB when push services return `404` or `410` (expired/revoked).
3. **Reminder Scheduler (`node-cron`):**
   - Run a lightweight cron job every minute (`* * * * *`) querying MongoDB for incomplete tasks where `reminderAt <= now` and `reminderSent == false`.
   - Use atomic updates (`findOneAndUpdate` with `reminderSent: false -> true`) so reminders are never sent twice.
4. **Real-Time Teammate Sync (`socket.io`):**
   - Join users to workspace rooms (`socket.join('workspace:' + workspaceId)`) after JWT verification.
   - Emit `task:created`, `task:updated`, `task:deleted`, `task:commented`, and `notification:new` events to the room.

---

## 4. Design System & Dark Mode Elevation Logic

### Palette
- **Light Mode:** Alabaster (`#FAF8F5`) canvas, `#FFFFFF` cards, Black Olive (`#2B2D26`) primary ink & CTAs, Butter Light (`#FFF3C4`) focal highlights.
- **Dark Mode (Elevation = Lighter in Front):**
  - **Level 0 — App Background (Darkest):** `#121310`
  - **Level 1 — Header / Nav / Grouped Headers:** `#1A1B17`
  - **Level 2 — Cards & Task Containers (Lighter):** `#23251F`
  - **Level 3 — Popups, Modals & Toasts (Lightest):** `#2E3129`
  - **Ink & Highlights:** Alabaster (`#FAF8F5`) primary text, `#B8B8AC` secondary text, Butter Light (`#FFF3C4`) accents & active badges.

### UX Laws Applied
- Jakob's Law, Hick's Law, Fitts's Law, Von Restorff Effect, Doherty Threshold, Miller's Law, Goal-Gradient Effect, Aesthetic-Usability Effect, and Peak-End Rule.

---

## 5. MongoDB Data Model Plan

- **User:** `name`, `email`, `passwordHash`, `avatar`, `notificationPrefs` (`emailEnabled`, `pushEnabled`, `dailyDigestTime`), `createdAt`
- **Workspace:** `name`, `ownerId`, `members` (`[{ userId, role: 'owner'|'admin'|'member' }]`), `inviteCode`, `createdAt`
- **Task:** `workspaceId`, `title`, `description`, `status` (`todo` | `in_progress` | `done`), `priority` (`low` | `medium` | `high` | `urgent`), `subtasks` (`[{ title, completed }]`), `assignees` (`[userId]`), `createdBy`, `startDate`, `dueDate`, `reminderAt`, `reminderSent`, `tags`, `comments` (`[{ userId, text, createdAt }]`), `createdAt`, `updatedAt`
- **Notification:** `userId`, `workspaceId`, `taskId`, `type` (`reminder` | `overdue` | `assigned` | `comment`), `title`, `message`, `isRead`, `channelsSent` (`['in_app', 'push', 'email']`), `createdAt`
- **PushSubscription:** `userId`, `endpoint`, `keys` (`{ p256dh, auth }`), `createdAt`

---

## 5. Step-by-Step Implementation Checklist

### Phase 0: Decisions & Project Setup
- [x] Revise requirements and research architecture (`PROGRESS-LOG.md` created)
- [x] Confirm final app name (**Pendlo** / `pendlo.app`) and UI style (Warm Editorial / Swiss Productivity Studio)
- [x] Initialize `pendlo-backend/` (Express, Mongoose, dotenv, cors, socket.io, node-cron, nodemailer, web-push)
- [x] Initialize `pendlo-frontend/` (React + Vite + Tailwind CSS + Lucide Icons + Socket.io-client)
- [x] Add root `package.json`, `.gitignore`, `README.md`, `SETUP_GUIDE.md`, and `check.mjs`

### Phase 1: Backend Core & Authentication
- [x] Set up MongoDB connection & Mongoose models (`User`, `Workspace`, `Task`, `Notification`, `PushSubscription`)
- [x] Build Auth routes (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`) with JWT + bcrypt
- [x] Add personal default workspace auto-creation on user signup

### Phase 2: Tasks, Countdowns & "What Is Left" API
- [x] Build Task CRUD routes (`GET /api/tasks`, `POST /api/tasks`, `PATCH /api/tasks/:id`, `DELETE /api/tasks/:id`)
- [x] Add subtask toggling, status updates, and server-side summary stats (remaining count, overdue count, due today)
- [x] Add task comments endpoint (`POST /api/tasks/:id/comments`)

### Phase 3: Teammate Collaboration & Real-Time Sync
- [x] Build Workspace routes (create workspace, invite teammate by email/code, join workspace, list members)
- [x] Integrate Socket.io with JWT auth & workspace rooms for live task/comment updates
- [x] Trigger teammate notifications when a task is assigned or commented on

### Phase 4: Notifications, Web Push & Gmail Integration
- [x] Build `mailService.js` with Nodemailer + clean HTML email templates (Task Reminder, Assignment Alert, Team Invite)
- [x] Build `pushService.js` with `web-push` VAPID + subscription save/prune endpoints
- [x] Build `reminderCron.js` to scan due/upcoming tasks every minute and dispatch In-App + Push + Gmail alerts
- [x] Build In-App Notification routes (`GET /api/notifications`, `PATCH /api/notifications/:id/read`, `POST /api/notifications/test`)

### Phase 5: Frontend UI & User Experience
- [x] Build Auth pages (Login / Register) & app shell (Sidebar, Topbar, Notification Bell)
- [x] Build "What's Left" Dashboard with live countdown badges (`X days left`, `Due today`, `Overdue`), filters, and stats
- [x] Build Task Detail Modal (What, When, Subtasks, Assignees, Reminder picker, Comments)
- [x] Build Timeline view & Teammate Workspace view (invite modal, live updates)
- [x] Register `service-worker.js` and build Notifications & Gmail settings view (toggle Push & Gmail alerts, test notification button)

### Phase 6: Testing & Polish
- [x] Verify project structure (`node check.mjs`), backend syntax (`node --check`), and frontend production build (`vite build`)
- [ ] Run live end-to-end test with local/Atlas MongoDB, Gmail App Password, and VAPID keys
- [x] Write `README.md` and `SETUP_GUIDE.md` with setup instructions for MongoDB, Gmail App Password, and VAPID keys
