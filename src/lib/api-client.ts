import type {
  CreateTaskInput,
  HealthStatus,
  Task,
  TaskPriority,
  TaskSortField,
  TaskStatus,
  UpdateTaskInput,
} from "@/types/task";

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === "string" ? data.error : `Request failed (${response.status}).`;
    throw new ApiError(message, response.status, typeof data?.code === "string" ? data.code : undefined);
  }
  return data as T;
}

export async function fetchHealth(): Promise<HealthStatus> {
  const res = await fetch("/api/health", { cache: "no-store" });
  return parseResponse<HealthStatus>(res);
}

export interface FetchTasksParams {
  search?: string;
  priority?: TaskPriority | "all";
  status?: TaskStatus | "all";
  sort?: TaskSortField;
}

export async function fetchTasks(
  params: FetchTasksParams = {}
): Promise<{ tasks: Task[]; storageMode: "supabase" | "local" }> {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.priority && params.priority !== "all") qs.set("priority", params.priority);
  if (params.status && params.status !== "all") qs.set("status", params.status);
  if (params.sort) qs.set("sort", params.sort);

  const query = qs.toString();
  const res = await fetch(`/api/tasks${query ? `?${query}` : ""}`, { cache: "no-store" });
  return parseResponse<{ tasks: Task[]; storageMode: "supabase" | "local" }>(res);
}

export async function createTaskApi(input: CreateTaskInput): Promise<Task> {
  const res = await fetch("/api/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await parseResponse<{ task: Task }>(res);
  return data.task;
}

export async function updateTaskApi(id: string, input: UpdateTaskInput): Promise<Task> {
  const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await parseResponse<{ task: Task }>(res);
  return data.task;
}

export async function deleteTaskApi(id: string): Promise<void> {
  const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  await parseResponse<{ deleted: boolean; id: string }>(res);
}

export async function sendAssistantChat(
  messages: Array<{ role: "user" | "assistant"; content: string }>
): Promise<{ reply: string; model: string }> {
  const res = await fetch("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });
  return parseResponse<{ reply: string; model: string }>(res);
}
