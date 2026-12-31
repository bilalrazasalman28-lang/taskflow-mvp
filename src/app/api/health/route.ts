import { NextResponse } from "next/server";
import { getHealthStatus } from "@/lib/env-status";

export async function GET() {
  return NextResponse.json(getHealthStatus(), {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
