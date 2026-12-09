import { Router } from "express";
import { body, validationResult } from "express-validator";
import Task from "../models/Task.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { protect, adminOnly } from "../middleware/auth.js";
import logger from "../utils/logger.js";
const router = Router();
router.use(protect);
const populate = q => q.populate("assignedTo", "name email").populate("createdBy", "name email");
router.get("/", async (req, res, next) => {
  try {
    const { status, search, sort = "createdAt" } = req.query;
    const filter = req.user.role === "admin" ? {} : { $or: [{ assignedTo: req.user._id }, { createdBy: req.user._id }] };
    if (status && ["Pending", "In Progress", "Completed"].includes(status)) filter.status = status;
    if (search) filter.title = { $regex: String(search).slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    const sortBy = ["createdAt", "dueDate", "priority"].includes(sort) ? sort : "createdAt";
    res.json(await populate(Task.find(filter).sort({ [sortBy]: sortBy === "createdAt" ? -1 : 1 })));
  } catch (e) { next(e); }
});
router.get("/stats", async (req, res, next) => {
  try {
    const filter = req.user.role === "admin" ? {} : { $or: [{ assignedTo: req.user._id }, { createdBy: req.user._id }] };
    const tasks = await Task.find(filter).select("status");
    res.json({ total: tasks.length, pending: tasks.filter(t => t.status === "Pending").length, inProgress: tasks.filter(t => t.status === "In Progress").length, completed: tasks.filter(t => t.status === "Completed").length });
  } catch (e) { next(e); }
});
router.post("/", [body("title").trim().isLength({ min: 3, max: 120 })], async (req, res, next) => {
  try {
    if (!validationResult(req).isEmpty()) return res.status(400).json({ message: "Task title must be 3–120 characters" });
    const { title, description, priority, status, dueDate, assignedTo } = req.body;
    if (assignedTo && !await User.findById(assignedTo)) return res.status(400).json({ message: "Assigned user not found" });
    const task = await Task.create({ title, description, priority, status, dueDate: dueDate || undefined, assignedTo: assignedTo || undefined, createdBy: req.user._id });
    if (assignedTo) await Notification.create({ user: assignedTo, task: task._id, text: `You were assigned: ${title}` });
    logger.info({ action: "task_created", task: task.id, user: req.user.id });
    res.status(201).json(await populate(Task.findById(task._id)));
    req.app.get("io").emit("tasks:changed", { action: "created" });
  } catch (e) { next(e); }
});
router.get("/:id", async (req, res, next) => {
  try {
    const task = await populate(Task.findById(req.params.id));
    if (!task) return res.status(404).json({ message: "Task not found" });
    if (req.user.role !== "admin" && String(task.assignedTo?._id) !== req.user.id && String(task.createdBy?._id) !== req.user.id) return res.status(403).json({ message: "Not authorized" });
    res.json(task);
  } catch (e) { next(e); }
});
router.put("/:id", async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    const isAdmin = req.user.role === "admin";
    if (!isAdmin && String(task.createdBy) !== req.user.id && String(task.assignedTo) !== req.user.id) return res.status(403).json({ message: "Not authorized" });
    const allowed = ["title", "description", "priority", "status", "dueDate", "attachment"];
    if (isAdmin) allowed.push("assignedTo");
    allowed.forEach(k => { if (req.body[k] !== undefined) task[k] = req.body[k]; });
    await task.save();
    await Notification.create({ user: req.user._id, task: task._id, text: `Task updated: ${task.title}` });
    logger.info({ action: "task_updated", task: task.id, user: req.user.id });
    req.app.get("io").emit("tasks:changed", { action: "updated" });
    res.json(await populate(Task.findById(task._id)));
  } catch (e) { next(e); }
});
router.delete("/:id", protect, adminOnly, async (req, res, next) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    logger.info({ action: "task_deleted", task: task.id, user: req.user.id });
    req.app.get("io").emit("tasks:changed", { action: "deleted" });
    res.json({ message: "Task deleted" });
  } catch (e) { next(e); }
});
export default router;
