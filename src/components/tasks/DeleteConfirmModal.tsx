"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import type { Task } from "@/types/task";

interface DeleteConfirmModalProps {
  task: Task | null;
  onClose: () => void;
  onConfirm: (task: Task) => Promise<void>;
}

export function DeleteConfirmModal({ task, onClose, onConfirm }: DeleteConfirmModalProps) {
  return (
    <Modal
      open={Boolean(task)}
      onClose={onClose}
      title="Delete Task"
      description="This action cannot be undone."
      maxWidthClass="max-w-md"
    >
      {task && (
        <DeleteConfirmBody
          key={task.id}
          task={task}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      )}
    </Modal>
  );
}

function DeleteConfirmBody({
  task,
  onClose,
  onConfirm,
}: {
  task: Task;
  onClose: () => void;
  onConfirm: (task: Task) => Promise<void>;
}) {
  const [deleting, setDeleting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleConfirm() {
    setError(null);
    setDeleting(true);
    try {
      await onConfirm(task);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete task.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}
      <div className="flex items-start gap-3 rounded-xl bg-rose-50/70 p-4 ring-1 ring-inset ring-rose-200/80">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
        <p className="text-sm leading-relaxed text-slate-700">
          Are you sure you want to permanently delete{" "}
          <span className="font-semibold text-slate-900">&ldquo;{task.title}&rdquo;</span>?
        </p>
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={deleting}>
          Cancel
        </Button>
        <Button variant="danger" loading={deleting} onClick={handleConfirm}>
          Delete Task
        </Button>
      </div>
    </div>
  );
}
