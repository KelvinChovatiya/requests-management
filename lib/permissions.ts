import { Request, RequestAction, User, UserRole } from "@/types";

const ACTION_PERMISSIONS: Record<RequestAction, UserRole> = {
  SUBMIT: "Creator",
  APPROVE: "Reviewer",
  REJECT: "Reviewer",
  CANCEL: "Creator",
};

export function canCreateRequest(user: User): boolean {
  return user.role === "Creator";
}

export function canViewRequest(user: User, request: Request): boolean {
  if (user.role === "Reviewer") {
    return true;
  }

  return request.createdBy === user.id;
}

export function canPerformAction(
  userRole: UserRole,
  action: RequestAction
): boolean {
  return ACTION_PERMISSIONS[action] === userRole;
}
