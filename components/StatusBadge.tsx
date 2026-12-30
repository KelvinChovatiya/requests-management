import { RequestStatus } from "@/types";

const STATUS_DOT_STYLES: Record<RequestStatus, string> = {
  Draft: "bg-[#8c959f]",
  Submitted: "bg-[#1d4f91]",
  Approved: "bg-[#1a7f37]",
  Rejected: "bg-[#cf222e]",
  Cancelled: "bg-[#9a6700]",
};

const STATUS_TEXT_STYLES: Record<RequestStatus, string> = {
  Draft: "text-[#57606a]",
  Submitted: "text-[#1d4f91]",
  Approved: "text-[#1a7f37]",
  Rejected: "text-[#a40e26]",
  Cancelled: "text-[#7d4e00]",
};

interface StatusBadgeProps {
  status: RequestStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap ${STATUS_TEXT_STYLES[status]}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_STYLES[status]}`}
      />
      {status}
    </span>
  );
}
