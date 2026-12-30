"use client";

import Link from "next/link";
import { RoleSwitcher } from "@/components/RoleSwitcher";
import { User } from "@/types";

interface HeaderProps {
  user: User | null;
  switchingRole?: boolean;
  onSwitchRole: (role: User["role"]) => void;
}

export function Header({
  user,
  switchingRole = false,
  onSwitchRole,
}: HeaderProps) {
  return (
    <header className="border-b border-[#e5e7eb] bg-[#f8f9fb]">
      <div className="mx-auto flex h-12 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className="text-[14px] font-semibold tracking-tight text-[#1f2328] hover:text-[#1d4f91]"
          >
            Request Manager
          </Link>
          <span className="hidden text-[#d0d7de] sm:inline">/</span>
          <span className="hidden text-[12px] text-[#57606a] sm:inline">
            Internal Demo
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden text-[12px] text-[#57606a] sm:inline">
            Viewing as
          </span>
          <RoleSwitcher
            currentRole={user?.role ?? null}
            disabled={switchingRole}
            onSwitchRole={onSwitchRole}
          />
        </div>
      </div>
    </header>
  );
}
