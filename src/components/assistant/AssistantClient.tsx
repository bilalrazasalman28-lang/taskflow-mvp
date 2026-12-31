"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Bot,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import { fetchHealth, fetchTasks, sendAssistantChat } from "@/lib/api-client";
import { cn, computeTaskStats } from "@/lib/utils";
import type { ChatMessage, HealthStatus, Task } from "@/types/task";
import { Button } from "@/components/ui/Button";
import { PriorityBadge } from "@/components/ui/Badge";

const STARTER_PROMPTS = [
  "Summarize my current tasks and progress.",
  "Which task should I prioritize next and why?",
  "Break down my highest-priority task into actionable steps.",
  "Identify any bottlenecks in my workflow right now.",
];

export function AssistantClient() {
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [health, setHealth] = React.useState<HealthStatus | null>(null);
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [activeModel, setActiveModel] = React.useState<string | null>(null);

  const bottomRef = React.useRef<HTMLDivElement | null>(null);
  const messageIdCounter = React.useRef(0);

  function createMessageId(prefix: "user" | "assistant") {
    messageIdCounter.current += 1;
    return `${prefix}-${messageIdCounter.current}`;
  }

  React.useEffect(() => {
    Promise.all([fetchTasks({ sort: "priority" }), fetchHealth()])
      .then(([taskData, healthData]) => {
        setTasks(taskData.tasks);
        setHealth(healthData);
        setActiveModel(healthData.openRouterModel);
      })
      .catch(() => {
        // Handled cleanly in UI state
      });
  }, []);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const stats = React.useMemo(() => computeTaskStats(tasks), [tasks]);
  const openHighPriority = React.useMemo(
    () => tasks.filter((t) => t.priority === "high" && t.status !== "done").slice(0, 4),
    [tasks]
  );

  async function submitMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: createMessageId("user"),
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setError(null);
    setSending(true);

    try {
      const response = await sendAssistantChat(
        nextHistory.map((m) => ({ role: m.role, content: m.content }))
      );
      const assistantMsg: ChatMessage = {
        id: createMessageId("assistant"),
        role: "assistant",
        content: response.reply,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setActiveModel(response.model);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to get a response from OpenRouter."
      );
    } finally {
      setSending(false);
    }
  }

  function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitMessage(input);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitMessage(input);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900">
            AI Assistant
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
                health?.openRouterConfigured
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                  : "bg-amber-50 text-amber-700 ring-amber-200"
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  health?.openRouterConfigured ? "bg-emerald-500" : "bg-amber-500"
                )}
              />
              {health
                ? health.openRouterConfigured
                  ? "OpenRouter Connected"
                  : "API Key Required"
                : "Checking…"}
            </span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Ask questions grounded in your live tasks via the server-side{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-700">
              /api/ai/chat
            </code>{" "}
            route.
          </p>
        </div>

        {messages.length > 0 && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setMessages([]);
              setError(null);
            }}
            disabled={sending}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Chat
          </Button>
        )}
      </div>

      {/* Honest setup banner when OpenRouter API key is missing */}
      {health && !health.openRouterConfigured && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-900">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div className="space-y-1">
              <p className="font-semibold">OpenRouter is not configured yet</p>
              <p className="text-xs leading-relaxed text-amber-800">
                To enable real AI responses without exposing keys, copy{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.example</code>{" "}
                to{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.local</code>,
                set <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">OPENROUTER_API_KEY</code>{" "}
                (server-only, never prefixed with <code className="font-mono">NEXT_PUBLIC_</code>),
                and restart the dev server. No fake AI replies are generated.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Split layout: Chat + Live Task Context */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Chat panel */}
        <section className="flex h-[calc(100vh-16rem)] min-h-[500px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-2">
          {/* Chat top bar */}
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              <span>Model: {activeModel ?? "Not loaded"}</span>
            </div>
            <span className="text-xs text-slate-400">{stats.total} tasks in context</span>
          </div>

          {/* Messages area */}
          <div className="flex-1 overflow-y-auto px-5 py-5">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <Bot className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-slate-900">
                  How can I help with your tasks?
                </h2>
                <p className="mt-1.5 max-w-md text-sm text-slate-500">
                  I receive a live summary of your workspace tasks on each request so I can
                  help prioritize, plan steps, and summarize progress.
                </p>

                <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => submitMessage(prompt)}
                      disabled={sending}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-left text-xs font-medium leading-relaxed text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-800 cursor-pointer disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex items-start gap-3",
                      msg.role === "user" ? "justify-end" : "justify-start"
                    )}
                  >
                    {msg.role === "assistant" && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}
                    <div
                      className={cn(
                        "max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap",
                        msg.role === "user"
                          ? "bg-indigo-600 text-white"
                          : "border border-slate-200 bg-slate-50 text-slate-800"
                      )}
                    >
                      {msg.content}
                    </div>
                    {msg.role === "user" && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                ))}

                {sending && (
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                      Thinking…
                    </div>
                  </div>
                )}

                {error && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-relaxed text-rose-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{error}</span>
                  </div>
                )}

                <div ref={bottomRef} />
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={handleFormSubmit}
            className="border-t border-slate-200 bg-slate-50/60 p-3.5"
          >
            <div className="flex items-end gap-2.5">
              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask TaskFlow AI about your tasks... (Enter to send)"
                aria-label="Message TaskFlow AI"
                className="max-h-32 min-h-[42px] flex-1 resize-y rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
              <Button
                type="submit"
                size="md"
                loading={sending}
                disabled={!input.trim()}
                className="h-[42px] shrink-0 px-4"
              >
                <Send className="h-4 w-4" />
                Send
              </Button>
            </div>
          </form>
        </section>

        {/* Live Task Context sidebar */}
        <aside className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900">Live Context Snapshot</h2>
            <p className="mt-1 text-xs text-slate-500">
              Injected server-side into every AI prompt.
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-inset ring-slate-200/80">
                <dt className="text-[11px] text-slate-500">Total</dt>
                <dd className="mt-1 text-xl font-bold tabular-nums text-slate-900">
                  {stats.total}
                </dd>
              </div>
              <div className="rounded-xl bg-emerald-50/70 p-3 ring-1 ring-inset ring-emerald-200/80">
                <dt className="text-[11px] text-emerald-700">Done</dt>
                <dd className="mt-1 text-xl font-bold tabular-nums text-emerald-700">
                  {stats.done}
                </dd>
              </div>
              <div className="rounded-xl bg-indigo-50/70 p-3 ring-1 ring-inset ring-indigo-200/80">
                <dt className="text-[11px] text-indigo-700">In Progress</dt>
                <dd className="mt-1 text-xl font-bold tabular-nums text-indigo-700">
                  {stats.inProgress}
                </dd>
              </div>
              <div className="rounded-xl bg-rose-50/70 p-3 ring-1 ring-inset ring-rose-200/80">
                <dt className="text-[11px] text-rose-700">High Priority</dt>
                <dd className="mt-1 text-xl font-bold tabular-nums text-rose-700">
                  {stats.highPriority}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">Open High Priority</h2>
              <Link
                href="/tasks"
                className="inline-flex items-center gap-0.5 text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                Manage <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {openHighPriority.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No open high-priority tasks.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {openHighPriority.map((task) => (
                  <li
                    key={task.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3"
                  >
                    <p className="text-xs font-medium leading-snug text-slate-800">
                      {task.title}
                    </p>
                    <div className="mt-2">
                      <PriorityBadge priority={task.priority} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
