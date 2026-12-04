import { Router } from "express";
import multer from "multer";
import path from "node:path";
import Task from "../models/Task.js";
import User from "../models/User.js";
import { HttpError } from "../middleware/errors.js";
import { uploadTaskImage } from "../services/cloudinary.js";
import { createTaskSchema, idSchema, updateTaskSchema } from "../validation.js";
import { summarizeTask } from "../services/ai.js";
import { aiRateLimiter } from "./ai.js";

const router = Router();
const maxImageSize = 5 * 1024 * 1024;
const allowedImageTypes = new Set(["image/avif", "image/gif", "image/jpeg", "image/png", "image/webp"]);
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxImageSize, files: 1 },
  fileFilter(_req, file, callback) {
    if (!allowedImageTypes.has(file.mimetype)) {
      callback(new HttpError(400, "Only JPEG, PNG, GIF, WebP, or AVIF images are allowed"));
      return;
    }
    callback(null, true);
  },
});

async function ensureAssigneeExists(assigneeId) {
  if (assigneeId && !(await User.exists({ _id: assigneeId }))) {
    throw new HttpError(400, "Assignee does not exist");
  }
}

router.get("/", async (_req, res) => {
  const tasks = await Task.find().populate("assignee", "name initials color").sort({ createdAt: -1 }).lean();
  res.json({ data: tasks });
});

router.post("/", async (req, res) => {
  const input = createTaskSchema.parse(req.body);
  await ensureAssigneeExists(input.assignee);
  const task = await Task.create(input);
  await task.populate("assignee", "name initials color");
  res.status(201).json({ data: task });
});

router.get("/:id", async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const task = await Task.findById(id).populate("assignee", "name initials color").lean();
  if (!task) throw new HttpError(404, "Task not found");
  res.json({ data: task });
});

router.post("/:id/attachments", imageUpload.single("image"), async (req, res) => {
  const id = idSchema.parse(req.params.id);
  if (!req.file) throw new HttpError(400, "An image file is required in the 'image' field");

  const task = await Task.findById(id);
  if (!task) throw new HttpError(404, "Task not found");

  const uploaded = await uploadTaskImage(req.file.buffer, id);
  const attachment = {
    ...uploaded,
    originalName: path.basename(req.file.originalname),
    contentType: req.file.mimetype,
    size: req.file.size,
  };
  task.attachments.push(attachment);
  await task.save();

  res.status(201).json({ data: task.attachments.at(-1) });
});

router.post("/:id/summarize", aiRateLimiter, async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const task = await Task.findById(id).lean();
  if (!task) throw new HttpError(404, "Task not found");

  const summary = await summarizeTask(task);
  res.json({ data: { summary } });
});

router.patch("/:id", async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const input = updateTaskSchema.parse(req.body);
  await ensureAssigneeExists(input.assignee);
  const task = await Task.findByIdAndUpdate(id, input, {
    new: true,
    runValidators: true,
  }).populate("assignee", "name initials color").lean();
  if (!task) throw new HttpError(404, "Task not found");
  res.json({ data: task });
});

router.delete("/:id", async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const task = await Task.findByIdAndDelete(id).lean();
  if (!task) throw new HttpError(404, "Task not found");
  res.status(204).end();
});

export default router;
