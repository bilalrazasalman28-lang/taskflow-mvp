import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import type {
  CreateTaskInput,
  Task,
  TaskPriority,
  TaskSortField,
  TaskStatus,
  UpdateTaskInput,
} from "@/types/task";
import { getSupabaseServerClient } from "./supabase";
import { PRIORITY_META, STATUS_META } from "./utils";

interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  created_at: string;
  updated_at: string;
}

export interface TaskListFilters {
  search?: string;
  priority?: TaskPriority | "all";
  status?: TaskStatus | "all";
  sort?: TaskSortField;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "tasks.json");

const STARTER_TASKS: Task[] = (() => {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();
  return [
    {
      id: "task-seed-1",
      title: "Connect Supabase PostgreSQL database",
      description:
        "Run supabase/schema.sql in the Supabase SQL Editor and add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local.",
      priority: "high",
      status: "in_progress",
      createdAt: hoursAgo(4),
      updatedAt: hoursAgo(1),
    },
    {
      id: "task-seed-2",
      title: "Configure OpenRouter API key for AI Assistant",
      description:
        "Add OPENROUTER_API_KEY and optional OPENROUTER_MODEL to .env.local so the server-side /api/ai/chat route can analyze workspace tasks.",
      priority: "high",
      status: "todo",
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(3),
    },
    {
      id: "task-seed-3",
      title: "Review responsive Dashboard and Tasks layout",
      description:
        "Verify mobile sidebar drawer, KPI cards, task board columns, and edit/delete modals across desktop and mobile viewports.",
      priority: "medium",
      status: "in_progress",
      createdAt: hoursAgo(12),
      updatedAt: hoursAgo(2),
    },
    {
      id: "task-seed-4",
      title: "Design TaskFlow MVP frontend architecture",
      description:
        "Set up Next.js App Router, TypeScript strict types, Tailwind CSS styling tokens, reusable UI primitives, and clean API route structure.",
      priority: "medium",
      status: "done",
      createdAt: hoursAgo(26),
      updatedAt: hoursAgo(10),
    },
    {
      id: "task-seed-5",
      title: "Prepare end-to-end test checklist",
      description:
        "Document test cases for creating, filtering, updating, and deleting tasks plus AI assistant error handling before deployment.",
      priority: "low",
      status: "todo",
      createdAt: hoursAgo(30),
      updatedAt: hoursAgo(28),
    },
    {
      id: "task-seed-6",
      title: "Create .env.example and SQL migration script",
      description:
        "Ensure secrets remain server-only and provide clear setup documentation for Supabase schema, indexes, and updated_at trigger.",
      priority: "low",
      status: "done",
      createdAt: hoursAgo(48),
      updatedAt: hoursAgo(24),
    },
  ];
})();

function mapRowToTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "",
    priority: row.priority,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function applyFiltersAndSort(tasks: Task[], filters: TaskListFilters = {}): Task[] {
  const search = filters.search?.trim().toLowerCase() ?? "";
  const priority = filters.priority ?? "all";
  const status = filters.status ?? "all";
  const sort = filters.sort ?? "newest";

  const filtered = tasks.filter((task) => {
    if (priority !== "all" && task.priority !== priority) return false;
    if (status !== "all" && task.status !== status) return false;
    if (search) {
      const haystack = `${task.title} ${task.description}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    switch (sort) {
      case "oldest":
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      case "priority": {
        const diff = PRIORITY_META[b.priority].rank - PRIORITY_META[a.priority].rank;
        return diff !== 0
          ? diff
          : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      case "status": {
        const diff = STATUS_META[a.status].rank - STATUS_META[b.status].rank;
        return diff !== 0
          ? diff
          : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      case "title":
        return a.title.localeCompare(b.title);
      case "newest":
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });

  return filtered;
}

// Simple in-process write mutex to prevent race conditions on the local JSON file.
let writeQueue: Promise<void> = Promise.resolve();

async function withWriteLock<T>(operation: () => Promise<T>): Promise<T> {
  const previous = writeQueue;
  let release!: () => void;
  writeQueue = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previous;
  try {
    return await operation();
  } finally {
    release();
  }
}

async function ensureLocalFile(): Promise<Task[]> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as Task[];
    }
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code !== "ENOENT") {
      throw err;
    }
  }

  await fs.writeFile(DATA_FILE, JSON.stringify(STARTER_TASKS, null, 2), "utf8");
  return [...STARTER_TASKS];
}

async function saveLocalTasks(tasks: Task[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(tasks, null, 2), "utf8");
}

export async function listTasks(
  filters: TaskListFilters = {}
): Promise<{ tasks: Task[]; storageMode: "supabase" | "local" }> {
  const supabase = getSupabaseServerClient();

  if (supabase) {
    let query = supabase.from("tasks").select("*").order("created_at", { ascending: false });

    if (filters.priority && filters.priority !== "all") {
      query = query.eq("priority", filters.priority);
    }
    if (filters.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Supabase query failed: ${error.message}`);
    }

    const mapped = ((data ?? []) as TaskRow[]).map(mapRowToTask);
    return {
      tasks: applyFiltersAndSort(mapped, filters),
      storageMode: "supabase",
    };
  }

  const localTasks = await ensureLocalFile();
  return {
    tasks: applyFiltersAndSort(localTasks, filters),
    storageMode: "local",
  };
}

