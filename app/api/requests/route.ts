import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, readJsonBody } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { canCreateRequest, canViewRequest } from "@/lib/permissions";
import { createRequest, getAllRequests } from "@/lib/store";
import { createRequestSchema, statusFilterSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return jsonError(
      "UNAUTHORIZED",
      "Please select a demo role to continue.",
      401
    );
  }

  const statusParam = request.nextUrl.searchParams.get("status");
  let statusFilter: z.infer<typeof statusFilterSchema> = "All";

  if (statusParam) {
    const parsedStatus = statusFilterSchema.safeParse(statusParam);
    if (!parsedStatus.success) {
      return jsonError(
        "VALIDATION_ERROR",
        "Invalid status filter value.",
        400
      );
    }
    statusFilter = parsedStatus.data;
  }

  const requests = getAllRequests().filter((item) => {
    if (!canViewRequest(currentUser, item)) {
      return false;
    }
    if (statusFilter !== "All" && item.status !== statusFilter) {
      return false;
    }
    return true;
  });

  return NextResponse.json({
    success: true,
    data: requests,
  });
}

export async function POST(request: NextRequest) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return jsonError(
      "UNAUTHORIZED",
      "Please select a demo role to continue.",
      401
    );
  }

  if (!canCreateRequest(currentUser)) {
    return jsonError(
      "FORBIDDEN",
      "Only Creators can create requests.",
      403
    );
  }

  const parsedBody = await readJsonBody(request);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const result = createRequestSchema.safeParse(parsedBody.data);

  if (!result.success) {
    const flattened = z.flattenError(result.error);
    return jsonError(
      "VALIDATION_ERROR",
      "Invalid request data.",
      400,
      flattened.fieldErrors
    );
  }

  // Never trust createdBy, status, or role from the client payload.
  const newRequest = createRequest({
    title: result.data.title,
    description: result.data.description,
    createdBy: currentUser.id,
  });

  return NextResponse.json(
    {
      success: true,
      data: newRequest,
    },
    { status: 201 }
  );
}
