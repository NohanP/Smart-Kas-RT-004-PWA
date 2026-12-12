export type UserRole = "KETUA_RT" | "SEKRETARIS_RT" | "BENDAHARA_RT";

export interface RoleMeta {
  role: UserRole;
  title: string;
  defaultName: string;
  description: string;
  badgeLabel: string;
  canRecordTransaction: boolean;
  canApproveReport: boolean;
  canManageCitizens: boolean;
  canManageAllPasswords: boolean;
  canEditUserProfiles: boolean;
  canDirectlyDelete: boolean;
  requiresDeletionTicket: boolean;
  canReviewDeletionTickets: boolean;
  canSubmitDeletionTicket: boolean;
}

export const ROLE_META: Record<UserRole, RoleMeta> = {
  KETUA_RT: {
    role: "KETUA_RT",
    title: "Ketua RT",
    defaultName: "Nohan Pancono",
    description:
      "Pengawasan menyeluruh arus kas, verifikasi & persetujuan laporan, evaluasi saldo bulanan",
    badgeLabel: "Pengawasan & Approval",
    canRecordTransaction: true,
    canApproveReport: true,
    canManageCitizens: true,
    canManageAllPasswords: true,
    canEditUserProfiles: true,
    canDirectlyDelete: true,
    requiresDeletionTicket: false,
    canReviewDeletionTickets: true,
    canSubmitDeletionTicket: false,
  },
  SEKRETARIS_RT: {
    role: "SEKRETARIS_RT",
    title: "Sekretaris RT",
    defaultName: "Muhammad Rijaldi Imam Mustarih",
    description:
      "Manajemen data warga & pelaku usaha, administrasi kepesertaan iuran, monitoring keaktifan warga",
    badgeLabel: "Data Warga & Administrasi",
    canRecordTransaction: false,
    canApproveReport: false,
    canManageCitizens: true,
    canManageAllPasswords: false,
    canEditUserProfiles: false,
    canDirectlyDelete: false,
    requiresDeletionTicket: false,
    canReviewDeletionTickets: false,
    canSubmitDeletionTicket: true,
  },
  BENDAHARA_RT: {
    role: "BENDAHARA_RT",
    title: "Bendahara RT",
    defaultName: "Prihatini Endah Yulia Maretiasari",
    description:
      "Pencatatan kas masuk & keluar, rekapitulasi laporan bulanan otomatis, cetak kuitansi iuran warga",
    badgeLabel: "Keuangan & Kas",
    canRecordTransaction: true,
    canApproveReport: false,
    canManageCitizens: true,
    canManageAllPasswords: false,
    canEditUserProfiles: false,
    canDirectlyDelete: false,
    requiresDeletionTicket: true,
    canReviewDeletionTickets: false,
    canSubmitDeletionTicket: true,
  },
};

export interface UserProfile {
  role: UserRole;
  roleTitle: string;
  name: string;
  phone: string;
  email: string;
  notes: string;
}

export type CitizenType =
  | "WARGA_TETAP"
  | "WARGA_KONTRAK"
  | "PELAKU_USAHA"
  | "WARUNG_PKL";

export const CITIZEN_TYPE_META: Record<
  CitizenType,
  { label: string; defaultFee: number }
> = {
  WARGA_TETAP: { label: "Warga Tetap", defaultFee: 50000 },
  WARGA_KONTRAK: { label: "Warga Kontrak / Kos", defaultFee: 35000 },
  PELAKU_USAHA: { label: "Pelaku Usaha / Toko / Ruko", defaultFee: 100000 },
  WARUNG_PKL: { label: "Warung / PKL Lingkungan", defaultFee: 75000 },
};

export interface Citizen {
  id: number;
  name: string;
  houseNumber: string;
  phone: string;
  type: CitizenType;
  monthlyFee: number;
  notes: string;
  isActive: boolean;
  createdAtMillis: number;
  updatedAtMillis: number;
}

export type TransactionType = "PEMASUKAN" | "PENGELUARAN";

export type PaymentMethod = "TRANSFER_BCA" | "TUNAI" | "QRIS_BCA";

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  TRANSFER_BCA: "Transfer BCA",
  TUNAI: "Tunai",
  QRIS_BCA: "QRIS BCA",
};

