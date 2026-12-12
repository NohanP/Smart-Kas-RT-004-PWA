import {
  CATEGORY_META,
  PAYMENT_METHOD_LABEL,
  Transaction,
} from "@/types/models";
import { PeriodMode, formatDateId } from "./format";

export function isBeforePeriod(
  tx: Transaction,
  selectedMonth: number,
  selectedYear: number,
  mode: PeriodMode
): boolean {
  if (mode === "YEARLY") {
    return tx.year < selectedYear;
  }
  return (
    tx.year < selectedYear ||
    (tx.year === selectedYear && tx.month < selectedMonth)
  );
}

export function isInPeriod(
  tx: Transaction,
  selectedMonth: number,
  selectedYear: number,
  mode: PeriodMode
): boolean {
  if (mode === "YEARLY") {
    return tx.year === selectedYear;
  }
  return tx.year === selectedYear && tx.month === selectedMonth;
}

export function computePeriodBalances(
  transactions: Transaction[],
  isPettyCash: boolean,
  selectedMonth: number,
  selectedYear: number,
  mode: PeriodMode
) {
  let startingBalance = 0;
  let totalIn = 0;
  let totalOut = 0;
  let inCount = 0;
  let outCount = 0;

  for (const tx of transactions) {
    if (tx.isPettyCash !== isPettyCash) continue;
    if (isBeforePeriod(tx, selectedMonth, selectedYear, mode)) {
      startingBalance += tx.type === "PEMASUKAN" ? tx.amount : -tx.amount;
    } else if (isInPeriod(tx, selectedMonth, selectedYear, mode)) {
      if (tx.type === "PEMASUKAN") {
        totalIn += tx.amount;
        inCount++;
      } else {
        totalOut += tx.amount;
        outCount++;
      }
    }
  }

  const netChange = totalIn - totalOut;
  const endingBalance = startingBalance + netChange;

  return {
    startingBalance,
    totalIn,
    totalOut,
    inCount,
    outCount,
    netChange,
    endingBalance,
  };
}

function escapeCsvCell(val: string | number | null | undefined): string {
  const s = String(val ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

function triggerCsvDownload(filename: string, csvContent: string) {
  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportOperationalCsv(
  transactions: Transaction[],
  periodSlug: string
) {
  const sorted = [...transactions].sort((a, b) => a.dateMillis - b.dateMillis);
  const header = [
    "No",
    "Tanggal",
    "No Kwitansi",
    "Kategori",
    "Perihal Transaksi",
    "Jenis",
    "Warga / Pembayar",
    "Alamat",
    "Metode Pembayaran",
    "Debit / Masuk (Rp)",
    "Kredit / Keluar (Rp)",
    "Dicatat Oleh",
    "Catatan",
  ].join(";");

  const rows = sorted.map((tx, idx) => {
    const isIn = tx.type === "PEMASUKAN";
    return [
      idx + 1,
      escapeCsvCell(formatDateId(tx.dateMillis)),
      escapeCsvCell(tx.receiptNumber),
      escapeCsvCell(CATEGORY_META[tx.category]?.title ?? tx.category),
      escapeCsvCell(tx.title),
      escapeCsvCell(tx.type),
      escapeCsvCell(tx.citizenName ?? "-"),
      escapeCsvCell(tx.address ?? "-"),
      escapeCsvCell(PAYMENT_METHOD_LABEL[tx.paymentMethod]),
      isIn ? tx.amount : 0,
      !isIn ? tx.amount : 0,
      escapeCsvCell(tx.recordedBy),
      escapeCsvCell(tx.notes),
    ].join(";");
  });

  triggerCsvDownload(
    `Laporan_Kas_RT004_${periodSlug}.csv`,
    [header, ...rows].join("\n")
  );
}

export function exportPettyCashCsv(
  transactions: Transaction[],
  periodSlug: string
) {
  const sorted = [...transactions].sort((a, b) => a.dateMillis - b.dateMillis);
  const header = [
    "No",
    "Tanggal",
    "No Bukti BPKK",
    "Pos Beban / Kategori",
    "Uraian Pemakaian",
    "Penerima Dana / Toko",
    "Jenis",
    "Debet / Top Up (Rp)",
    "Kredit / Keluar (Rp)",
    "Dicatat Oleh",
    "Catatan",
  ].join(";");

  const rows = sorted.map((tx, idx) => {
    const isIn = tx.type === "PEMASUKAN";
    return [
      idx + 1,
      escapeCsvCell(formatDateId(tx.dateMillis)),
      escapeCsvCell(tx.bpkkNumber || tx.receiptNumber),
      escapeCsvCell(CATEGORY_META[tx.category]?.title ?? tx.category),
      escapeCsvCell(tx.title),
      escapeCsvCell(tx.recipientPerson ?? "-"),
      escapeCsvCell(isIn ? "TOP UP" : "PENGELUARAN"),
      isIn ? tx.amount : 0,
      !isIn ? tx.amount : 0,
      escapeCsvCell(tx.recordedBy),
      escapeCsvCell(tx.notes),
    ].join(";");
  });

  triggerCsvDownload(
    `Buku_Kas_Kecil_RT004_${periodSlug}.csv`,
    [header, ...rows].join("\n")
  );
}
