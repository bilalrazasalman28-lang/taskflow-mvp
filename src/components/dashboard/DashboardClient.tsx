"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  ListTodo,
  Plus,
  Sparkles,
} from "lucide-react";
import {
  createTaskApi,
  deleteTaskApi,
  fetchHealth,
  fetchTasks,
  updateTaskApi,
} from "@/lib/api-client";
import {
  cn,
  computeTaskStats,
  formatRelativeDate,
  NEXT_STATUS,
  STATUS_META,
} from "@/lib/utils";
import type { CreateTaskInput, HealthStatus, Task } from "@/types/task";
import { Button } from "@/components/ui/Button";
import { PriorityBadge, StatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";
import { TaskFormModal } from "@/components/tasks/TaskFormModal";
import { DeleteConfirmModal } from "@/components/tasks/DeleteConfirmModal";
import { StatCard } from "./StatCard";
import { ProgressBreakdown } from "./ProgressBreakdown";

export function DashboardClient() {
  const { showToast } = useToast();

  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [health, setHealth] = React.useState<HealthStatus | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);
  const [taskToDelete, setTaskToDelete] = React.useState<Task | null>(null);
  const [updatingTaskId, setUpdatingTaskId] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tasksRes, healthRes] = await Promise.all([
        fetchTasks({ sort: "newest" }),
        fetchHealth().catch(() => null),
      ]);
      setTasks(tasksRes.tasks);
      if (healthRes) setHealth(healthRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    Promise.all([fetchTasks({ sort: "newest" }), fetchHealth().catch(() => null)])
      .then(([tasksRes, healthRes]) => {
        if (!active) return;
        setTasks(tasksRes.tasks);
        if (healthRes) setHealth(healthRes);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load dashboard data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = React.useMemo(() => computeTaskStats(tasks), [tasks]);
  const recentTasks = React.useMemo(() => tasks.slice(0, 5), [tasks]);
  const highPriorityFocus = React.useMemo(
    () => tasks.filter((t) => t.priority === "high" && t.status !== "done").slice(0, 4),
    [tasks]
  );

  async function handleSaveTask(input: CreateTaskInput) {
    if (editingTask) {
      await updateTaskApi(editingTask.id, input);
      showToast("Task updated.", "success");
    } else {
      await createTaskApi(input);
      showToast("Task created.", "success");
    }
    await loadData();
  }

  async function handleCycleStatus(task: Task) {
    const next = NEXT_STATUS[task.status];
    setUpdatingTaskId(task.id);
    try {
      const updated = await updateTaskApi(task.id, { status: next });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      showToast(`Moved to ${STATUS_META[next].label}.`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update task.", "error");
    } finally {
      setUpdatingTaskId(null);
    }
  }

  async function handleDeleteTask(task: Task) {
    await deleteTaskApi(task.id);
    setTasks((prev) => prev.filter((item) => item.id !== task.id));
    showToast("Task deleted.", "success");
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track task progress, focus on high-priority work, and plan next steps with AI.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/assistant">
            <Button variant="secondary" size="md">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              Ask AI Assistant
            </Button>
          </Link>
          <Button
            size="md"
            onClick={() => {
              setEditingTask(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New Task
          </Button>
        </div>
      </div>

      {/* Integration status notice when not yet connected */}
      {health && (!health.supabaseConfigured || !health.openRouterConfigured) && (
        <div className="flex flex-col gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-slate-700">
            <span className="font-semibold text-indigo-900">Local MVP mode active.</span>{" "}
            {!health.supabaseConfigured &&
              "Tasks are currently persisted to local JSON (.data/tasks.json) until Supabase is configured. "}
            {!health.openRouterConfigured &&
              "Add OPENROUTER_API_KEY in .env.local to activate live AI responses."}
          </div>
          <Link
            href="/assistant"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-800"
          >
            View AI status <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={loadData}>
            Retry
          </Button>
        </div>
      )}

      {/* KPI cards */}
      {loading && tasks.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Tasks"
            value={stats.total}
            hint={`${stats.highPriority} high priority across workspace`}
            icon={<ListTodo className="h-5 w-5" />}
            accentClass="bg-slate-100 text-slate-700"
          />
          <StatCard
            label="To Do"
            value={stats.todo}
            hint="Waiting to be picked up"
            icon={<Circle className="h-5 w-5" />}
            accentClass="bg-amber-50 text-amber-600"
          />
          <StatCard
            label="In Progress"
            value={stats.inProgress}
            hint="Currently being worked on"
            icon={<Clock className="h-5 w-5" />}
            accentClass="bg-indigo-50 text-indigo-600"
          />
          <StatCard
            label="Completed"
            value={stats.done}
            hint={`${stats.completionRate}% completion rate`}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accentClass="bg-emerald-50 text-emerald-600"
          />
        </div>
      )}

      {/* Completion overview bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Overall Completion</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {stats.done} of {stats.total} tasks completed
            </p>
          </div>
          <span className="text-2xl font-bold tabular-nums text-indigo-600">
            {stats.completionRate}%
          </span>
        </div>
        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
            style={{ width: `${stats.completionRate}%` }}
          />
        </div>
      </section>

      {/* Main grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Tasks */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Recent Tasks</h2>
              <p className="text-xs text-slate-500">Click the status circle to cycle progress</p>
            </div>
            <Link
              href="/tasks"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentTasks.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<ListTodo className="h-6 w-6" />}
                title="No tasks yet"
                description="Create your first task to start tracking progress on the dashboard."
                action={
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingTask(null);
                      setFormOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    New Task
                  </Button>
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentTasks.map((task) => {
                const isDone = task.status === "done";
                const isBusy = updatingTaskId === task.id;
                return (
                  <li
                    key={task.id}
                    className="flex items-start justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/80"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleCycleStatus(task)}
                        title={`Cycle status (currently ${STATUS_META[task.status].label})`}
                        aria-label={`Advance status for ${task.title}`}
                        className="mt-0.5 shrink-0 text-slate-400 transition-colors hover:text-indigo-600 cursor-pointer disabled:opacity-50"
                      >
                        {task.status === "done" ? (
                          <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500" />
                        ) : task.status === "in_progress" ? (
                          <Clock className="h-4.5 w-4.5 text-indigo-500" />
                        ) : (
                          <Circle className="h-4.5 w-4.5" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTask(task);
                            setFormOpen(true);
                          }}
                          className={cn(
                            "block truncate text-left text-sm font-medium hover:text-indigo-600 cursor-pointer",
                            isDone ? "text-slate-400 line-through" : "text-slate-900"
                          )}
                        >
                          {task.title}
                        </button>
                        <p className="mt-0.5 text-xs text-slate-400">
                          Updated {formatRelativeDate(task.updatedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <PriorityBadge priority={task.priority} />
                      <span className="hidden sm:inline-flex">
                        <StatusBadge status={task.status} />
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right column: Focus + Breakdowns */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-rose-500" />
              <h2 className="text-sm font-semibold text-slate-900">High Priority Focus</h2>
            </div>

            {highPriorityFocus.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                No open high-priority tasks right now. Great job staying ahead!
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {highPriorityFocus.map((task) => (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask(task);
                        setFormOpen(true);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 text-left transition-colors hover:border-indigo-200 hover:bg-indigo-50/40 cursor-pointer"
                    >
                      <span className="truncate text-xs font-medium text-slate-800">
                        {task.title}
                      </span>
                      <StatusBadge status={task.status} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <ProgressBreakdown
            title="By Status"
            subtitle={`${stats.total} total`}
            total={stats.total}
            items={[
              { label: "To Do", count: stats.todo, barClass: "bg-slate-400" },
              { label: "In Progress", count: stats.inProgress, barClass: "bg-indigo-600" },
              { label: "Done", count: stats.done, barClass: "bg-emerald-500" },
            ]}
          />

          <ProgressBreakdown
            title="By Priority"
            subtitle="All tasks"
            total={stats.total}
            items={[
              { label: "High", count: stats.highPriority, barClass: "bg-rose-500" },
              { label: "Medium", count: stats.mediumPriority, barClass: "bg-amber-500" },
              { label: "Low", count: stats.lowPriority, barClass: "bg-slate-400" },
            ]}
          />
        </div>
      </div>

      {/* Modals */}
      <TaskFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSaveTask}
        initialTask={editingTask}
      />
      <DeleteConfirmModal
        task={taskToDelete}
        onClose={() => setTaskToDelete(null)}
        onConfirm={handleDeleteTask}
      />
    </div>
  );
}
