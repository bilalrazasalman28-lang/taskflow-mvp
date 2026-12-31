import { NextRequest, NextResponse } from "next/server";
import {
  buildTaskSystemPrompt,
  OpenRouterError,
  requestOpenRouterCompletion,
} from "@/lib/openrouter";
import { listTasks } from "@/lib/tasks-store";
import { chatRequestSchema, formatZodError } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = chatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { tasks } = await listTasks({ sort: "priority" });
    const systemPrompt = buildTaskSystemPrompt(tasks);

    const { reply, model } = await requestOpenRouterCompletion([
      { role: "system", content: systemPrompt },
      ...parsed.data.messages,
    ]);

    return NextResponse.json({ reply, model });
  } catch (error) {
    if (error instanceof OpenRouterError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }
    console.error("[POST /api/ai/chat] Error:", error);
    return NextResponse.json(
      { error: "Unexpected error while contacting the AI assistant." },
      { status: 500 }
    );
  }
}
