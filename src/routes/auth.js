import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { body, validationResult } from "express-validator";
import User from "../models/User.js";
import { protect } from "../middleware/auth.js";
import logger from "../utils/logger.js";
const router = Router();
const cookieOptions = () => ({ httpOnly: true, secure: process.env.COOKIE_SECURE === "true", sameSite: "lax", maxAge: 7 * 24 * 60 * 60 * 1000 });
router.post("/register", [
  body("name").trim().isLength({ min: 2, max: 60 }),
  body("email").isEmail().normalizeEmail(),
  body("password").isLength({ min: 8 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ message: "Enter a valid name/email and password (8+ characters)", errors: errors.array() });
    const { name, email, password } = req.body;
    if (await User.findOne({ email })) return res.status(409).json({ message: "Email already registered" });
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 12) });
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.cookie("token", token, cookieOptions());
    logger.info({ action: "register", user: user.id });
    res.status(201).json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (e) { next(e); }
});
router.post("/login", async (req, res, next) => {
  try {
    const email = String(req.body.email || "").toLowerCase().trim();
    const user = await User.findOne({ email }).select("+password");
    if (!user || !user.active || !(await bcrypt.compare(req.body.password || "", user.password))) {
      logger.warn({ action: "login_failed", email });
      return res.status(401).json({ message: "Invalid email or password" });
    }
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.cookie("token", token, cookieOptions());
    logger.info({ action: "login", user: user.id });
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (e) { next(e); }
});
router.post("/logout", (req, res) => { res.clearCookie("token", { httpOnly: true, secure: process.env.COOKIE_SECURE === "true", sameSite: "lax" }); logger.info({ action: "logout" }); res.json({ message: "Logged out" }); });
router.get("/me", protect, (req, res) => res.json({ user: { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role } }));
export default router;
