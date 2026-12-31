"use client";

import { Pencil, Trash2 } from "lucide-react";
import { PriorityBadge } from "@/components/ui/Badge";
import { cn, formatRelativeDate, STATUS_META } from "@/lib/utils";
import type { Task, TaskStatus } from "@/types/task";

interface TaskListViewProps {
  tasks: Task[];
  updatingTaskId: string | null;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
}

export function TaskListView({
  tasks,
  updatingTaskId,
  onEdit,
  onDelete,
  onStatusChange,
}: TaskListViewProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full divide-y divide-slate-200 text-left">
          <thead className="bg-slate-50/80">
            <tr>
              <th className="px-5 py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Task
              </th>
              <th className="px-4 py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Priority
              </th>
              <th className="px-4 py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Status
              </th>
              <th className="px-4 py-3.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Updated
              </th>
              <th className="px-5 py-3.5 text-right text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {tasks.map((task) => {
              const isDone = task.status === "done";
              const isBusy = updatingTaskId === task.id;
              return (
                <tr key={task.id} className="group transition-colors hover:bg-slate-50/80">
                  <td className="max-w-md px-5 py-4 align-top">
                    <button
                      type="button"
                      onClick={() => onEdit(task)}
                      className={cn(
                        "text-left text-sm font-semibold transition-colors hover:text-indigo-600 cursor-pointer",
                        isDone ? "text-slate-400 line-through" : "text-slate-900"
                      )}
                    >
                      {task.title}
                    </button>
                    {task.description ? (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                        {task.description}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs italic text-slate-400">No description</p>
                    )}
                  </td>
                  <td className="px-4 py-4 align-top whitespace-nowrap">
                    <PriorityBadge priority={task.priority} />
                  </td>
                  <td className="px-4 py-4 align-top whitespace-nowrap">
                    <select
                      aria-label={`Change status for ${task.title}`}
                      value={task.status}
                      disabled={isBusy}
                      onChange={(e) => onStatusChange(task, e.target.value as TaskStatus)}
                      className={cn(
                        "rounded-full border-0 px-2.5 py-1 text-xs font-medium ring-1 ring-inset focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer disabled:opacity-60",
                        STATUS_META[task.status].badgeClass
                      )}
                    >
                      <option value="todo">To Do</option>
                      <option value="in_progress">In Progress</option>
                      <option value="done">Done</option>
                    </select>
                  </td>
                  <td className="px-4 py-4 align-top text-xs whitespace-nowrap text-slate-500">
                    {formatRelativeDate(task.updatedAt)}
                  </td>
                  <td className="px-5 py-4 align-top text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(task)}
                        aria-label={`Edit ${task.title}`}
                        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(task)}
                        aria-label={`Delete ${task.title}`}
                        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile card list */}
      <div className="divide-y divide-slate-100 md:hidden">
        {tasks.map((task) => {
          const isDone = task.status === "done";
          const isBusy = updatingTaskId === task.id;
          return (
            <div key={task.id} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onEdit(task)}
                    className={cn(
                      "text-left text-sm font-semibold hover:text-indigo-600 cursor-pointer",
                      isDone ? "text-slate-400 line-through" : "text-slate-900"
                    )}
                  >
                    {task.title}
                  </button>
                  {task.description && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                      {task.description}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEdit(task)}
                    aria-label={`Edit ${task.title}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(task)}
                    aria-label={`Delete ${task.title}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={task.priority} />
                  <select
                    aria-label={`Change status for ${task.title}`}
                    value={task.status}
                    disabled={isBusy}
                    onChange={(e) => onStatusChange(task, e.target.value as TaskStatus)}
                    className={cn(
                      "rounded-full border-0 px-2.5 py-1 text-xs font-medium ring-1 ring-inset focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer",
                      STATUS_META[task.status].badgeClass
                    )}
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>
                <span className="text-xs text-slate-400">
                  {formatRelativeDate(task.updatedAt)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
