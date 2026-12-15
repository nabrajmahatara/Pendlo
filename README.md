# Pendlo

**Know what work is left, how many days remain, and get reminded together.**

Pendlo (`pendlo.app`) is a collaborative MERN-stack to-do and deadline countdown workspace built for individuals and teams who need clarity on *what* the work is, *when* it is due, and *who* is doing it—backed by **In-App**, **Web Push**, and **Gmail** notifications.

## Core Features
- **Work Left & Day Countdowns:** Live countdown badges (`Overdue`, `Due today`, `3 days left`), subtask progress bars, and urgency-grouped views.
- **What & When:** Structured task details, subtasks, priority levels, start/due dates, and custom reminder schedules.
- **Multi-Channel Notifications:**
  - **In-App:** Real-time notification bell and activity history.
  - **Browser Web Push:** Native OS notifications via Service Worker + VAPID keys.
  - **Gmail Notify:** Automated email reminders and teammate assignment alerts via Nodemailer.
- **Teammate Together Mode:** Shared workspaces, invite codes, task assignment, inline comments, and real-time updates via Socket.io.

## Repository Structure
- `pendlo-backend/` — Express, MongoDB/Mongoose, Socket.io, node-cron, web-push, Nodemailer
- `pendlo-frontend/` — React, Vite, Tailwind CSS, Lucide Icons, Socket.io-client
- `PROGRESS-LOG.md` — Step-by-step development log and checklist
- `SETUP_GUIDE.md` — Environment, MongoDB, Gmail App Password, and VAPID setup
- `check.mjs` — Project verification script
