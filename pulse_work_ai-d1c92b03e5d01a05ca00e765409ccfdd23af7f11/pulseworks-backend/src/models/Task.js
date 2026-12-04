import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 280, default: "" },
    project: { type: String, required: true, trim: true, maxlength: 80 },
    assignee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    priority: { type: String, enum: ["Low", "Medium", "High"], required: true },
    dueDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ["To do", "In progress", "Complete"],
      default: "To do",
    },
    attachments: {
      type: [{
        url: { type: String, required: true },
        publicId: { type: String, required: true },
        originalName: { type: String, required: true },
        contentType: { type: String, required: true },
        size: { type: Number, required: true },
        uploadedAt: { type: Date, default: Date.now },
      }],
      default: [],
    },
  },
  { timestamps: true, versionKey: false },
);

export default mongoose.model("Task", taskSchema);
