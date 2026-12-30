import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { canViewRequest } from "@/lib/permissions";
import { getRequestById } from "@/lib/store";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return jsonError(
      "UNAUTHORIZED",
      "Please select a demo role to continue.",
      401
    );
  }

  const { id } = await context.params;
  const found = getRequestById(id);

  if (!found) {
    return jsonError("NOT_FOUND", "Request not found.", 404);
  }

  if (!canViewRequest(currentUser, found)) {
    return jsonError(
      "FORBIDDEN",
      "You do not have permission to view this request.",
      403
    );
  }

  return NextResponse.json({
    success: true,
    data: found,
  });
}
