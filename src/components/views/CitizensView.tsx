"use client";

import React, { useState } from "react";
import {
  Plus,
  Search,
  Phone,
  Home,
  Store,
  CheckCircle2,
  Clock,
  Receipt,
  CreditCard,
  Pencil,
  Trash2,
  Ticket,
  LayoutGrid,
  List,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import {
  CITIZEN_TYPE_META,
  Citizen,
  CitizenType,
  ROLE_META,
  Transaction,
} from "@/types/models";
import {
  formatRupiah,
  getDefaultDateForPeriod,
  getEffectiveRecordingMonth,
  getMonthName,
} from "@/lib/format";
import { buildCitizensSheet } from "@/lib/reportUtils";
import { ExportMenuButton } from "../ExportMenuButton";
import { ReceiptVoucherModal } from "../ReceiptVoucherModal";
import { DeletionTicketModal } from "../DeletionTicketModal";

export function CitizensView() {
  const {
    activeRole,
    activeProfile,
    citizens,
    transactions,
    selectedMonth,
    selectedYear,
    periodMode,
    addCitizen,
    updateCitizen,
    deleteCitizenDirect,
    addTransaction,
    submitDeletionTicket,
  } = useApp();

  const roleMeta = activeRole ? ROLE_META[activeRole] : null;
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | CitizenType>("ALL");
  const [paidFilter, setPaidFilter] = useState<"ALL" | "PAID" | "UNPAID">(
    "ALL"
  );
  const [viewMode, setViewMode] = useState<"LIST" | "CARD">("LIST");

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [editingCitizen, setEditingCitizen] = useState<Citizen | null>(null);
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);
  const [ticketTarget, setTicketTarget] = useState<Citizen | null>(null);

  // Form fields
  const [name, setName] = useState("");
  const [houseNumber, setHouseNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [type, setType] = useState<CitizenType>("WARGA_TETAP");
  const [monthlyFee, setMonthlyFee] = useState("50000");
  const [notes, setNotes] = useState("");

  // Effective dues check month (in YEARLY mode, checks effective recording month of selectedYear)
  const checkMonth = getEffectiveRecordingMonth(
    selectedMonth,
    selectedYear,
    periodMode
  );
  const checkMonthName = getMonthName(checkMonth);

  const findDuesTx = (citizenId: number): Transaction | undefined =>
    transactions.find(
      (tx) =>
        !tx.isPettyCash &&
        tx.type === "PEMASUKAN" &&
        tx.citizenId === citizenId &&
        tx.month === checkMonth &&
        tx.year === selectedYear
    );

  const citizensWithStatus = citizens.map((c) => {
    const tx = findDuesTx(c.id);
    return {
      citizen: c,
      paidTx: tx ?? null,
      isPaid: Boolean(tx),
    };
  });

  const paidCount = citizensWithStatus.filter((item) => item.isPaid).length;
  const unpaidCount = citizensWithStatus.length - paidCount;

  const q = search.trim().toLowerCase();
  const filtered = citizensWithStatus.filter(({ citizen: c, isPaid }) => {
    if (filterType !== "ALL" && c.type !== filterType) return false;
    if (paidFilter === "PAID" && !isPaid) return false;
    if (paidFilter === "UNPAID" && isPaid) return false;
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.houseNumber.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      (c.notes ?? "").toLowerCase().includes(q)
    );
  });

  const openAddModal = () => {
    setEditingCitizen(null);
    setName("");
    setHouseNumber("");
    setPhone("");
    setType("WARGA_TETAP");
    setMonthlyFee("50000");
    setNotes("");
    setShowModal(true);
  };

  const openEditModal = (c: Citizen) => {
    setEditingCitizen(c);
    setName(c.name);
    setHouseNumber(c.houseNumber);
    setPhone(c.phone);
    setType(c.type);
    setMonthlyFee(String(c.monthlyFee));
    setNotes(c.notes ?? "");
    setShowModal(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !houseNumber.trim()) return;
    const fee =
      Number(monthlyFee.replace(/\D/g, "")) ||
      CITIZEN_TYPE_META[type].defaultFee;

    if (editingCitizen) {
      updateCitizen({
        ...editingCitizen,
        name: name.trim(),
        houseNumber: houseNumber.trim(),
        phone: phone.trim(),
        type,
        monthlyFee: fee,
        notes: notes.trim(),
      });
    } else {
      addCitizen({
        name: name.trim(),
        houseNumber: houseNumber.trim(),
        phone: phone.trim(),
        type,
        monthlyFee: fee,
        notes: notes.trim(),
        isActive: true,
      });
    }
    setShowModal(false);
    setEditingCitizen(null);
  };

  const handleQuickMarkPaid = (c: Citizen) => {
    const isBusiness = c.type === "PELAKU_USAHA" || c.type === "WARUNG_PKL";
    addTransaction({
      title: `Iuran ${checkMonthName} ${selectedYear} - ${c.name}`,
      amount: c.monthlyFee,
      type: "PEMASUKAN",
      category: isBusiness ? "IURAN_USAHA" : "IURAN_WARGA",
      citizenId: c.id,
      citizenName: c.name,
      address: c.houseNumber,
      month: checkMonth,
      year: selectedYear,
      dateMillis: getDefaultDateForPeriod(checkMonth, selectedYear),
      recordedBy: activeProfile?.name ?? "Bendahara RT",
      paymentMethod: "TUNAI",
      isApprovedByKetua: true,
      notes: `Pembayaran iuran rutin ${checkMonthName} ${selectedYear}`,
      isPettyCash: false,
    });
  };

  const handleDelete = (c: Citizen) => {
    if (roleMeta?.canDirectlyDelete) {
      if (confirm(`Hapus data warga "${c.name}" secara permanen?`)) {
        deleteCitizenDirect(c.id);
      }
    } else if (roleMeta?.canSubmitDeletionTicket) {
      setTicketTarget(c);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Data Warga & Status Iuran
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Status Iuran {checkMonthName} {selectedYear}:{" "}
            <strong className="text-emerald-600 dark:text-emerald-400">
              {paidCount} Lunas
            </strong>{" "}
            •{" "}
            <strong className="text-amber-600 dark:text-amber-400">
              {unpaidCount} Belum Bayar
            </strong>{" "}
            (Total {citizens.length} KK/Unit)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportMenuButton
            label="Ekspor Warga"
            filenameBase={`Data_Warga_RT004_${checkMonthName}_${selectedYear}`}
            getSheet={() => {
              const paidIds = new Set(
                citizensWithStatus
                  .filter((item) => item.isPaid)
                  .map((item) => item.citizen.id)
              );
              return buildCitizensSheet(
                filtered.map((item) => item.citizen),
                paidIds,
                `${checkMonthName} ${selectedYear}`
              );
            }}
          />
          {roleMeta?.canManageCitizens && (
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] dark:bg-[#86D3B6] dark:text-[#003827] text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Warga
            </button>
          )}
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama warga, warung, no rumah, atau telepon..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A0D10] text-sm focus:outline-none focus:ring-2 focus:ring-[#134B70]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              title="Hapus pencarian"
              className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value as "ALL" | CitizenType)}
          className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A0D10] text-sm"
        >
          <option value="ALL">Semua Kategori</option>
          {(Object.keys(CITIZEN_TYPE_META) as CitizenType[]).map((k) => (
            <option key={k} value={k}>
              {CITIZEN_TYPE_META[k].label}
            </option>
          ))}
        </select>
      </div>

      {/* Payment Status Filter Chips & View Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setPaidFilter("ALL")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              paidFilter === "ALL"
                ? "bg-[#134B70] text-white border-[#134B70] dark:bg-[#86D3B6] dark:text-[#003827]"
                : "bg-white dark:bg-[#0A0D10] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800"
            }`}
          >
            Semua Status ({citizens.length})
          </button>
          <button
            type="button"
            onClick={() => setPaidFilter("PAID")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              paidFilter === "PAID"
                ? "bg-emerald-600 text-white border-emerald-600"
                : "bg-white dark:bg-[#0A0D10] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800"
            }`}
          >
            Lunas ({paidCount})
          </button>
          <button
            type="button"
            onClick={() => setPaidFilter("UNPAID")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              paidFilter === "UNPAID"
                ? "bg-amber-500 text-white border-amber-500"
                : "bg-white dark:bg-[#0A0D10] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800"
            }`}
          >
            Belum Bayar ({unpaidCount})
          </button>
        </div>

        {/* View Mode Toggle: List / Kartu */}
        <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A0D10] p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("LIST")}
            title="Tampilan List Ringkas"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === "LIST"
                ? "bg-[#134B70] text-white dark:bg-[#86D3B6] dark:text-[#003827]"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>List</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("CARD")}
            title="Tampilan Kartu"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === "CARD"
                ? "bg-[#134B70] text-white dark:bg-[#86D3B6] dark:text-[#003827]"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Kartu</span>
          </button>
        </div>
      </div>

      {/* Citizens List / Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
          Tidak ada data warga / pelaku usaha yang sesuai filter.
        </div>
      ) : viewMode === "LIST" ? (
        <div className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200/80 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 font-bold uppercase text-[11px] border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-3 w-10 text-center">No</th>
                  <th className="py-3 px-3">Nama & Alamat</th>
                  <th className="py-3 px-3 hidden sm:table-cell">Kategori</th>
                  <th className="py-3 px-3 text-right">Iuran/Bln</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filtered.map(({ citizen: c, isPaid, paidTx }, idx) => (
                  <tr
                    key={c.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors"
                  >
                    <td className="py-2.5 px-3 text-center text-slate-400 font-mono">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">
                          {c.name}
                        </span>
                        {!c.isActive && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 dark:bg-slate-800">
                            Nonaktif
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {c.houseNumber}
                        {c.phone ? ` • ${c.phone}` : ""}
                      </p>
                    </td>
                    <td className="py-2.5 px-3 hidden sm:table-cell text-slate-600 dark:text-slate-300">
                      {CITIZEN_TYPE_META[c.type].label}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold tabular-nums whitespace-nowrap text-slate-900 dark:text-white">
                      {formatRupiah(c.monthlyFee)}
                    </td>
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isPaid
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}
                      >
                        {isPaid ? "LUNAS" : "BELUM"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        {isPaid && paidTx ? (
                          <button
                            type="button"
                            onClick={() => setReceiptTx(paidTx)}
                            title="Lihat Kwitansi"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[#134B70] dark:text-[#86D3B6] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          roleMeta?.canRecordTransaction &&
                          c.isActive && (
                            <button
                              type="button"
                              onClick={() => handleQuickMarkPaid(c)}
                              title="Tandai Lunas"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#266E54] hover:bg-[#1e5843] text-white text-[11px] font-bold cursor-pointer"
                            >
                              <CreditCard className="w-3 h-3" />
                              <span className="hidden md:inline">Lunas</span>
                            </button>
                          )
                        )}
                        {roleMeta?.canManageCitizens && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(c)}
                              title="Edit Data Warga"
                              className="p-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800/70 text-[#266E54] dark:text-[#86D3B6] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {(roleMeta.canDirectlyDelete ||
                              roleMeta.canSubmitDeletionTicket) && (
                              <button
                                type="button"
                                onClick={() => handleDelete(c)}
                                title={
                                  roleMeta.canDirectlyDelete
                                    ? "Hapus Warga"
                                    : "Ajukan Tiket Hapus"
                                }
                                className={`p-1.5 rounded-lg border cursor-pointer ${
                                  roleMeta.canDirectlyDelete
                                    ? "border-red-200 dark:border-red-900/70 text-red-600 dark:text-red-400 hover:bg-red-50"
                                    : "border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-400 hover:bg-amber-50"
                                }`}
                              >
                                {roleMeta.canDirectlyDelete ? (
                                  <Trash2 className="w-3.5 h-3.5" />
                                ) : (
                                  <Ticket className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map(({ citizen: c, isPaid, paidTx }) => {
            const isBusiness =
              c.type === "PELAKU_USAHA" || c.type === "WARUNG_PKL";
            return (
              <div
                key={c.id}
                className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        isBusiness
                          ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400"
                          : "bg-[#C8ECE6] text-[#134B70] dark:bg-[#13384D] dark:text-[#86D3B6]"
                      }`}
                    >
                      {isBusiness ? (
                        <Store className="w-5 h-5" />
                      ) : (
                        <Home className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                          {c.name}
                        </h3>
                        {!c.isActive && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            Nonaktif
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#134B70] dark:text-[#86D3B6] font-medium mt-0.5">
                        {CITIZEN_TYPE_META[c.type].label}
                      </p>
                    </div>
                  </div>

                  {/* Dues Status Badge (Matching Android CitizenCard) */}
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-xl shrink-0 ${
                      isPaid
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    }`}
                  >
                    {isPaid ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                    {isPaid ? "LUNAS" : "BELUM"}
                  </span>
                </div>

                <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <Home className="w-3.5 h-3.5 shrink-0" />
                    <span>{c.houseNumber}</span>
                  </div>
                  {c.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      <span>{c.phone}</span>
                    </div>
                  )}
                  {c.notes && (
                    <p className="text-[11px] text-slate-400 italic">
                      Catatan: {c.notes}
                    </p>
                  )}
                </div>

                {/* Tarif & Quick Payment / Kwitansi Row */}
                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="block text-[10px] text-slate-400">
                      Tarif Iuran / Bulan
                    </span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {formatRupiah(c.monthlyFee)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isPaid && paidTx ? (
                      <button
                        type="button"
                        onClick={() => setReceiptTx(paidTx)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#134B70] dark:text-[#86D3B6] hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>Kwitansi {checkMonthName}</span>
                      </button>
                    ) : (
                      roleMeta?.canRecordTransaction &&
                      c.isActive && (
                        <button
                          type="button"
                          onClick={() => handleQuickMarkPaid(c)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#266E54] hover:bg-[#1e5843] text-white text-xs font-bold shadow-sm cursor-pointer"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Tandai Lunas</span>
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Admin Manage Row: Aktif/Nonaktif, Edit, Hapus/Tiket */}
                {roleMeta?.canManageCitizens && (
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() =>
                        updateCitizen({ ...c, isActive: !c.isActive })
                      }
                      className="text-xs font-semibold text-[#134B70] dark:text-[#86D3B6] hover:underline cursor-pointer"
                    >
                      {c.isActive ? "Nonaktifkan" : "Aktifkan"}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(c)}
                        title="Edit Data Warga"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-emerald-200 dark:border-emerald-800/70 text-[#266E54] dark:text-[#86D3B6] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      {(roleMeta.canDirectlyDelete ||
                        roleMeta.canSubmitDeletionTicket) && (
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          title={
                            roleMeta.canDirectlyDelete
                              ? "Hapus Warga (Hak Ketua RT)"
                              : "Ajukan Tiket Hapus"
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                            roleMeta.canDirectlyDelete
                              ? "border-red-200 dark:border-red-900/70 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                              : "border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                          }`}
                        >
                          {roleMeta.canDirectlyDelete ? (
                            <Trash2 className="w-3.5 h-3.5" />
                          ) : (
                            <Ticket className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {roleMeta.canDirectlyDelete ? "Hapus" : "Tiket"}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Citizen Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#0A0D10] rounded-3xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">
                {editingCitizen
                  ? "Edit Data Warga / Pelaku Usaha"
                  : "Tambah Warga / Pelaku Usaha"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  setEditingCitizen(null);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nama Lengkap / Nama Toko / Usaha
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Bpk. Budi Santoso / Toko Berkah"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Alamat / No. Rumah / Blok
                </label>
                <input
                  required
                  value={houseNumber}
                  onChange={(e) => setHouseNumber(e.target.value)}
                  placeholder="Contoh: Jl. Jati Raya No. 01"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Kategori Kepesertaan
                  </label>
                  <select
                    value={type}
                    onChange={(e) => {
                      const t = e.target.value as CitizenType;
                      setType(t);
                      if (!editingCitizen) {
                        setMonthlyFee(String(CITIZEN_TYPE_META[t].defaultFee));
                      }
                    }}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {(Object.keys(CITIZEN_TYPE_META) as CitizenType[]).map(
                      (k) => (
                        <option key={k} value={k}>
                          {CITIZEN_TYPE_META[k].label}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Iuran Bulanan (Rp)
                  </label>
                  <input
                    required
                    inputMode="numeric"
                    value={monthlyFee}
                    onChange={(e) =>
                      setMonthlyFee(e.target.value.replace(/\D/g, ""))
                    }
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  No. HP / WhatsApp (Opsional)
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingCitizen(null);
                  }}
                  className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] text-white font-semibold text-sm cursor-pointer"
                >
                  {editingCitizen ? "Simpan Perubahan" : "Simpan Warga"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Kwitansi Preview Modal */}
      <ReceiptVoucherModal
        transaction={receiptTx}
        onClose={() => setReceiptTx(null)}
      />

      {/* Citizen Deletion Ticket Modal */}
      <DeletionTicketModal
        isOpen={Boolean(ticketTarget)}
        targetTitle={
          ticketTarget
            ? `${ticketTarget.name} (${ticketTarget.houseNumber})`
            : ""
        }
        targetAmount={ticketTarget?.monthlyFee ?? 0}
        targetLabel="data warga"
        onClose={() => setTicketTarget(null)}
        onSubmit={(reason) => {
          if (!ticketTarget) return;
          submitDeletionTicket({
            targetType: "CITIZEN",
            targetId: ticketTarget.id,
            targetTitle: `${ticketTarget.name} (${ticketTarget.houseNumber})`,
            targetAmount: ticketTarget.monthlyFee,
            targetDateMillis: ticketTarget.createdAtMillis,
            reason,
          });
          setTicketTarget(null);
          alert("Tiket penghapusan data warga dikirim ke Ketua RT.");
        }}
      />
    </div>
  );
}
