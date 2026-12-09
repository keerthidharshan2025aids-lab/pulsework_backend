import "dotenv/config";
import express from "express";
import http from "http";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import connectDB from "./config/db.js";
import User from "./models/User.js";
import authRoutes from "./routes/auth.js";
import taskRoutes from "./routes/tasks.js";
import userRoutes from "./routes/users.js";
import aiRoutes from "./routes/ai.js";
import uploadRoutes from "./routes/uploads.js";
import collaborationRoutes from "./routes/collaboration.js";
import { notFound, errorHandler } from "./middleware/errors.js";
import logger from "./utils/logger.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true } });
app.set("io", io);
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));
app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/users", userRoutes);
app.use("/api/ai", rateLimit({ windowMs: 60 * 1000, limit: 10 }), aiRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/collaboration", collaborationRoutes);
app.use(notFound);
app.use(errorHandler);

io.use(async (socket, next) => {
  try {
    const cookie = socket.handshake.headers.cookie || "";
    const token = cookie.split(";").map(v => v.trim()).find(v => v.startsWith("token="))?.slice(6);
    if (!token) return next(new Error("Unauthorized"));
    const decoded = jwt.verify(decodeURIComponent(token), process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user || !user.active) return next(new Error("Unauthorized"));
    socket.user = user;
    next();
  } catch { next(new Error("Unauthorized")); }
});
io.on("connection", socket => {
  socket.join(`user:${socket.user.id}`);
  socket.emit("presence", { userId: socket.user.id, status: "online" });
  socket.on("disconnect", () => logger.info({ action: "socket_disconnected", user: socket.user.id }));
});

const PORT = process.env.PORT || 5000;
connectDB().then(() => server.listen(PORT, () => logger.info({ message: `API running on ${PORT}` }))).catch(err => { logger.error(err); process.exit(1); });
