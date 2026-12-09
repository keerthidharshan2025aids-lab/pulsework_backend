import { Router } from "express";
import User from "../models/User.js";
import { protect, adminOnly } from "../middleware/auth.js";
const router = Router();
router.use(protect);
router.get("/me", (req, res) => res.json({ id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role }));
router.get("/", adminOnly, async (req, res, next) => { try { res.json(await User.find().select("name email role active createdAt")); } catch (e) { next(e); } });
router.patch("/:id", adminOnly, async (req, res, next) => {
  try {
    const update = {};
    if (["admin", "member"].includes(req.body.role)) update.role = req.body.role;
    if (typeof req.body.active === "boolean") update.active = req.body.active;
    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true }).select("name email role active");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (e) { next(e); }
});
export default router;
