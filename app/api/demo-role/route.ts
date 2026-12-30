import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, readJsonBody } from "@/lib/api";
import {
  createSessionToken,
  getCurrentUser,
  getDemoUserByRole,
  getSessionCookieOptions,
} from "@/lib/auth";
import { demoRoleSchema } from "@/lib/validation";

/**
 * Demo role session endpoints.
 * WARNING: Demo role switching is solely for local demonstration and is
 * NOT production authentication. Replace with real auth before production use.
 */
export async function GET() {
  const currentUser = await getCurrentUser();

  return NextResponse.json({
    success: true,
    data: currentUser,
  });
}

export async function POST(request: NextRequest) {
  const parsedBody = await readJsonBody(request);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const result = demoRoleSchema.safeParse(parsedBody.data);

  if (!result.success) {
    const flattened = z.flattenError(result.error);
    return jsonError(
      "VALIDATION_ERROR",
      "Role must be either Creator or Reviewer.",
      400,
      flattened.fieldErrors
    );
  }

  const user = getDemoUserByRole(result.data.role);
  const token = createSessionToken(result.data.role);

  const response = NextResponse.json({
    success: true,
    data: user,
  });

  response.cookies.set({
    ...getSessionCookieOptions(),
    value: token,
  });

  return response;
}
