import { HttpError } from "../middleware/errors.js";

function textFromProvider(payload) {
  const content = payload?.choices?.[0]?.message?.content
    ?? payload?.choices?.[0]?.text
    ?? payload?.output_text
    ?? payload?.candidates?.[0]?.content?.parts?.map((part) => part.text).join("\n");
  return typeof content === "string" ? content.trim() : "";
}

export async function summarizeTask(task) {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    throw new HttpError(503, "AI summarization is not configured");
  }

  const endpoint = process.env.AI_API_URL || "https://api.openai.com/v1/chat/completions";
  const model = process.env.AI_MODEL || "gpt-4o-mini";
  const timeoutMs = Number(process.env.AI_REQUEST_TIMEOUT_MS ?? 15000);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  const prompt = [
    `Title: ${task.title}`,
    `Description: ${task.description || "No description provided"}`,
    task.project ? `Project: ${task.project}` : null,
    task.priority ? `Priority: ${task.priority}` : null,
    task.status ? `Status: ${task.status}` : null,
    task.dueDate ? `Due date: ${task.dueDate}` : null,
  ].filter(Boolean).join("\n");

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 180,
        messages: [
          {
            role: "system",
            content: "Summarize this PulseWorks task in 1-2 concise sentences. Include the goal and only the most important constraints or next step.",
          },
          { role: "user", content: prompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new HttpError(502, "AI provider request failed");
    }

    const payload = await response.json();
    const summary = textFromProvider(payload);
    if (!summary) {
      throw new HttpError(502, "AI provider returned an empty summary");
    }
    return summary.slice(0, 500);
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (error?.name === "AbortError") throw new HttpError(504, "AI provider timed out");
    throw new HttpError(502, "Unable to reach AI provider");
  } finally {
    clearTimeout(timeout);
  }
}
