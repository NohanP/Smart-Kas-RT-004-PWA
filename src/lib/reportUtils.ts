import {
  CATEGORY_META,
  CITIZEN_TYPE_META,
  Citizen,
  DeletionTicket,
  PAYMENT_METHOD_LABEL,
  TICKET_STATUS_META,
  Transaction,
  UserProfile,
} from "@/types/models";
import { PeriodMode, formatDateId, formatDateTimeId } from "./format";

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

export type TableCell = string | number;

export interface SheetSpec {
  name: string;
  headers: string[];
  rows: TableCell[][];
}

function triggerFileDownload(
  filename: string,
  content: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(val: TableCell): string {
  if (typeof val === "number") return String(val);
  const s = String(val ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

function escapeXml(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Exports a single SheetSpec as UTF-8 BOM CSV (.csv) compatible with Excel & Google Sheets.
 */
export function downloadCsvFromSheet(sheet: SheetSpec, filename: string) {
  const headerLine = sheet.headers.map((h) => escapeCsvCell(h)).join(",");
  const rowLines = sheet.rows.map((r) =>
    r.map((cell) => escapeCsvCell(cell)).join(",")
  );
  const csv = "\uFEFF" + [headerLine, ...rowLines].join("\r\n");
  triggerFileDownload(
    filename.endsWith(".csv") ? filename : `${filename}.csv`,
    csv,
    "text/csv;charset=utf-8;"
  );
}

/**
 * Exports one or multiple worksheets as native Excel SpreadsheetML (.xls)
 * with styled headers and numeric cell types.
 */
export function downloadExcelFromSheets(sheets: SheetSpec[], filename: string) {
  const worksheetsXml = sheets
    .map((sheet) => {
      const safeSheetName = escapeXml(
        sheet.name.replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Sheet1"
      );
      const headerCells = sheet.headers
        .map(
          (h) =>
            `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(
              h
            )}</Data></Cell>`
        )
        .join("");
      const dataRows = sheet.rows
        .map((row) => {
          const cells = row
            .map((cell) => {
              if (typeof cell === "number" && Number.isFinite(cell)) {
                return `<Cell ss:StyleID="Num"><Data ss:Type="Number">${cell}</Data></Cell>`;
              }
              return `<Cell><Data ss:Type="String">${escapeXml(
                String(cell ?? "")
              )}</Data></Cell>`;
            })
            .join("");
          return `<Row>${cells}</Row>`;
        })
        .join("\n");

      return `<Worksheet ss:Name="${safeSheetName}">
        <Table>
          <Row ss:Height="22">${headerCells}</Row>
          ${dataRows}
        </Table>
      </Worksheet>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Alignment ss:Vertical="Center"/>
      <Font ss:FontName="Calibri" ss:Size="11"/>
    </Style>
    <Style ss:ID="Header">
      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#134B70" ss:Pattern="Solid"/>
    </Style>
    <Style ss:ID="Num">
      <NumberFormat ss:Format="#,##0"/>
    </Style>
  </Styles>
  ${worksheetsXml}
</Workbook>`;

  triggerFileDownload(
    filename.endsWith(".xls") ? filename : `${filename}.xls`,
    xml,
    "application/vnd.ms-excel;charset=utf-8;"
  );
}

/**
 * Copies sheet as Tab-Separated Values (TSV) to clipboard for instant Ctrl+V
 * into Google Sheets, and optionally opens a fresh Google Sheet.
 */
export async function exportSheetToGoogleSheets(
  sheet: SheetSpec,
  openNewSheet = true
): Promise<void> {
  const cleanCell = (c: TableCell) =>
    String(c ?? "").replace(/[\t\r\n]+/g, " ");
  const lines = [
    sheet.headers.map(cleanCell).join("\t"),
    ...sheet.rows.map((r) => r.map(cleanCell).join("\t")),
  ];
  await navigator.clipboard.writeText(lines.join("\n"));
  if (openNewSheet) {
    window.open("https://docs.google.com/spreadsheets/create", "_blank", "noopener,noreferrer");
  }
}

/* ============================================================================
   BUILDERS FOR CITIZENS, OPERATIONAL TRANSACTIONS, PETTY CASH, AND TICKETS
   ============================================================================ */

export function buildCitizensSheet(
  citizens: Citizen[],
  paidCitizenIds?: Set<number>,
  duesPeriodLabel?: string
): SheetSpec {
  const headers = [
    "No",
    "Nama Warga / Pelaku Usaha",
    "Alamat / No. Rumah",
    "Kategori",
    "No. HP / WhatsApp",
    "Tarif Iuran Bulanan (Rp)",
    "Status Kepesertaan",
    ...(paidCitizenIds
      ? [`Status Iuran (${duesPeriodLabel ?? "Periode Ini"})`]
      : []),
    "Catatan",
  ];

  const rows: TableCell[][] = citizens.map((c, idx) => [
    idx + 1,
    c.name,
    c.houseNumber,
    CITIZEN_TYPE_META[c.type]?.label ?? c.type,
    c.phone || "-",
    c.monthlyFee,
    c.isActive ? "Aktif" : "Nonaktif",
    ...(paidCitizenIds ? [paidCitizenIds.has(c.id) ? "LUNAS" : "BELUM BAYAR"] : []),
    c.notes || "",
  ]);

  return {
    name: "Data Warga RT 004",
    headers,
    rows,
  };
}

export function buildOperationalTransactionsSheet(
  transactions: Transaction[]
): SheetSpec {
  const sorted = [...transactions].sort((a, b) => a.dateMillis - b.dateMillis);
  const headers = [
    "No",
    "Tanggal",
    "Bulan",
    "Tahun",
    "No Kwitansi",
    "Jenis",
    "Kategori",
    "Perihal / Keterangan",
    "Warga / Pembayar",
    "Alamat",
    "Metode Pembayaran",
    "Pemasukan / Debit (Rp)",
    "Pengeluaran / Kredit (Rp)",
    "Dicatat Oleh",
    "Catatan",
    "Link Bukti Foto",
  ];

  const rows: TableCell[][] = sorted.map((tx, idx) => {
    const isIn = tx.type === "PEMASUKAN";
    const photoLink =
      tx.proofPhotoCloudUrl && tx.proofPhotoCloudUrl.startsWith("http")
        ? tx.proofPhotoCloudUrl
        : tx.proofPhotoCloudUrl || tx.proofPhotoDataUrl
        ? "[Foto Tersimpan]"
        : "";
    return [
      idx + 1,
      formatDateId(tx.dateMillis),
      tx.month,
      tx.year,
      tx.receiptNumber || "-",
      tx.type,
      CATEGORY_META[tx.category]?.title ?? tx.category,
      tx.title,
      tx.citizenName ?? "-",
      tx.address ?? "-",
      PAYMENT_METHOD_LABEL[tx.paymentMethod] ?? tx.paymentMethod,
      isIn ? tx.amount : 0,
      !isIn ? tx.amount : 0,
      tx.recordedBy,
      tx.notes || "",
      photoLink,
    ];
  });

  return {
    name: "Arus Kas Operasional",
    headers,
    rows,
  };
}

export function buildPettyCashSheet(transactions: Transaction[]): SheetSpec {
  const sorted = [...transactions].sort((a, b) => a.dateMillis - b.dateMillis);
  const headers = [
    "No",
    "Tanggal",
    "Bulan",
    "Tahun",
    "No Bukti BPKK",
    "Jenis",
    "Pos Beban / Kategori",
    "Uraian Pemakaian",
    "Penerima Dana / Toko",
    "Top Up / Debet (Rp)",
    "Pengeluaran / Kredit (Rp)",
    "Dicatat Oleh",
    "Catatan",
  ];

  const rows: TableCell[][] = sorted.map((tx, idx) => {
    const isIn = tx.type === "PEMASUKAN";
    return [
      idx + 1,
      formatDateId(tx.dateMillis),
      tx.month,
      tx.year,
      tx.bpkkNumber || tx.receiptNumber || "-",
      isIn ? "TOP UP" : "PENGELUARAN",
      CATEGORY_META[tx.category]?.title ?? tx.category,
      tx.title,
      tx.recipientPerson ?? "-",
      isIn ? tx.amount : 0,
      !isIn ? tx.amount : 0,
      tx.recordedBy,
      tx.notes || "",
    ];
  });

  return {
    name: "Buku Kas Kecil BPKK",
    headers,
    rows,
  };
}

export function buildTicketsSheet(tickets: DeletionTicket[]): SheetSpec {
  const headers = [
    "No",
    "ID Tiket",
    "Jenis Data",
    "Judul Data",
    "Nominal (Rp)",
    "Alasan Pengajuan",
    "Diajukan Oleh",
    "Waktu Pengajuan",
    "Status",
    "Ditinjau Oleh",
    "Catatan Review",
  ];

  const rows: TableCell[][] = tickets.map((t, idx) => [
    idx + 1,
    t.ticketId,
    t.targetType,
    t.targetTitle,
    t.targetAmount,
    t.reason,
    t.requestedBy,
    formatDateTimeId(t.requestedAtMillis),
    TICKET_STATUS_META[t.status]?.label ?? t.status,
    t.reviewedBy ?? "-",
    t.reviewNotes ?? "",
  ]);

  return {
    name: "Tiket Audit Hapus",
    headers,
    rows,
  };
}

// Convenience wrappers preserving existing exports
export function exportOperationalCsv(
  transactions: Transaction[],
  periodSlug: string
) {
  downloadCsvFromSheet(
    buildOperationalTransactionsSheet(transactions),
    `Transaksi_Kas_RT004_${periodSlug}.csv`
  );
}

export function exportPettyCashCsv(
  transactions: Transaction[],
  periodSlug: string
) {
  downloadCsvFromSheet(
    buildPettyCashSheet(transactions),
    `Buku_Kas_Kecil_RT004_${periodSlug}.csv`
  );
}

export interface FullBackupPayload {
  app: "Kas_Pintar_RT004_PWA";
  version: "2.0";
  roomCode: "RT004-RW08-JATI-PULOGADUNG";
  exportedAtIso: string;
  exportedBy: string;
  citizens: Citizen[];
  transactions: Transaction[];
  tickets: DeletionTicket[];
  profiles: UserProfile[];
}

export function downloadFullBackupJson(data: {
  exportedBy: string;
  citizens: Citizen[];
  transactions: Transaction[];
  tickets: DeletionTicket[];
  profiles: UserProfile[];
}) {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const payload: FullBackupPayload = {
    app: "Kas_Pintar_RT004_PWA",
    version: "2.0",
    roomCode: "RT004-RW08-JATI-PULOGADUNG",
    exportedAtIso: new Date().toISOString(),
    exportedBy: data.exportedBy,
    citizens: data.citizens,
    transactions: data.transactions,
    tickets: data.tickets,
    profiles: data.profiles,
  };
  triggerFileDownload(
    `Backup_Kas_Pintar_RT004_${dateStamp}.json`,
    JSON.stringify(payload, null, 2),
    "application/json;charset=utf-8;"
  );
}

export function downloadFullBackupExcel(data: {
  citizens: Citizen[];
  transactions: Transaction[];
  tickets: DeletionTicket[];
}) {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const opTx = data.transactions.filter((t) => !t.isPettyCash);
  const pettyTx = data.transactions.filter((t) => t.isPettyCash);
  downloadExcelFromSheets(
    [
      buildCitizensSheet(data.citizens),
      buildOperationalTransactionsSheet(opTx),
      buildPettyCashSheet(pettyTx),
      buildTicketsSheet(data.tickets),
    ],
    `Backup_Lengkap_Kas_RT004_${dateStamp}.xls`
  );
}
