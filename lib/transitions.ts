import { canPerformAction, canViewRequest } from "@/lib/permissions";
import { Request, RequestAction, RequestStatus, User, UserRole } from "@/types";

const TRANSITION_RULES: Record<
  RequestStatus,
  Partial<Record<RequestAction, RequestStatus>>
> = {
  Draft: {
    SUBMIT: "Submitted",
    CANCEL: "Cancelled",
  },
  Submitted: {
    APPROVE: "Approved",
    REJECT: "Rejected",
    CANCEL: "Cancelled",
  },
  Approved: {},
  Rejected: {},
  Cancelled: {},
};

export const ALL_REQUEST_ACTIONS: RequestAction[] = [
  "SUBMIT",
  "APPROVE",
  "REJECT",
  "CANCEL",
];

export type TransitionResult =
  | { valid: true; nextStatus: RequestStatus }
  | { valid: false; code: "FORBIDDEN" | "INVALID_TRANSITION"; error: string };

export function validateTransition(
  currentStatus: RequestStatus,
  action: RequestAction,
  userRole: UserRole
): TransitionResult {
  if (!canPerformAction(userRole, action)) {
    return {
      valid: false,
      code: "FORBIDDEN",
      error: `${userRole}s do not have permission to ${action.toLowerCase()} requests.`,
    };
  }

  const nextStatus = TRANSITION_RULES[currentStatus][action];

  if (!nextStatus) {
    return {
      valid: false,
      code: "INVALID_TRANSITION",
      error: `Cannot ${action.toLowerCase()} a request while it is ${currentStatus}.`,
    };
  }

  return {
    valid: true,
    nextStatus,
  };
}


export function getAvailableActions(
  user: User,
  request: Request
): RequestAction[] {
  if (!canViewRequest(user, request)) {
    return [];
  }

  return ALL_REQUEST_ACTIONS.filter(
    (action) => validateTransition(request.status, action, user.role).valid
  );
}