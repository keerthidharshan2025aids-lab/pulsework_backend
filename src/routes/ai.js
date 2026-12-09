import { Router } from "express";
import { protect } from "../middleware/auth.js";
import Task from "../models/Task.js";
const router = Router();
router.post("/summarize/:taskId", protect, async (req, res, next) => {
  try {
    if (!process.env.GEMINI_API_KEY) return res.status(503).json({ message: "AI is not configured. Add GEMINI_API_KEY to backend/.env." });
    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ message: "Task not found" });
    if (req.user.role !== "admin" && String(task.createdBy) !== req.user.id && String(task.assignedTo) !== req.user.id) return res.status(403).json({ message: "Not authorized" });
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: `Write a concise 3-5 sentence summary of this work task. Do not invent facts.\nTitle: ${task.title}\nDescription: ${task.description}` }] }] })
    });
    const data = await response.json();
    if (!response.ok) return res.status(502).json({ message: data.error?.message || "AI provider request failed" });
    res.json({ summary: data.candidates?.[0]?.content?.parts?.map(p => p.text).join("\n") || "No summary returned" });
  } catch (e) { next(e); }
});
export default router;
