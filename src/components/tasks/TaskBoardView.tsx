"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { PriorityBadge } from "@/components/ui/Badge";
import { cn, formatRelativeDate, STATUS_META } from "@/lib/utils";
import type { Task, TaskStatus } from "@/types/task";

const COLUMNS: TaskStatus[] = ["todo", "in_progress", "done"];

interface TaskBoardViewProps {
  tasks: Task[];
  updatingTaskId: string | null;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onCreateInColumn: (status: TaskStatus) => void;
}

export function TaskBoardView({
  tasks,
  updatingTaskId,
  onEdit,
  onDelete,
  onStatusChange,
  onCreateInColumn,
}: TaskBoardViewProps) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {COLUMNS.map((status) => {
        const meta = STATUS_META[status];
        const columnTasks = tasks.filter((task) => task.status === status);

        return (
          <section
            key={status}
            className="flex flex-col rounded-2xl border border-slate-200/90 bg-slate-100/70 p-3.5"
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className={cn("h-2 w-2 rounded-full", meta.dotClass)} aria-hidden="true" />
                <h2 className="text-sm font-semibold text-slate-800">{meta.label}</h2>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
                  {columnTasks.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onCreateInColumn(status)}
                aria-label={`Add task to ${meta.label}`}
                className="rounded-lg p-1 text-slate-500 transition-colors hover:bg-white hover:text-indigo-600 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-3">
              {columnTasks.length === 0 ? (
                <div className="flex min-h-28 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/50 p-4 text-center">
                  <p className="text-xs text-slate-400">No tasks in {meta.label}</p>
                  <button
                    type="button"
                    onClick={() => onCreateInColumn(status)}
                    className="mt-2 text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
                  >
                    + Add task
                  </button>
                </div>
              ) : (
                columnTasks.map((task) => {
                  const isBusy = updatingTaskId === task.id;
                  return (
                    <article
                      key={task.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <PriorityBadge priority={task.priority} />
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => onEdit(task)}
                            aria-label={`Edit ${task.title}`}
                            className="rounded-md p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(task)}
                            aria-label={`Delete ${task.title}`}
                            className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onEdit(task)}
                        className={cn(
                          "mt-3 block text-left text-sm font-semibold leading-snug hover:text-indigo-600 cursor-pointer",
                          task.status === "done" ? "text-slate-400 line-through" : "text-slate-900"
                        )}
                      >
                        {task.title}
                      </button>

                      {task.description && (
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                          {task.description}
                        </p>
                      )}

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                        <select
                          aria-label={`Move ${task.title} status`}
                          value={task.status}
                          disabled={isBusy}
                          onChange={(e) => onStatusChange(task, e.target.value as TaskStatus)}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none cursor-pointer disabled:opacity-60"
                        >
                          <option value="todo">To Do</option>
                          <option value="in_progress">In Progress</option>
                          <option value="done">Done</option>
                        </select>
                        <span className="text-[11px] text-slate-400">
                          {formatRelativeDate(task.updatedAt)}
                        </span>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
