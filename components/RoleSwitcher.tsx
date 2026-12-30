"use client";

import { UserRole } from "@/types";

const ROLES: UserRole[] = ["Creator", "Reviewer"];

interface RoleSwitcherProps {
  currentRole: UserRole | null;
  disabled?: boolean;
  onSwitchRole: (role: UserRole) => void;
}

export function RoleSwitcher({
  currentRole,
  disabled = false,
  onSwitchRole,
}: RoleSwitcherProps) {
  return (
    <div
      className="inline-flex overflow-hidden rounded border border-[#d0d7de] bg-white"
      role="group"
      aria-label="Demo role switcher"
    >
      {ROLES.map((role, index) => {
        const isActive = currentRole === role;
        return (
          <button
            key={role}
            type="button"
            disabled={disabled}
            onClick={() => onSwitchRole(role)}
            aria-pressed={isActive}
            className={`cursor-pointer px-2.5 py-1 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
              index > 0 ? "border-l border-[#d0d7de]" : ""
            } ${
              isActive
                ? "bg-[#f0f4f8] text-[#1d4f91]"
                : "bg-white text-[#57606a] hover:bg-[#f6f8fa] hover:text-[#1f2328]"
            }`}
          >
            {role}
          </button>
        );
      })}
    </div>
  );
}
