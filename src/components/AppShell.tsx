"use client";

import React, { useState } from "react";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Coins,
  Users,
  FileBarChart2,
  Ticket,
  LogOut,
  Moon,
  Sun,
  Settings,
  X,
  Calendar,
  ChevronLeft,
  ChevronRight,
  DatabaseBackup,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { formatPeriodLabel } from "@/lib/format";
import { ROLE_META, UserProfile, UserRole } from "@/types/models";
import { MonthYearPickerModal } from "./MonthYearPickerModal";
import { BackupRestoreModal } from "./BackupRestoreModal";
import { DashboardView } from "./views/DashboardView";
import { TransactionsView } from "./views/TransactionsView";
import { PettyCashView } from "./views/PettyCashView";
import { CitizensView } from "./views/CitizensView";
import { ReportView } from "./views/ReportView";
import { TicketsView } from "./views/TicketsView";

const NAV_ITEMS = [
  { id: "dashboard", label: "Beranda", icon: LayoutDashboard },
  { id: "transactions", label: "Arus Kas", icon: ArrowLeftRight },
  { id: "pettycash", label: "Kas Kecil", icon: Coins },
  { id: "citizens", label: "Warga", icon: Users },
  { id: "report", label: "Rekapitulasi", icon: FileBarChart2 },
  { id: "tickets", label: "Tiket", icon: Ticket },
];

