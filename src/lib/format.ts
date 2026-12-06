export const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function formatRupiah(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat("id-ID").format(abs);
  return amount < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatDateId(millis: number): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(millis));
}

export function formatDateTimeId(millis: number): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(millis));
}

export type PeriodMode = "MONTHLY" | "YEARLY";

export function getMonthName(month: number): string {
  return MONTH_NAMES_ID[month - 1] ?? `Bulan ${month}`;
}

export function formatPeriodLabel(
  month: number,
  year: number,
  mode: PeriodMode = "MONTHLY"
): string {
  return mode === "YEARLY" ? `Tahun ${year}` : `${getMonthName(month)} ${year}`;
}

export function getEffectiveRecordingMonth(
  selectedMonth: number,
  selectedYear: number,
  mode: PeriodMode
): number {
  if (mode === "MONTHLY") return selectedMonth;
  const now = new Date();
  return now.getFullYear() === selectedYear ? now.getMonth() + 1 : selectedMonth;
}

export function getDefaultDateForPeriod(month: number, year: number): number {
  const now = new Date();
  if (now.getMonth() + 1 === month && now.getFullYear() === year) {
    return now.getTime();
  }
  const maxDays = new Date(year, month, 0).getDate();
  const clampedDay = Math.min(now.getDate(), maxDays);
  return new Date(year, month - 1, clampedDay, 12, 0, 0).getTime();
}

export function generateSyncId(): string {
  return `TX-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

export function generateReceiptNumber(month: number, year: number): string {
  const mm = String(month).padStart(2, "0");
  const rand = String(Math.floor(100 + Math.random() * 900));
  return `KWT/${year}/${mm}/${rand}`;
}

export function generateBpkkNumber(month: number, year: number): string {
  const mm = String(month).padStart(2, "0");
  const rand = String(Math.floor(100 + Math.random() * 900));
  return `BPKK/${year}/${mm}/${rand}`;
}

export function generateTicketId(month: number, year: number): string {
  const mm = String(month).padStart(2, "0");
  const rand = String(Math.floor(100 + Math.random() * 900));
  return `TIK-${year}${mm}-${rand}`;
}
