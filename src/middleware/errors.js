import logger from "../utils/logger.js";
export function notFound(req, res) { res.status(404).json({ message: "Route not found" }); }
export function errorHandler(err, req, res, next) {
  logger.error({ message: err.message, endpoint: req.originalUrl, user: req.user?.id });
  res.status(err.status || 500).json({ message: err.message || "Server error" });
}
