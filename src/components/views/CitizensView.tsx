"use client";

import React, { useState } from "react";
import { Plus, Search, Phone, Home, Trash2, Ticket, X } from "lucide-react";
import { useApp } from "@/lib/store";
import {
  CITIZEN_TYPE_META,
  Citizen,
  CitizenType,
  ROLE_META,
} from "@/types/models";
import { formatRupiah } from "@/lib/format";

export function CitizensView() {
  const {
    activeRole,
    citizens,
    addCitizen,
    updateCitizen,
    deleteCitizenDirect,
    submitDeletionTicket,
  } = useApp();

  const roleMeta = activeRole ? ROLE_META[activeRole] : null;
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | CitizenType>("ALL");
  const [showModal, setShowModal] = useState(false);

  const [name, setName] = useState("");
  const [houseNumber, setHouseNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [type, setType] = useState<CitizenType>("WARGA_TETAP");
  const [monthlyFee, setMonthlyFee] = useState("50000");
  const [notes, setNotes] = useState("");

  const filtered = citizens.filter(
    (c) =>
      (filterType === "ALL" || c.type === filterType) &&
      (c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.houseNumber.toLowerCase().includes(search.toLowerCase()) ||
        c.phone.includes(search))
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !houseNumber.trim()) return;
    addCitizen({
      name: name.trim(),
      houseNumber: houseNumber.trim(),
      phone: phone.trim(),
      type,
      monthlyFee: Number(monthlyFee.replace(/\D/g, "")) || CITIZEN_TYPE_META[type].defaultFee,
      notes: notes.trim(),
      isActive: true,
    });
    setName("");
    setHouseNumber("");
    setPhone("");
    setNotes("");
    setShowModal(false);
  };

  const handleDelete = (c: Citizen) => {
    if (roleMeta?.canDirectlyDelete) {
      if (confirm(`Hapus data warga "${c.name}"?`)) {
        deleteCitizenDirect(c.id);
      }
    } else if (roleMeta?.canSubmitDeletionTicket) {
      const reason = prompt(`Alasan pengajuan tiket hapus untuk warga "${c.name}":`);
      if (reason && reason.trim()) {
        submitDeletionTicket({
          targetType: "CITIZEN",
          targetId: c.id,
          targetTitle: `${c.name} (${c.houseNumber})`,
          targetAmount: c.monthlyFee,
          targetDateMillis: c.createdAtMillis,
          reason: reason.trim(),
        });
        alert("Tiket penghapusan data warga dikirim ke Ketua RT.");
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Data Warga & Pelaku Usaha
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total {citizens.length} terdaftar • {citizens.filter((c) => c.isActive).length} aktif
          </p>
        </div>
        {roleMeta?.canManageCitizens && (
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#134B70] hover:bg-[#0e3a57] dark:bg-[#86D3B6] dark:text-[#003827] text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tambah Warga
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, nomor rumah, atau telepon..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A0D10] text-sm"
          />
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl bg-white dark:bg-[#0A0D10] border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                    {c.name}
                  </h3>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      c.isActive
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {c.isActive ? "Aktif" : "Nonaktif"}
                  </span>
                </div>
                <p className="text-xs text-[#134B70] dark:text-[#86D3B6] font-medium mt-0.5">
                  {CITIZEN_TYPE_META[c.type].label}
                </p>
              </div>
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {formatRupiah(c.monthlyFee)}/bln
              </span>
            </div>

            <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5" />
                <span>{c.houseNumber}</span>
              </div>
              {c.phone && (
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  <span>{c.phone}</span>
                </div>
              )}
            </div>

            {roleMeta?.canManageCitizens && (
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => updateCitizen({ ...c, isActive: !c.isActive })}
                  className="text-xs font-semibold text-[#134B70] dark:text-[#86D3B6] hover:underline cursor-pointer"
                >
                  {c.isActive ? "Nonaktifkan" : "Aktifkan"}
                </button>
                <button
                  onClick={() => handleDelete(c)}
                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  title={roleMeta.canDirectlyDelete ? "Hapus" : "Ajukan Tiket Hapus"}
                >
                  {roleMeta.canDirectlyDelete ? (
                    <Trash2 className="w-4 h-4" />
                  ) : (
                    <Ticket className="w-4 h-4" />
                  )}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#0A0D10] rounded-3xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">
                Tambah Warga / Pelaku Usaha
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Nama Lengkap / Usaha</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Alamat / No. Rumah</label>
                <input
                  required
                  value={houseNumber}
                  onChange={(e) => setHouseNumber(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Kategori</label>
                  <select
                    value={type}
                    onChange={(e) => {
                      const t = e.target.value as CitizenType;
                      setType(t);
                      setMonthlyFee(String(CITIZEN_TYPE_META[t].defaultFee));
                    }}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {(Object.keys(CITIZEN_TYPE_META) as CitizenType[]).map((k) => (
                      <option key={k} value={k}>
                        {CITIZEN_TYPE_META[k].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Iuran Bulanan (Rp)</label>
                  <input
                    required
                    inputMode="numeric"
                    value={monthlyFee}
                    onChange={(e) => setMonthlyFee(e.target.value.replace(/\D/g, ""))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">No. HP / WhatsApp</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#134B70] text-white font-semibold text-sm cursor-pointer"
              >
                Simpan Warga
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
