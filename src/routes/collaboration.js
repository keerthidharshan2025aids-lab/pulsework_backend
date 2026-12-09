import { Router } from "express";
import { protect } from "../middleware/auth.js";
import Message from "../models/Message.js";
import Notification from "../models/Notification.js";
const router = Router();
router.use(protect);
router.get("/messages", async (req, res, next) => { try { res.json(await Message.find().populate("sender", "name").sort({ createdAt: 1 }).limit(100)); } catch (e) { next(e); } });
router.post("/messages", async (req, res, next) => {
  try {
    const text = String(req.body.text || "").trim();
    if (!text || text.length > 2000) return res.status(400).json({ message: "Message must be 1–2000 characters" });
    const message = await Message.create({ sender: req.user._id, text });
    const populated = await Message.findById(message._id).populate("sender", "name");
    req.app.get("io").emit("chat:message", populated);
    res.status(201).json(populated);
  } catch (e) { next(e); }
});
router.get("/notifications", async (req, res, next) => { try { res.json(await Notification.find({ user: req.user._id }).populate("task", "title").sort({ createdAt: -1 }).limit(50)); } catch (e) { next(e); } });
router.patch("/notifications/:id/read", async (req, res, next) => { try { const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { read: true }, { new: true }); if (!n) return res.status(404).json({ message: "Notification not found" }); res.json(n); } catch (e) { next(e); } });
export default router;
