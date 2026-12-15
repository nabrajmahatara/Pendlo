import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { connectDB } from './config/db.js';
import { initWebPush } from './services/pushService.js';
import { setSocketIo } from './services/notifyDispatcher.js';
import { startReminderCron } from './services/reminderCron.js';
import Workspace from './models/Workspace.js';
import authRoutes from './routes/auth.js';
import workspaceRoutes from './routes/workspaces.js';
import taskRoutes from './routes/tasks.js';
import notificationRoutes from './routes/notifications.js';

const app = express();
const server = http.createServer(app);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    }
  },
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json());

const io = new Server(server, {
  cors: corsOptions,
});

app.set('io', io);
setSocketIo(io);

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Unauthorized'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'pendlo_dev_secret');
    socket.userId = decoded.userId;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

io.on('connection', async (socket) => {
  socket.join(`user:${socket.userId}`);

  // Join all workspace rooms the user belongs to
  const workspaces = await Workspace.find({ 'members.userId': socket.userId }).select('_id');
  for (const ws of workspaces) {
    socket.join(`workspace:${ws._id.toString()}`);
  }

  socket.on('workspace:join', async (workspaceId) => {
    const ws = await Workspace.findOne({ _id: workspaceId, 'members.userId': socket.userId });
    if (ws) socket.join(`workspace:${workspaceId}`);
  });
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'pendlo-backend', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/notifications', notificationRoutes);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  initWebPush();
  startReminderCron();
  server.listen(PORT, () => {
    console.log(`Pendlo backend running on http://localhost:${PORT}`);
  });
});
