import { Router } from "express";
import multer from "multer";
import cloudinary from "../config/cloudinary.js";
import { protect } from "../middleware/auth.js";
const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (req, file, cb) => {
  const ok = ["image/png", "image/jpeg", "application/pdf"].includes(file.mimetype);
  cb(ok ? null : new Error("Only PNG, JPG and PDF files are allowed"), ok);
}});
router.post("/", protect, upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: "Choose a PNG, JPG or PDF file (max 5 MB)" });
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) return res.status(503).json({ message: "Cloudinary is not configured. Add its credentials to backend/.env." });
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({ resource_type: "auto", folder: "pulseworks" }, (err, value) => err ? reject(err) : resolve(value));
      stream.end(req.file.buffer);
    });
    res.json({ url: result.secure_url, name: req.file.originalname, size: req.file.size });
  } catch (e) { next(e); }
});
export default router;