export async function getTaskById(id: string): Promise<Task | null> {
  const supabase = getSupabaseServerClient();

  if (supabase) {
    const { data, error } = await supabase.from("tasks").select("*").eq("id", id).maybeSingle();
    if (error) {
      // Invalid UUID format in Supabase returns code 22P02
      if (error.code === "22P02") return null;
      throw new Error(`Supabase fetch failed: ${error.message}`);
    }
    return data ? mapRowToTask(data as TaskRow) : null;
  }

  const localTasks = await ensureLocalFile();
  return localTasks.find((t) => t.id === id) ?? null;
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const supabase = getSupabaseServerClient();
  const payload = {
    title: input.title.trim(),
    description: (input.description ?? "").trim(),
    priority: input.priority ?? "medium",
    status: input.status ?? "todo",
  };

  if (supabase) {
    const { data, error } = await supabase.from("tasks").insert(payload).select("*").single();
    if (error) {
      throw new Error(`Supabase insert failed: ${error.message}`);
    }
    return mapRowToTask(data as TaskRow);
  }

  return withWriteLock(async () => {
    const tasks = await ensureLocalFile();
    const now = new Date().toISOString();
    const created: Task = {
      id: randomUUID(),
      ...payload,
      createdAt: now,
      updatedAt: now,
    };
    tasks.unshift(created);
    await saveLocalTasks(tasks);
    return created;
  });
}

export async function updateTask(id: string, input: UpdateTaskInput): Promise<Task | null> {
  const supabase = getSupabaseServerClient();
  const updates: Record<string, string> = {};

  if (input.title !== undefined) updates.title = input.title.trim();
  if (input.description !== undefined) updates.description = input.description.trim();
  if (input.priority !== undefined) updates.priority = input.priority;
  if (input.status !== undefined) updates.status = input.status;

  if (supabase) {
    const { data, error } = await supabase
      .from("tasks")
      .update(updates)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) {
      if (error.code === "22P02") return null;
      throw new Error(`Supabase update failed: ${error.message}`);
    }
    return data ? mapRowToTask(data as TaskRow) : null;
  }

  return withWriteLock(async () => {
    const tasks = await ensureLocalFile();
    const idx = tasks.findIndex((t) => t.id === id);
    if (idx === -1) return null;

    const updated: Task = {
      ...tasks[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    tasks[idx] = updated;
    await saveLocalTasks(tasks);
    return updated;
  });
}

export async function deleteTask(id: string): Promise<boolean> {
  const supabase = getSupabaseServerClient();

  if (supabase) {
    const { data, error } = await supabase.from("tasks").delete().eq("id", id).select("id");
    if (error) {
      if (error.code === "22P02") return false;
      throw new Error(`Supabase delete failed: ${error.message}`);
    }
    return Array.isArray(data) && data.length > 0;
  }

  return withWriteLock(async () => {
    const tasks = await ensureLocalFile();
    const next = tasks.filter((t) => t.id !== id);
    if (next.length === tasks.length) return false;
    await saveLocalTasks(next);
    return true;
  });
}
