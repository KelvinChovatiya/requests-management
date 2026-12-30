import { NextResponse } from "next/server";
import { ApiErrorCode } from "@/types";

export function jsonError(
  code: ApiErrorCode,
  message: string,
  status: number,
  details?: Record<string, string[] | undefined>
) {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
    },
    { status }
  );
}

export async function readJsonBody(request: Request): Promise<
  | { ok: true; data: unknown }
  | { ok: false; response: NextResponse }
> {
  try {
    const data = await request.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: jsonError("INVALID_JSON", "Malformed JSON payload.", 400),
    };
  }
}
