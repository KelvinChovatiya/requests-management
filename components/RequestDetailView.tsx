"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { StatusBadge } from "@/components/StatusBadge";
import { getAvailableActions } from "@/lib/transitions";
import {
  ApiErrorResponse,
  Request,
  RequestAction,
  User,
  UserRole,
} from "@/types";

const ACTION_LABELS: Record<RequestAction, string> = {
  SUBMIT: "Submit",
  APPROVE: "Approve",
  REJECT: "Reject",
  CANCEL: "Cancel",
};

const ACTION_PAST_TENSE: Record<RequestAction, string> = {
  SUBMIT: "submitted",
  APPROVE: "approved",
  REJECT: "rejected",
  CANCEL: "cancelled",
};

const ACTION_STYLES: Record<RequestAction, string> = {
  SUBMIT: "border-[#1d4f91] bg-[#1d4f91] text-white hover:bg-[#163d70]",
  APPROVE: "border-[#1a7f37] bg-[#1a7f37] text-white hover:bg-[#116329]",
  REJECT: "border-[#d0d7de] bg-white text-[#a40e26] hover:bg-[#fff5f5]",
  CANCEL: "border-[#d0d7de] bg-white text-[#1f2328] hover:bg-[#f6f8fa]",
};

function formatDateTime(isoString: string): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoString));
}

