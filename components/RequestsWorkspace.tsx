"use client";

import { useCallback, useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { RequestForm } from "@/components/RequestForm";
import { RequestTable } from "@/components/RequestTable";
import {
  ApiErrorResponse,
  Request,
  RequestAction,
  RequestStatus,
  User,
  UserRole,
} from "@/types";

const STATUS_FILTERS: Array<"All" | RequestStatus> = [
  "All",
  "Draft",
  "Submitted",
  "Approved",
  "Rejected",
  "Cancelled",
];

const ACTION_PAST_TENSE: Record<RequestAction, string> = {
  SUBMIT: "submitted",
  APPROVE: "approved",
  REJECT: "rejected",
  CANCEL: "cancelled",
};

interface FeedbackMessage {
  type: "success" | "error";
  text: string;
}

export function RequestsWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [requests, setRequests] = useState<Request[]>([]);
  const [statusFilter, setStatusFilter] = useState<"All" | RequestStatus>("All");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const loadRequests = useCallback(async (filter: "All" | RequestStatus) => {
    const query = filter === "All" ? "" : `?status=${encodeURIComponent(filter)}`;
    const response = await fetch(`/api/requests${query}`, {
      cache: "no-store",
    });
    const payload = (await response.json()) as
      | { success: true; data: Request[] }
      | ApiErrorResponse;

    if (!response.ok || !payload.success) {
      throw new Error(
        !payload.success ? payload.error.message : "Failed to load requests."
      );
    }

    setRequests(payload.data);
  }, []);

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
        await loadRequests("All");
      } catch (err) {
        if (!active) return;
        setFeedback({
          type: "error",
          text:
            err instanceof Error
              ? err.message
              : "Could not initialize the workspace.",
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
  }, [loadRequests, setDemoRole]);

  async function handleSwitchRole(nextRole: UserRole) {
    if (user?.role === nextRole) return;

    setSwitchingRole(true);
    setFeedback(null);

    try {
      const updatedUser = await setDemoRole(nextRole);
      setUser(updatedUser);
      if (nextRole !== "Creator") {
        setShowCreateForm(false);
      }
      await loadRequests(statusFilter);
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

  async function handleFilterChange(nextFilter: "All" | RequestStatus) {
    setStatusFilter(nextFilter);
    setFeedback(null);

    try {
      await loadRequests(nextFilter);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to filter requests.",
      });
    }
  }

  async function handleRequestCreated(created: Request) {
    setShowCreateForm(false);
    setFeedback({
      type: "success",
      text: `Created "${created.title}" as Draft.`,
    });
    try {
      await loadRequests(statusFilter);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to refresh list.",
      });
    }
  }

  async function handleAction(requestId: string, action: RequestAction) {
    setBusyRequestId(requestId);
    setFeedback(null);

    try {
      const response = await fetch(`/api/requests/${requestId}/transition`, {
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

      setFeedback({
        type: "success",
        text: `Request "${payload.data.title}" ${ACTION_PAST_TENSE[action]}.`,
      });
      await loadRequests(statusFilter);
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while updating the request. Please try again.",
      });
    } finally {
      setBusyRequestId(null);
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <Header
        user={user}
        switchingRole={switchingRole}
        onSwitchRole={handleSwitchRole}
      />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[24px] font-semibold leading-tight tracking-tight text-[#1f2328]">
              Requests
            </h1>
            <p className="mt-1 text-[14px] text-[#57606a]">
              {user?.role === "Reviewer"
                ? "Review submitted requests and approve or reject them."
                : "Create draft requests, submit them for review, or cancel unapproved items."}
            </p>
          </div>

          {user?.role === "Creator" && !showCreateForm && (
            <button
              type="button"
              onClick={() => {
                setShowCreateForm(true);
                setFeedback(null);
              }}
              className="cursor-pointer self-start rounded bg-[#1d4f91] px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-[#163d70] sm:self-auto"
            >
              New Request
            </button>
          )}
        </div>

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

        {showCreateForm && user?.role === "Creator" && (
          <div className="mb-5">
            <RequestForm
              onSuccess={handleRequestCreated}
              onCancel={() => setShowCreateForm(false)}
            />
          </div>
        )}

        {/* Compact table toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5">
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter by status">
            {STATUS_FILTERS.map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => handleFilterChange(status)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded px-2 py-1 text-[13px] transition-colors ${
                    active
                      ? "bg-[#f0f4f8] font-medium text-[#1d4f91]"
                      : "text-[#57606a] hover:bg-[#f6f8fa] hover:text-[#1f2328]"
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>

          {!loading && (
            <span className="text-[12px] text-[#57606a]">
              {requests.length} {requests.length === 1 ? "item" : "items"}
            </span>
          )}
        </div>

        {loading || !user ? (
          <div className="border-y border-[#e5e7eb] px-3 py-10 text-center text-[13px] text-[#57606a]">
            Loading requests...
          </div>
        ) : (
          <RequestTable
            requests={requests}
            user={user}
            busyRequestId={busyRequestId}
            onAction={handleAction}
          />
        )}

        <footer className="mt-6 text-[12px] text-[#8c959f]">
          In-memory demo storage resets on server restart. Role switching uses a
          signed HttpOnly cookie for local evaluation only.
        </footer>
      </main>
    </div>
  );
}
