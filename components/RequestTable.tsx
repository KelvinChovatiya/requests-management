"use client";

import Link from "next/link";
import { StatusBadge } from "@/components/StatusBadge";
import { getAvailableActions } from "@/lib/transitions";
import { Request, RequestAction, User } from "@/types";

interface RequestTableProps {
  requests: Request[];
  user: User;
  busyRequestId: string | null;
  onAction: (requestId: string, action: RequestAction) => void;
}

const ACTION_LABELS: Record<RequestAction, string> = {
  SUBMIT: "Submit",
  APPROVE: "Approve",
  REJECT: "Reject",
  CANCEL: "Cancel",
};

const ACTION_TEXT_STYLES: Record<RequestAction, string> = {
  SUBMIT: "text-[#1d4f91] hover:text-[#163d70]",
  APPROVE: "text-[#1a7f37] hover:text-[#116329]",
  REJECT: "text-[#a40e26] hover:text-[#82071e]",
  CANCEL: "text-[#57606a] hover:text-[#1f2328]",
};

function formatDate(isoString: string): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(isoString));
}

export function RequestTable({
  requests,
  user,
  busyRequestId,
  onAction,
}: RequestTableProps) {
  if (requests.length === 0) {
    return (
      <div className="border-b border-[#e5e7eb] px-3 py-10 text-center">
        <p className="text-[14px] font-medium text-[#1f2328]">
          No requests match the current filter.
        </p>
        <p className="mt-1 text-[13px] text-[#57606a]">
          {user.role === "Creator"
            ? "Use New Request to create one, or switch the status filter."
            : "Switch the status filter to view other requests."}
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead className="border-y border-[#e5e7eb] bg-[#f6f8fa] text-[12px] font-medium text-[#57606a]">
            <tr>
              <th className="w-[24%] px-3 py-2 font-medium">Title</th>
              <th className="w-[30%] px-3 py-2 font-medium">Description</th>
              <th className="w-[14%] px-3 py-2 font-medium whitespace-nowrap">
                Created by
              </th>
              <th className="w-[11%] px-3 py-2 font-medium">Status</th>
              <th className="w-[10%] px-3 py-2 font-medium whitespace-nowrap">
                Created
              </th>
              <th className="w-[11%] px-3 py-2 font-medium whitespace-nowrap">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e5e7eb] border-b border-[#e5e7eb]">
            {requests.map((req) => {
              const actions = getAvailableActions(user, req);
              const isBusy = busyRequestId === req.id;

              return (
                <tr key={req.id} className="align-top hover:bg-[#f6f8fa]/70">
                  <td className="px-3 py-2.5 font-medium text-[#1f2328]">
                    <Link
                      href={`/requests/${req.id}`}
                      className="hover:text-[#1d4f91] hover:underline"
                    >
                      {req.title}
                    </Link>
                  </td>
                  <td className="px-3 py-2.5 text-[#57606a]">
                    <p className="line-clamp-1 max-w-[340px]">
                      {req.description}
                    </p>
                  </td>
                  <td className="px-3 py-2.5 text-[#57606a] whitespace-nowrap">
                    {req.createdBy}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <StatusBadge status={req.status} />
                  </td>
                  <td className="px-3 py-2.5 text-[#57606a] whitespace-nowrap">
                    {formatDate(req.createdAt)}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      {actions.map((action) => (
                        <button
                          key={action}
                          type="button"
                          disabled={isBusy}
                          onClick={() => onAction(req.id, action)}
                          className={`cursor-pointer text-[13px] font-medium hover:underline disabled:cursor-not-allowed disabled:opacity-50 ${ACTION_TEXT_STYLES[action]}`}
                        >
                          {ACTION_LABELS[action]}
                        </button>
                      ))}
                      <Link
                        href={`/requests/${req.id}`}
                        className="text-[13px] text-[#57606a] hover:text-[#1f2328] hover:underline"
                      >
                        View
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile list */}
      <ul className="divide-y divide-[#e5e7eb] border-y border-[#e5e7eb] md:hidden">
        {requests.map((req) => {
          const actions = getAvailableActions(user, req);
          const isBusy = busyRequestId === req.id;

          return (
            <li key={req.id} className="space-y-2 py-3">
              <div className="flex items-start justify-between gap-3">
                <Link
                  href={`/requests/${req.id}`}
                  className="text-[14px] font-medium text-[#1f2328] hover:text-[#1d4f91] hover:underline"
                >
                  {req.title}
                </Link>
                <StatusBadge status={req.status} />
              </div>

              <p className="line-clamp-2 text-[13px] text-[#57606a]">
                {req.description}
              </p>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-[#57606a]">
                <span>{req.createdBy}</span>
                <span>{formatDate(req.createdAt)}</span>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                {actions.map((action) => (
                  <button
                    key={action}
                    type="button"
                    disabled={isBusy}
                    onClick={() => onAction(req.id, action)}
                    className={`cursor-pointer text-[13px] font-medium hover:underline disabled:cursor-not-allowed disabled:opacity-50 ${ACTION_TEXT_STYLES[action]}`}
                  >
                    {ACTION_LABELS[action]}
                  </button>
                ))}
                <Link
                  href={`/requests/${req.id}`}
                  className="text-[13px] text-[#57606a] hover:text-[#1f2328] hover:underline"
                >
                  View
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
