"use client";

import React from "react";
import { useApp } from "@/lib/store";
import { LoginView } from "@/components/LoginView";
import { AppShell } from "@/components/AppShell";

export default function HomePage() {
  const { hydrated, activeRole } = useApp();

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EEF8F6] dark:bg-black">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 mx-auto rounded-full border-4 border-[#134B70] border-t-transparent animate-spin" />
          <p className="text-xs font-medium text-slate-500">
            Memuat Kas Pintar RT 004...
          </p>
        </div>
      </div>
    );
  }

  if (!activeRole) {
    return <LoginView />;
  }

  return <AppShell />;
}