export function AppShell() {
  const {
    activeRole,
    activeProfile,
    selectedMonth,
    selectedYear,
    periodMode,
    setPeriod,
    prevPeriod,
    nextPeriod,
    showPeriodPicker,
    openPeriodPicker,
    closePeriodPicker,
    theme,
    toggleTheme,
    logout,
    tickets,
    profiles,
    updateUserProfile,
    syncError,
    updatePin,
  } = useApp();

  const [activeTab, setActiveTab] = useState("dashboard");
  const [showSettings, setShowSettings] = useState(false);
  const [showBackup, setShowBackup] = useState(false);
  const [pinDrafts, setPinDrafts] = useState<Record<UserRole, string>>({
    KETUA_RT: "",
    BENDAHARA_RT: "",
    SEKRETARIS_RT: "",
  });
  const [profileDrafts, setProfileDrafts] =
    useState<UserProfile[]>(profiles);

  const roleMeta = activeRole ? ROLE_META[activeRole] : null;
  const pendingCount = tickets.filter((t) => t.status === "PENDING").length;

  const handleSavePin = async (role: UserRole) => {
    const ok = await updatePin(role, pinDrafts[role] ?? "");
    if (ok) {
      alert(`PIN ${ROLE_META[role].title} berhasil diperbarui.`);
      setPinDrafts((prev) => ({ ...prev, [role]: "" }));
    } else {
      alert(
        /^\d{4}$/.test(pinDrafts[role] ?? "")
          ? "PIN tidak dapat disimpan ke Neon. Periksa koneksi."
          : "PIN harus berupa 4 digit angka."
      );
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#EEF8F6] dark:bg-black text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:sticky md:top-0 md:h-screen md:overflow-y-auto bg-white dark:bg-[#0A0D10] border-r border-slate-200 dark:border-slate-800 p-4 no-print">
        <div className="px-2 py-3 mb-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
          <img
            src="/logo-rt004.webp"
            alt="Logo RT 004"
            className="w-11 h-11 rounded-xl object-contain bg-[#C8ECE6] p-0.5 border border-[#90D9CE] shrink-0"
          />
          <div className="min-w-0">
            <h1 className="font-bold text-base leading-tight text-[#134B70] dark:text-[#86D3B6] truncate">
              Kas Pintar RT004/08
            </h1>
            <p className="text-[11px] text-slate-500 truncate">
              RW 08 Jati, Pulogadung
            </p>
          </div>
        </div>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#134B70] text-white dark:bg-[#86D3B6] dark:text-[#003827]"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.id === "tickets" && pendingCount > 0 && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-500 text-white">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={logout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Keluar / Ganti Peran
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#0A0D10]/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo-rt004.webp"
              alt="Logo RT 004"
              className="md:hidden w-9 h-9 rounded-xl object-contain bg-[#C8ECE6] p-0.5 border border-[#90D9CE] shrink-0"
            />
            <span className="md:hidden font-bold text-sm text-[#134B70] dark:text-[#86D3B6] shrink-0">
              Kas RT 004
            </span>
            <div className="flex items-center gap-2 min-w-0">
              {activeProfile?.name && (
                <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {activeProfile.name}
                </span>
              )}
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#E8F4F8] text-[#134B70] dark:bg-[#13384D] dark:text-[#86D3B6] shrink-0">
                {roleMeta?.title}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Android-style Calendar Period Trigger */}
            <div className="flex items-center rounded-xl border border-[#C8ECE6] dark:border-slate-700 bg-[#EEF8F6]/70 dark:bg-slate-900 p-0.5">
              <button
                type="button"
                onClick={prevPeriod}
                title={
                  periodMode === "YEARLY"
                    ? "Tahun Sebelumnya"
                    : "Bulan Sebelumnya"
                }
                className="p-1.5 rounded-lg text-[#134B70] dark:text-[#86D3B6] hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={openPeriodPicker}
                title="Pilih Periode dari Kalender"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-xs font-bold text-[#134B70] dark:text-[#86D3B6] cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {formatPeriodLabel(selectedMonth, selectedYear, periodMode)}
                </span>
              </button>
              <button
                type="button"
                onClick={nextPeriod}
                title={
                  periodMode === "YEARLY"
                    ? "Tahun Berikutnya"
                    : "Bulan Berikutnya"
                }
                className="p-1.5 rounded-lg text-[#134B70] dark:text-[#86D3B6] hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {activeRole === "KETUA_RT" && (
              <button
                type="button"
                onClick={() => setShowBackup(true)}
                title="Backup & Impor Seluruh Data (Ketua RT)"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-[#134B70] dark:text-[#86D3B6] cursor-pointer"
              >
                <DatabaseBackup className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={toggleTheme}
              title="Ganti Tema"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer"
            >
              {theme === "light" ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4 text-amber-400" />
              )}
            </button>

            <button
              onClick={() => {
                setPinDrafts({
                  KETUA_RT: "",
                  BENDAHARA_RT: "",
                  SEKRETARIS_RT: "",
                });
                setProfileDrafts(profiles);
                setShowSettings(true);
              }}
              title="Pengaturan"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              onClick={logout}
              title="Keluar"
              className="md:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-red-500 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Active View */}
        <main className="flex-1 p-4 md:p-6 pb-24 md:pb-6 max-w-5xl w-full mx-auto">
          {syncError && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
            >
              Sinkronisasi Neon gagal: {syncError}
            </div>
          )}
          {activeTab === "dashboard" && <DashboardView onNavigate={setActiveTab} />}
          {activeTab === "transactions" && <TransactionsView />}
          {activeTab === "pettycash" && <PettyCashView />}
          {activeTab === "citizens" && <CitizensView />}
          {activeTab === "report" && <ReportView />}
          {activeTab === "tickets" && <TicketsView />}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-[#0A0D10] border-t border-slate-200 dark:border-slate-800 grid grid-cols-6 py-1.5 px-1 no-print">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-medium cursor-pointer ${
                active
                  ? "text-[#134B70] dark:text-[#86D3B6] font-bold"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="truncate">{item.label}</span>
              {item.id === "tickets" && pendingCount > 0 && (
                <span className="absolute top-0.5 right-2 w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] flex items-center justify-center font-bold">
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Settings / PIN Manager Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#0A0D10] rounded-3xl border border-slate-200 dark:border-slate-800 p-5 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">
                Pengaturan & Keamanan
              </h3>
              <button
                onClick={() => setShowSettings(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {roleMeta?.canManageAllPasswords ? (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Kelola PIN Pengurus (4 Digit)
                </p>
                {(["KETUA_RT", "BENDAHARA_RT", "SEKRETARIS_RT"] as UserRole[]).map(
                  (r) => (
                    <div key={r} className="flex items-center gap-2">
                      <span className="text-xs font-medium flex-1">
                        {ROLE_META[r].title}
                      </span>
                      <input
                        type="password"
                        maxLength={4}
                        value={pinDrafts[r] ?? ""}
                        onChange={(e) =>
                          setPinDrafts((prev) => ({
                            ...prev,
                            [r]: e.target.value.replace(/\D/g, "").slice(0, 4),
                          }))
                        }
                        placeholder="PIN baru"
                        className="w-20 text-center p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                      />
                      <button
                        onClick={() => handleSavePin(r)}
                        className="px-3 py-1.5 rounded-lg bg-[#134B70] text-white text-xs font-semibold cursor-pointer"
                      >
                        Simpan
                      </button>
                    </div>
                  )
                )}
                <p className="text-[11px] text-slate-500">
                  PIN baru disimpan dalam bentuk hash di Neon dan tidak dapat dibaca kembali.
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Hanya Ketua RT yang memiliki hak akses untuk mengubah PIN dan profil identitas seluruh pengurus.
              </p>
            )}

            {roleMeta?.canEditUserProfiles && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Edit Profil Pengurus RT (Identitas & Tanda Tangan)
                </p>
                {profileDrafts.map((prof) => (
                  <div
                    key={prof.role}
                    className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <p className="text-xs font-bold text-[#134B70] dark:text-[#86D3B6]">
                      {ROLE_META[prof.role].title}
                    </p>
                    <input
                      type="text"
                      value={prof.name}
                      onChange={(e) =>
                        setProfileDrafts((prev) =>
                          prev.map((item) =>
                            item.role === prof.role
                              ? { ...item, name: e.target.value }
                              : item
                          )
                        )
                      }
                      placeholder="Nama Lengkap Pejabat"
                      className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={prof.phone}
                        onChange={(e) =>
                          setProfileDrafts((prev) =>
                            prev.map((item) =>
                              item.role === prof.role
                                ? { ...item, phone: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="No. HP / WhatsApp"
                        className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                      <input
                        type="email"
                        value={prof.email}
                        onChange={(e) =>
                          setProfileDrafts((prev) =>
                            prev.map((item) =>
                              item.role === prof.role
                                ? { ...item, email: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="Email"
                        className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!prof.name.trim()) return;
                        updateUserProfile({
                          ...prof,
                          name: prof.name.trim(),
                        });
                        alert(
                          `Profil ${ROLE_META[prof.role].title} berhasil diperbarui.`
                        );
                      }}
                      className="w-full py-1.5 rounded-lg bg-[#266E54] hover:bg-[#1e5843] text-white text-xs font-semibold cursor-pointer"
                    >
                      Simpan Profil {ROLE_META[prof.role].title}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {activeRole === "KETUA_RT" && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Backup & Pemulihan Data (Ketua RT)
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowSettings(false);
                    setShowBackup(true);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <DatabaseBackup className="w-4 h-4 text-[#86D3B6]" />
                  <span>Ekspor & Impor (Backup) Seluruh Data</span>
                </button>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs font-semibold text-slate-500 uppercase">
                Database
              </p>
              <p className="text-xs text-slate-500">
                Data utama tersimpan di Neon PostgreSQL RT 004. Browser menyimpan salinan lokal untuk dukungan offline.
              </p>
            </div>
          </div>
        </div>
      )}
      {/* Ketua RT Full Data Backup & Restore Modal */}
      <BackupRestoreModal
        isOpen={showBackup}
        onClose={() => setShowBackup(false)}
      />

      {/* Month & Year Calendar Picker Modal (Android Style) */}
      <MonthYearPickerModal
        isOpen={showPeriodPicker}
        currentMonth={selectedMonth}
        currentYear={selectedYear}
        currentMode={periodMode}
        onSelectPeriod={setPeriod}
        onClose={closePeriodPicker}
      />
    </div>
  );
}
