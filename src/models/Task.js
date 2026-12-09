import mongoose from "mongoose";
const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, minlength: 3, maxlength: 120, trim: true },
  description: { type: String, maxlength: 5000, default: "" },
  priority: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" },
  status: { type: String, enum: ["Pending", "In Progress", "Completed"], default: "Pending" },
  dueDate: Date,
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  attachment: { url: String, name: String, size: Number }
}, { timestamps: true });
export default mongoose.model("Task", taskSchema);
