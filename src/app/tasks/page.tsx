import type { Metadata } from "next";
import { TasksClient } from "@/components/tasks/TasksClient";

export const metadata: Metadata = {
  title: "Tasks",
};

export default function TasksPage() {
  return <TasksClient />;
}
