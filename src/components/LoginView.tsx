"use client";

import React, { useState } from "react";
import {
  ShieldCheck,
  Landmark,
  ClipboardList,
  Lock,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { ROLE_META, UserRole } from "@/types/models";
import { useApp } from "@/lib/store";

const ROLES: UserRole[] = ["KETUA_RT", "BENDAHARA_RT", "SEKRETARIS_RT"];

function RoleIcon({ role }: { role: UserRole }) {
  if (role === "KETUA_RT") return <ShieldCheck className="w-6 h-6" />;
  if (role === "BENDAHARA_RT") return <Landmark className="w-6 h-6" />;
  return <ClipboardList className="w-6 h-6" />;
}

export function LoginView() {
  const { login, profiles } = useApp();
  const [selectedRole, setSelectedRole] = useState<UserRole>("KETUA_RT");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (pin.trim().length !== 4) {
      setError("Masukkan PIN 4 digit angka.");
      return;
    }
    try {
      const ok = await login(selectedRole, pin);
      if (!ok) setError("PIN salah.");
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "Tidak dapat menghubungi server Neon."
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#EEF8F6] dark:bg-black">
      <div className="w-full max-w-md bg-white dark:bg-[#0A0D10] rounded-3xl shadow-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-br from-[#134B70] to-[#3B6790] p-6 text-white text-center">
          <div className="w-20 h-20 mx-auto mb-3 rounded-2xl bg-[#C8ECE6] p-1 shadow-lg border-2 border-white/30 overflow-hidden flex items-center justify-center">
            <img
              src="/logo-rt004.webp"
              alt="Logo RT 004 / RW 08"
              className="w-full h-full object-contain rounded-xl"
            />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Kas Pintar RT004/08</h1>
          <p className="text-xs text-sky-100 mt-1">
            RT 004 / RW 08 Kelurahan Jati, Pulogadung, Jakarta Timur
          </p>
          <span className="inline-block mt-3 text-[11px] font-medium px-3 py-1 rounded-full bg-white/15 text-[#86D3B6]">
            Progressive Web App • Neon PostgreSQL Online
          </span>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
              Pilih Peran Pengurus
            </label>
            <div className="space-y-2.5">
              {ROLES.map((role) => {
                const meta = ROLE_META[role];
                const profile = profiles.find((p) => p.role === role);
                const active = selectedRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      setSelectedRole(role);
                      setError("");
                    }}
                    className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all flex items-center gap-3.5 ${
                      active
                        ? "border-[#134B70] bg-[#E8F4F8] dark:border-[#86D3B6] dark:bg-[#13384D]/50"
                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <div
                      className={`p-2.5 rounded-xl ${
                        active
                          ? "bg-[#134B70] text-white dark:bg-[#86D3B6] dark:text-[#003827]"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400"
                      }`}
                    >
                      <RoleIcon role={role} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {meta.title}
                        </span>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {meta.badgeLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {profile?.name ?? meta.defaultName}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              PIN Pengurus (4 Digit)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPin ? "text" : "password"}
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "").slice(0, 4);
                  setPin(val);
                  setError("");
                }}
                placeholder="Masukkan PIN pengurus"
                className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white tracking-[0.5em] font-bold text-center focus:outline-none focus:ring-2 focus:ring-[#134B70] dark:focus:ring-[#86D3B6]"
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                title={showPin ? "Sembunyikan PIN" : "Tampilkan PIN"}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                {showPin ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {error && (
              <div className="mt-2 flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] dark:bg-[#86D3B6] dark:hover:bg-[#6ec4a3] text-white dark:text-[#003827] font-semibold text-sm shadow-md transition-colors cursor-pointer"
          >
            Masuk sebagai {ROLE_META[selectedRole].title}
          </button>

          <p className="text-[11px] text-center text-slate-400">
            PIN diverifikasi oleh server • Ketua RT dapat mengubah PIN pengurus setelah masuk.
          </p>
        </form>
      </div>
    </div>
  );
}