export function RequestDetailView() {
  const params = useParams<{ id: string }>();
  const requestId = params.id;

  const [user, setUser] = useState<User | null>(null);
  const [request, setRequest] = useState<Request | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState<string | null>(null);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [submittingAction, setSubmittingAction] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadRequest = useCallback(async () => {
    const response = await fetch(`/api/requests/${requestId}`, {
      cache: "no-store",
    });
    const payload = (await response.json()) as
      | { success: true; data: Request }
      | ApiErrorResponse;

    if (!response.ok || !payload.success) {
      setRequest(null);
      setNotFoundError(
        !payload.success ? payload.error.message : "Request not found."
      );
      return;
    }

    setNotFoundError(null);
    setRequest(payload.data);
  }, [requestId]);

  const setDemoRole = useCallback(async (role: UserRole) => {
    const response = await fetch("/api/demo-role", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    const payload = (await response.json()) as
      | { success: true; data: User }
      | ApiErrorResponse;

    if (!response.ok || !payload.success) {
      throw new Error(
        !payload.success ? payload.error.message : "Failed to switch role."
      );
    }

    return payload.data;
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const sessionRes = await fetch("/api/demo-role", { cache: "no-store" });
        const sessionPayload = (await sessionRes.json()) as {
          success: true;
          data: User | null;
        };

        let currentUser = sessionPayload.data;
        if (!currentUser) {
          currentUser = await setDemoRole("Creator");
        }

        if (!active) return;
        setUser(currentUser);
        await loadRequest();
      } catch (err) {
        if (!active) return;
        setFeedback({
          type: "error",
          text:
            err instanceof Error ? err.message : "Failed to load request.",
        });
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    init();

    return () => {
      active = false;
    };
  }, [loadRequest, setDemoRole]);

  async function handleSwitchRole(nextRole: UserRole) {
    if (user?.role === nextRole) return;

    setSwitchingRole(true);
    setFeedback(null);

    try {
      const updatedUser = await setDemoRole(nextRole);
      setUser(updatedUser);
      await loadRequest();
      setFeedback({
        type: "success",
        text: `Switched demo role to ${updatedUser.role}.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to switch role.",
      });
    } finally {
      setSwitchingRole(false);
    }
  }

  async function handleAction(action: RequestAction) {
    if (!request) return;

    setSubmittingAction(true);
    setFeedback(null);

    try {
      const response = await fetch(`/api/requests/${request.id}/transition`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      const payload = (await response.json()) as
        | { success: true; data: Request }
        | ApiErrorResponse;

      if (!response.ok || !payload.success) {
        setFeedback({
          type: "error",
          text: !payload.success
            ? payload.error.message
            : "Could not update request status.",
        });
        return;
      }

      setRequest(payload.data);
      setFeedback({
        type: "success",
        text: `Request ${ACTION_PAST_TENSE[action]}.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while updating the request. Please try again.",
      });
    } finally {
      setSubmittingAction(false);
    }
  }

  const availableActions =
    user && request ? getAvailableActions(user, request) : [];

  const isTerminal =
    request?.status === "Approved" ||
    request?.status === "Rejected" ||
    request?.status === "Cancelled";

  return (
    <div className="min-h-screen bg-white">
      <Header
        user={user}
        switchingRole={switchingRole}
        onSwitchRole={handleSwitchRole}
      />

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-4 text-[13px] text-[#57606a]">
          <Link href="/" className="text-[#1d4f91] hover:underline">
            Requests
          </Link>
          <span className="mx-1.5 text-[#8c959f]">/</span>
          <span className="text-[#57606a]">
            {request ? request.id : "Detail"}
          </span>
        </nav>

        {feedback && (
          <div
            role={feedback.type === "error" ? "alert" : "status"}
            className={`mb-4 flex items-center justify-between gap-3 border-l-2 px-3 py-2 text-[13px] ${
              feedback.type === "success"
                ? "border-[#1a7f37] bg-[#f4fbf6] text-[#116329]"
                : "border-[#cf222e] bg-[#fff5f5] text-[#a40e26]"
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss message"
              className="cursor-pointer text-[12px] font-medium underline opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {loading ? (
          <div className="border-y border-[#e5e7eb] py-10 text-center text-[13px] text-[#57606a]">
            Loading request details...
          </div>
        ) : notFoundError || !request ? (
          <div className="border-t border-[#e5e7eb] pt-5">
            <h1 className="text-[20px] font-semibold text-[#1f2328]">
              Request unavailable
            </h1>
            <p className="mt-1 text-[14px] text-[#57606a]">
              {notFoundError ?? "The requested record could not be found."}
            </p>
            <div className="mt-4">
              <Link
                href="/"
                className="inline-flex rounded border border-[#d0d7de] bg-white px-3 py-1.5 text-[13px] font-medium text-[#1f2328] hover:bg-[#f6f8fa]"
              >
                Back to Requests
              </Link>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e5e7eb] pb-4">
              <h1 className="text-[24px] font-semibold leading-tight tracking-tight text-[#1f2328]">
                {request.title}
              </h1>
              <StatusBadge status={request.status} />
            </div>

            <section className="border-b border-[#e5e7eb] py-5">
              <h2 className="text-[12px] font-medium uppercase tracking-wide text-[#57606a]">
                Description
              </h2>
              <p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed text-[#1f2328]">
                {request.description}
              </p>
            </section>

            <dl className="divide-y divide-[#e5e7eb] border-b border-[#e5e7eb] text-[13px]">
              <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                <dt className="font-medium text-[#57606a]">Request ID</dt>
                <dd className="font-mono text-[#1f2328] sm:col-span-2">
                  {request.id}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                <dt className="font-medium text-[#57606a]">Created by</dt>
                <dd className="text-[#1f2328] sm:col-span-2">
                  {request.createdBy}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                <dt className="font-medium text-[#57606a]">Created</dt>
                <dd className="text-[#1f2328] sm:col-span-2">
                  {formatDateTime(request.createdAt)}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                <dt className="font-medium text-[#57606a]">Last updated</dt>
                <dd className="text-[#1f2328] sm:col-span-2">
                  {formatDateTime(request.updatedAt)}
                </dd>
              </div>
            </dl>

            <section className="pt-5">
              <h2 className="text-[12px] font-medium uppercase tracking-wide text-[#57606a]">
                Actions
              </h2>

              {availableActions.length > 0 ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {availableActions.map((action) => (
                    <button
                      key={action}
                      type="button"
                      disabled={submittingAction}
                      onClick={() => handleAction(action)}
                      className={`cursor-pointer rounded border px-3.5 py-1.5 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${ACTION_STYLES[action]}`}
                    >
                      {ACTION_LABELS[action]}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-[13px] text-[#57606a]">
                  {isTerminal
                    ? `This request is ${request.status}. No further actions are available.`
                    : `No actions are available for the ${user?.role ?? "current"} role while this request is ${request.status}.`}
                </p>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
