"use client";

import * as React from "react";
import {
  CheckSquare,
  Columns3,
  List,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  createTaskApi,
  deleteTaskApi,
  fetchTasks,
  updateTaskApi,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type {
  CreateTaskInput,
  Task,
  TaskPriority,
  TaskSortField,
  TaskStatus,
} from "@/types/task";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";
import { TaskFormModal } from "./TaskFormModal";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { TaskListView } from "./TaskListView";
import { TaskBoardView } from "./TaskBoardView";

type ViewMode = "list" | "board";

export function TasksClient() {
  const { showToast } = useToast();

  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [storageMode, setStorageMode] = React.useState<"supabase" | "local">("local");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState("");
  const [priorityFilter, setPriorityFilter] = React.useState<TaskPriority | "all">("all");
  const [statusFilter, setStatusFilter] = React.useState<TaskStatus | "all">("all");
  const [sortBy, setSortBy] = React.useState<TaskSortField>("newest");
  const [viewMode, setViewMode] = React.useState<ViewMode>("list");

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);
  const [defaultStatus, setDefaultStatus] = React.useState<TaskStatus>("todo");
  const [taskToDelete, setTaskToDelete] = React.useState<Task | null>(null);
  const [updatingTaskId, setUpdatingTaskId] = React.useState<string | null>(null);

  const loadTasks = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchTasks({
        search,
        priority: priorityFilter,
        status: statusFilter,
        sort: sortBy,
      });
      setTasks(data.tasks);
      setStorageMode(data.storageMode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tasks.");
    } finally {
      setLoading(false);
    }
  }, [search, priorityFilter, statusFilter, sortBy]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      loadTasks();
    }, search ? 180 : 0);
    return () => window.clearTimeout(timer);
  }, [loadTasks, search]);

  const hasActiveFilters =
    Boolean(search.trim()) || priorityFilter !== "all" || statusFilter !== "all";

  function clearFilters() {
    setSearch("");
    setPriorityFilter("all");
    setStatusFilter("all");
    setSortBy("newest");
  }

  function openCreateModal(initialStatus: TaskStatus = "todo") {
    setEditingTask(null);
    setDefaultStatus(initialStatus);
    setFormOpen(true);
  }

  function openEditModal(task: Task) {
    setEditingTask(task);
    setFormOpen(true);
  }

  async function handleSaveTask(input: CreateTaskInput) {
    if (editingTask) {
      await updateTaskApi(editingTask.id, input);
      showToast("Task updated.", "success");
    } else {
      await createTaskApi(input);
      showToast("Task created.", "success");
    }
    await loadTasks();
  }

  async function handleStatusChange(task: Task, status: TaskStatus) {
    if (task.status === status) return;
    setUpdatingTaskId(task.id);
    try {
      const updated = await updateTaskApi(task.id, { status });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      if (statusFilter !== "all" && updated.status !== statusFilter) {
        await loadTasks();
      }
      showToast("Task status updated.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update status.", "error");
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
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tasks</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, filter, prioritize, and manage your tasks ({tasks.length}{" "}
            {tasks.length === 1 ? "task" : "tasks"} shown &middot;{" "}
            {storageMode === "supabase" ? "Supabase DB" : "Local JSON fallback"}).
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="secondary" size="md" onClick={loadTasks} disabled={loading}>
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            Refresh
          </Button>
          <Button size="md" onClick={() => openCreateModal("todo")}>
            <Plus className="h-4 w-4" />
            New Task
          </Button>
        </div>
      </div>

      {/* Filter & View toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          {/* Search */}
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              aria-label="Search tasks"
              className="block w-full rounded-lg border border-slate-300 bg-white py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden items-center gap-1 text-xs font-medium text-slate-400 sm:inline-flex">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters:
            </span>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as TaskStatus | "all")}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Done</option>
            </select>

            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | "all")}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none cursor-pointer"
            >
              <option value="all">All Priorities</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>

            <select
              aria-label="Sort tasks"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as TaskSortField)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none cursor-pointer"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="priority">Highest Priority</option>
              <option value="status">By Status</option>
              <option value="title">Title (A–Z)</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* View switcher */}
        <div
          className="inline-flex self-start rounded-xl bg-slate-100 p-1 lg:self-auto"
          role="group"
          aria-label="Task view mode"
        >
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
              viewMode === "list"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <List className="h-3.5 w-3.5" />
            List
          </button>
          <button
            type="button"
            onClick={() => setViewMode("board")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
              viewMode === "board"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <Columns3 className="h-3.5 w-3.5" />
            Board
          </button>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={loadTasks}>
            Retry
          </Button>
        </div>
      )}

      {/* Main content */}
      {loading && tasks.length === 0 ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-6 w-6" />}
          title={hasActiveFilters ? "No tasks match your filters" : "No tasks yet"}
          description={
            hasActiveFilters
              ? "Try adjusting your search query, status, or priority filter to find what you're looking for."
              : "Get started by creating your first task with a title, description, priority, and status."
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={clearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button onClick={() => openCreateModal("todo")}>
                <Plus className="h-4 w-4" />
                Create First Task
              </Button>
            )
          }
        />
      ) : viewMode === "list" ? (
        <TaskListView
          tasks={tasks}
          updatingTaskId={updatingTaskId}
          onEdit={openEditModal}
          onDelete={setTaskToDelete}
          onStatusChange={handleStatusChange}
        />
      ) : (
        <TaskBoardView
          tasks={tasks}
          updatingTaskId={updatingTaskId}
          onEdit={openEditModal}
          onDelete={setTaskToDelete}
          onStatusChange={handleStatusChange}
          onCreateInColumn={openCreateModal}
        />
      )}

      {/* Modals */}
      <TaskFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSaveTask}
        initialTask={editingTask}
        defaultStatus={defaultStatus}
      />
      <DeleteConfirmModal
        task={taskToDelete}
        onClose={() => setTaskToDelete(null)}
        onConfirm={handleDeleteTask}
      />
    </div>
  );
}