export type TransactionCategory =
  | "IURAN_WARGA"
  | "IURAN_USAHA"
  | "PENGISIAN_KAS_KECIL"
  | "PENGEMBALIAN_SISA_KAS_KECIL"
  | "DONASI_SUMBANGAN"
  | "KAS_AWAL"
  | "THR"
  | "PEMASUKAN_LAINNYA"
  | "GAJI_KEBERSIHAN"
  | "TUNJANGAN_SECURITY"
  | "PEMELIHARAAN_FASUM"
  | "OPERASIONAL_CCTV"
  | "OPERASIONAL_ATK"
  | "KONSUMSI_RAPAT"
  | "PENGELUARAN_LAINNYA";

export const CATEGORY_META: Record<
  TransactionCategory,
  { title: string; type: TransactionType }
> = {
  IURAN_WARGA: { title: "Iuran Warga", type: "PEMASUKAN" },
  IURAN_USAHA: { title: "Iuran Pelaku Usaha", type: "PEMASUKAN" },
  PENGISIAN_KAS_KECIL: {
    title: "Pengisian Kas Kecil (Top Up)",
    type: "PEMASUKAN",
  },
  PENGEMBALIAN_SISA_KAS_KECIL: {
    title: "Pengembalian Sisa Kas Kecil",
    type: "PEMASUKAN",
  },
  DONASI_SUMBANGAN: { title: "Donasi / Sumbangan", type: "PEMASUKAN" },
  KAS_AWAL: { title: "Kas Awal / Saldo Lalu", type: "PEMASUKAN" },
  THR: { title: "THR", type: "PEMASUKAN" },
  PEMASUKAN_LAINNYA: { title: "Pemasukan Lainnya", type: "PEMASUKAN" },
  GAJI_KEBERSIHAN: { title: "Gaji Petugas Kebersihan", type: "PENGELUARAN" },
  TUNJANGAN_SECURITY: { title: "Tunjangan Security", type: "PENGELUARAN" },
  PEMELIHARAAN_FASUM: { title: "Pemeliharaan Fasum", type: "PENGELUARAN" },
  OPERASIONAL_CCTV: { title: "Operasional CCTV", type: "PENGELUARAN" },
  OPERASIONAL_ATK: {
    title: "Operasional ATK & Percetakan",
    type: "PENGELUARAN",
  },
  KONSUMSI_RAPAT: { title: "Konsumsi Rapat & Acara RT", type: "PENGELUARAN" },
  PENGELUARAN_LAINNYA: { title: "Pengeluaran Lainnya", type: "PENGELUARAN" },
};

export interface Transaction {
  id: number;
  syncId: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: TransactionCategory;
  citizenId?: number | null;
  citizenName?: string | null;
  address?: string | null;
  month: number; // 1 - 12
  year: number;
  dateMillis: number;
  recordedBy: string;
  paymentMethod: PaymentMethod;
  isApprovedByKetua: boolean;
  receiptNumber: string;
  notes: string;
  createdAtMillis: number;
  proofPhotoUri?: string | null;
  proofPhotoDataUrl?: string | null;
  proofPhotoCloudUrl?: string | null;
  proofPhotoDescription?: string | null;
  isPettyCash: boolean;
  bpkkNumber: string;
  recipientPerson?: string | null;
}

export type TicketStatus = "PENDING" | "APPROVED" | "REJECTED";
export type TicketTargetType = "TRANSACTION" | "PETTY_CASH" | "CITIZEN";

export const TICKET_STATUS_META: Record<
  TicketStatus,
  { label: string; bg: string; text: string }
> = {
  PENDING: {
    label: "Menunggu Persetujuan",
    bg: "bg-amber-100 dark:bg-amber-950/60",
    text: "text-amber-800 dark:text-amber-300",
  },
  APPROVED: {
    label: "Disetujui & Dihapus",
    bg: "bg-emerald-100 dark:bg-emerald-950/60",
    text: "text-emerald-800 dark:text-emerald-300",
  },
  REJECTED: {
    label: "Ditolak Ketua RT",
    bg: "bg-red-100 dark:bg-red-950/60",
    text: "text-red-800 dark:text-red-300",
  },
};

export interface DeletionTicket {
  id: number;
  ticketId: string;
  targetType: TicketTargetType;
  targetId: number;
  targetSyncId: string;
  targetTitle: string;
  targetAmount: number;
  targetDateMillis: number;
  reason: string;
  requestedBy: string;
  requestedByRole: UserRole;
  requestedAtMillis: number;
  status: TicketStatus;
  reviewedBy?: string | null;
  reviewedAtMillis?: number | null;
  reviewNotes?: string | null;
}
