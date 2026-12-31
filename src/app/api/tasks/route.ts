import { NextRequest, NextResponse } from "next/server";
import { createTask, listTasks } from "@/lib/tasks-store";
import {
  createTaskSchema,
  formatZodError,
  taskPrioritySchema,
  taskSortSchema,
  taskStatusSchema,
} from "@/lib/validation";
import type { TaskPriority, TaskSortField, TaskStatus } from "@/types/task";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const search = params.get("search") ?? undefined;

    const rawPriority = params.get("priority");
    let priority: TaskPriority | "all" = "all";
    if (rawPriority && rawPriority !== "all") {
      const parsed = taskPrioritySchema.safeParse(rawPriority);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid priority filter." }, { status: 400 });
      }
      priority = parsed.data;
    }

    const rawStatus = params.get("status");
    let status: TaskStatus | "all" = "all";
    if (rawStatus && rawStatus !== "all") {
      const parsed = taskStatusSchema.safeParse(rawStatus);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid status filter." }, { status: 400 });
      }
      status = parsed.data;
    }

    const rawSort = params.get("sort");
    let sort: TaskSortField = "newest";
    if (rawSort) {
      const parsed = taskSortSchema.safeParse(rawSort);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid sort parameter." }, { status: 400 });
      }
      sort = parsed.data;
    }

    const result = await listTasks({ search, priority, status, sort });
    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[GET /api/tasks] Error:", error);
    return NextResponse.json(
      { error: "Failed to load tasks. Please check server configuration." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = createTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const task = await createTask(parsed.data);
    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/tasks] Error:", error);
    return NextResponse.json(
      { error: "Failed to create task. Please try again." },
      { status: 500 }
    );
  }
}
