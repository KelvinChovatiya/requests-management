import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, readJsonBody } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { canViewRequest } from "@/lib/permissions";
import { getRequestById, updateRequestStatus } from "@/lib/store";
import { validateTransition } from "@/lib/transitions";
import { transitionRequestSchema } from "@/lib/validation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return jsonError(
      "UNAUTHORIZED",
      "Please select a demo role to continue.",
      401
    );
  }

  const { id } = await context.params;
  const existing = getRequestById(id);

  if (!existing) {
    return jsonError("NOT_FOUND", "Request not found.", 404);
  }

  if (!canViewRequest(currentUser, existing)) {
    return jsonError(
      "FORBIDDEN",
      "You do not have permission to access this request.",
      403
    );
  }

  const parsedBody = await readJsonBody(request);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const result = transitionRequestSchema.safeParse(parsedBody.data);

  if (!result.success) {
    const flattened = z.flattenError(result.error);
    return jsonError(
      "VALIDATION_ERROR",
      "Invalid transition action.",
      400,
      flattened.fieldErrors
    );
  }

  const transition = validateTransition(
    existing.status,
    result.data.action,
    currentUser.role
  );

  if (!transition.valid) {
    const statusCode = transition.code === "FORBIDDEN" ? 403 : 409;
    return jsonError(transition.code, transition.error, statusCode);
  }

  const updated = updateRequestStatus(existing.id, transition.nextStatus);

  if (!updated) {
    return jsonError("NOT_FOUND", "Request not found.", 404);
  }

  return NextResponse.json({
    success: true,
    data: updated,
  });
}
