import type { Task } from "@/types/task";
import { getOpenRouterModel } from "./env-status";
import { computeTaskStats, PRIORITY_META, STATUS_META } from "./utils";

export interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export function buildTaskSystemPrompt(tasks: Task[]): string {
  const stats = computeTaskStats(tasks);
  const taskSummary =
    tasks.length === 0
      ? "The workspace currently has no tasks."
      : tasks
          .slice(0, 40)
          .map(
            (t, i) =>
              `${i + 1}. [${STATUS_META[t.status].label} | ${PRIORITY_META[t.priority].label} priority] ${t.title}${
                t.description ? ` — ${t.description.slice(0, 180)}` : ""
              }`
          )
          .join("\n");

  return [
    "You are TaskFlow AI, a focused, practical productivity assistant embedded inside TaskFlow MVP.",
    "Help the user prioritize work, break down tasks into clear steps, spot bottlenecks, and summarize progress.",
    "Be concise, structured (bullet points or numbered lists when useful), and grounded strictly in the live workspace tasks below.",
    "Do not claim that you directly modified the database; suggest exact task changes the user can apply.",
    "",
    `Live Workspace Summary: ${stats.total} total (${stats.todo} To Do, ${stats.inProgress} In Progress, ${stats.done} Done, ${stats.highPriority} High priority, ${stats.completionRate}% complete).`,
    "",
    "Current Tasks:",
    taskSummary,
  ].join("\n");
}

export class OpenRouterError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 502, code = "OPENROUTER_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function requestOpenRouterCompletion(
  messages: OpenRouterMessage[]
): Promise<{ reply: string; model: string }> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    throw new OpenRouterError(
      "OpenRouter API key is not configured. Copy .env.example to .env.local, add OPENROUTER_API_KEY, and restart the dev server.",
      503,
      "AI_NOT_CONFIGURED"
    );
  }

  const model = getOpenRouterModel();
  const referer = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": referer,
      "X-Title": "TaskFlow MVP",
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.4,
      max_tokens: 700,
    }),
  });

  if (!response.ok) {
    let detail = `OpenRouter returned HTTP ${response.status}.`;
    try {
      const errBody = await response.json();
      if (typeof errBody?.error?.message === "string") {
        detail = errBody.error.message;
      }
    } catch {
      // Keep generic HTTP error message
    }
    throw new OpenRouterError(detail, response.status === 401 ? 502 : response.status, "UPSTREAM_ERROR");
  }

  const data = await response.json();
  const reply = data?.choices?.[0]?.message?.content;
  if (typeof reply !== "string" || !reply.trim()) {
    throw new OpenRouterError("OpenRouter returned an empty response.", 502, "EMPTY_RESPONSE");
  }

  return {
    reply: reply.trim(),
    model: typeof data?.model === "string" ? data.model : model,
  };
}
