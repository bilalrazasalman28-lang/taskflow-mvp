import type { Task, TaskPriority, TaskStats, TaskStatus } from "@/types/task";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; rank: number; badgeClass: string; dotClass: string; barClass: string }
> = {
  high: {
    label: "High",
    rank: 3,
    badgeClass: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
    dotClass: "bg-rose-500",
    barClass: "bg-rose-500",
  },
  medium: {
    label: "Medium",
    rank: 2,
    badgeClass: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
    dotClass: "bg-amber-500",
    barClass: "bg-amber-500",
  },
  low: {
    label: "Low",
    rank: 1,
    badgeClass: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200",
    dotClass: "bg-slate-400",
    barClass: "bg-slate-400",
  },
};

export const STATUS_META: Record<
  TaskStatus,
  { label: string; rank: number; badgeClass: string; dotClass: string; barClass: string }
> = {
  todo: {
    label: "To Do",
    rank: 1,
    badgeClass: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200",
    dotClass: "bg-slate-400",
    barClass: "bg-slate-500",
  },
  in_progress: {
    label: "In Progress",
    rank: 2,
    badgeClass: "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200",
    dotClass: "bg-indigo-500",
    barClass: "bg-indigo-600",
  },
  done: {
    label: "Done",
    rank: 3,
    badgeClass: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
    dotClass: "bg-emerald-500",
    barClass: "bg-emerald-500",
  },
};

export const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
  todo: "in_progress",
  in_progress: "done",
  done: "todo",
};

export function computeTaskStats(tasks: Task[]): TaskStats {
  const total = tasks.length;
  let todo = 0;
  let inProgress = 0;
  let done = 0;
  let highPriority = 0;
  let mediumPriority = 0;
  let lowPriority = 0;

  for (const task of tasks) {
    if (task.status === "todo") todo += 1;
    else if (task.status === "in_progress") inProgress += 1;
    else done += 1;

    if (task.priority === "high") highPriority += 1;
    else if (task.priority === "medium") mediumPriority += 1;
    else lowPriority += 1;
  }

  const completionRate = total > 0 ? Math.round((done / total) * 100) : 0;

  return {
    total,
    todo,
    inProgress,
    done,
    highPriority,
    mediumPriority,
    lowPriority,
    completionRate,
  };
}

export function formatRelativeDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  });
}
