import { Router } from "express";
import { summarizeTask } from "../services/ai.js";
import { summarizeTaskSchema } from "../validation.js";
import { createRateLimiter } from "../middleware/rateLimit.js";

const router = Router();
const aiRateLimiter = createRateLimiter({
  windowMs: Number(process.env.AI_RATE_LIMIT_WINDOW_MS ?? 15 * 60 * 1000),
  max: Number(process.env.AI_RATE_LIMIT_MAX ?? 10),
  name: "AI summarization",
});

router.post("/summarize", aiRateLimiter, async (req, res) => {
  const task = summarizeTaskSchema.parse(req.body);
  const summary = await summarizeTask(task);
  res.json({ data: { summary } });
});

export { aiRateLimiter };
export default router;
