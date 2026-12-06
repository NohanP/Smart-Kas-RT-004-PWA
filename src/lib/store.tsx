"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  Citizen,
  DeletionTicket,
  TicketTargetType,
  Transaction,
  UserProfile,
  UserRole,
} from "@/types/models";
import {
  INITIAL_CITIZENS,
  INITIAL_TICKETS,
  INITIAL_TRANSACTIONS,
  INITIAL_USER_PROFILES,
} from "./seedData";
import {
  PeriodMode,
  generateBpkkNumber,
  generateReceiptNumber,
  generateSyncId,
  generateTicketId,
} from "./format";

const STORAGE_KEYS = {
  CITIZENS: "kasrt_citizens_v1",
  TRANSACTIONS: "kasrt_transactions_v1",
  TICKETS: "kasrt_tickets_v1",
  PROFILES: "kasrt_profiles_v1",
  THEME: "kasrt_theme_v1",
};

interface AppContextValue {
  hydrated: boolean;
  activeRole: UserRole | null;
  activeProfile: UserProfile | null;
  syncError: string | null;
  selectedMonth: number;
  selectedYear: number;
  periodMode: PeriodMode;
  setPeriod: (month: number, year: number, mode?: PeriodMode) => void;
  prevPeriod: () => void;
  nextPeriod: () => void;
  showPeriodPicker: boolean;
  openPeriodPicker: () => void;
  closePeriodPicker: () => void;
  theme: "light" | "dark";
  toggleTheme: () => void;

  // Auth
  login: (role: UserRole, pin: string) => Promise<boolean>;
  logout: () => void;
  updatePin: (role: UserRole, newPin: string) => Promise<boolean>;

  // Data
  citizens: Citizen[];
  transactions: Transaction[];
  tickets: DeletionTicket[];
  profiles: UserProfile[];

  // Citizens CRUD
  addCitizen: (data: Omit<Citizen, "id" | "createdAtMillis" | "updatedAtMillis">) => void;
  updateCitizen: (citizen: Citizen) => void;
  deleteCitizenDirect: (id: number) => void;

  // Transactions CRUD
  addTransaction: (
    data: Omit<
      Transaction,
      "id" | "syncId" | "createdAtMillis" | "receiptNumber" | "bpkkNumber"
    > & { receiptNumber?: string; bpkkNumber?: string }
  ) => void;
  updateTransaction: (tx: Transaction) => void;
  deleteTransactionDirect: (id: number) => void;

  // Deletion Tickets
  submitDeletionTicket: (params: {
    targetType: TicketTargetType;
    targetId: number;
    targetSyncId?: string;
    targetTitle: string;
    targetAmount: number;
    targetDateMillis: number;
    reason: string;
  }) => void;
  approveTicket: (ticketId: number, reviewNotes?: string) => void;
  rejectTicket: (ticketId: number, reviewNotes: string) => void;

  // Profiles
  updateUserProfile: (profile: UserProfile) => void;

}

const AppContext = createContext<AppContextValue | null>(null);

type ApiResult<T> = { record: T };
type CloudData = {
  role: UserRole;
  citizens: Citizen[];
  transactions: Transaction[];
  tickets: DeletionTicket[];
  profiles: UserProfile[];
};

async function readApiResponse<T>(response: Response): Promise<T> {
  const result = (await response.json()) as { error?: string } & T;
  if (!response.ok) {
    const error = new Error(result.error ?? `Permintaan gagal (${response.status}).`);
    Object.assign(error, { status: response.status });
    throw error;
  }
  return result;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const now = new Date();
  const [hydrated, setHydrated] = useState(false);
  const [activeRole, setActiveRole] = useState<UserRole | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [periodMode, setPeriodMode] = useState<PeriodMode>("MONTHLY");
  const [showPeriodPicker, setShowPeriodPicker] = useState<boolean>(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  const [citizens, setCitizens] = useState<Citizen[]>(INITIAL_CITIZENS);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [tickets, setTickets] = useState<DeletionTicket[]>(INITIAL_TICKETS);
  const [profiles, setProfiles] = useState<UserProfile[]>(INITIAL_USER_PROFILES);

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const savedCitizens = localStorage.getItem(STORAGE_KEYS.CITIZENS);
      const savedTx = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      const savedTickets = localStorage.getItem(STORAGE_KEYS.TICKETS);
      const savedProfiles = localStorage.getItem(STORAGE_KEYS.PROFILES);
      const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) as "light" | "dark" | null;

      if (savedCitizens) setCitizens(JSON.parse(savedCitizens));
      if (savedTx) setTransactions(JSON.parse(savedTx));
      if (savedTickets) setTickets(JSON.parse(savedTickets));
      if (savedProfiles) setProfiles(JSON.parse(savedProfiles));
      if (savedTheme === "dark" || savedTheme === "light") setTheme(savedTheme);
    } catch {
      // Fallback to initial demo data
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void fetch("/api/data", { cache: "no-store" })
      .then((response) => readApiResponse<CloudData>(response))
      .then((data) => {
        setCitizens(data.citizens);
        setTransactions(data.transactions);
        setTickets(data.tickets);
        setProfiles(data.profiles);
        setActiveRole(data.role);
        setSyncError(null);
      })
      .catch((error: Error & { status?: number }) => {
        if (error.status !== 401) setSyncError(error.message);
      });
  }, [hydrated]);

  // Persist changes
  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.CITIZENS, JSON.stringify(citizens));
  }, [citizens, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  }, [transactions, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.TICKETS, JSON.stringify(tickets));
  }, [tickets, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(profiles));
  }, [profiles, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme, hydrated]);

  const activeProfile = activeRole
    ? profiles.find((p) => p.role === activeRole) ?? null
    : null;

  const setPeriod = (
    month: number,
    year: number,
    mode: PeriodMode = "MONTHLY"
  ) => {
    setSelectedMonth(month);
    setSelectedYear(year);
    setPeriodMode(mode);
  };

  const prevPeriod = () => {
    if (periodMode === "YEARLY") {
      setSelectedYear((y) => y - 1);
      return;
    }
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const nextPeriod = () => {
    if (periodMode === "YEARLY") {
      setSelectedYear((y) => y + 1);
      return;
    }
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const openPeriodPicker = () => setShowPeriodPicker(true);
  const closePeriodPicker = () => setShowPeriodPicker(false);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  const loadCloudData = async () => {
    const response = await fetch("/api/data", { cache: "no-store" });
    return readApiResponse<CloudData>(response);
  };

  const applyCloudData = (data: CloudData) => {
    setCitizens(data.citizens);
    setTransactions(data.transactions);
    setTickets(data.tickets);
    setProfiles(data.profiles);
    setActiveRole(data.role);
    setSyncError(null);
  };

  const login = async (role: UserRole, pin: string): Promise<boolean> => {
    const response = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "login", role, pin: pin.trim() }),
    });
    try {
      await readApiResponse<{ ok: boolean }>(response);
    } catch (error) {
      const status = (error as Error & { status?: number }).status;
      if (status === 401) return false;
      throw error;
    }
    applyCloudData(await loadCloudData());
    setActiveRole(role);
    return true;
  };

  const logout = () => {
    setActiveRole(null);
    void fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    }).catch(() => setSyncError("Sesi belum dapat ditutup di server."));
  };

  const updatePin = async (role: UserRole, newPin: string): Promise<boolean> => {
    const trimmed = newPin.trim();
    if (!/^\d{4}$/.test(trimmed)) return false;
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "change-pin", role, pin: trimmed }),
      });
      await readApiResponse<{ ok: boolean }>(response);
      setSyncError(null);
      return true;
    } catch (error) {
      setSyncError((error as Error).message);
      return false;
    }
  };

  const mutateCloud = async <T,>(
    action: string,
    record: object
  ): Promise<T | null> => {
    try {
      const response = await fetch("/api/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, record }),
      });
      const result = await readApiResponse<ApiResult<T>>(response);
      setSyncError(null);
      return result.record;
    } catch (error) {
      const apiError = error as Error & { status?: number };
      if (apiError.status === 401) setActiveRole(null);
      setSyncError(apiError.message);
      return null;
    }
  };

  const addCitizen = (
    data: Omit<Citizen, "id" | "createdAtMillis" | "updatedAtMillis">
  ) => {
    void mutateCloud<Citizen>("citizen.save", data).then((citizen) => {
      if (citizen) setCitizens((prev) => [citizen, ...prev]);
    });
  };

  const updateCitizen = (citizen: Citizen) => {
    void mutateCloud<Citizen>("citizen.save", citizen).then((saved) => {
      if (saved) setCitizens((prev) => prev.map((c) => (c.id === saved.id ? saved : c)));
    });
  };

  const deleteCitizenDirect = (id: number) => {
    void mutateCloud("citizen.delete", { id }).then((result) => {
      if (result) setCitizens((prev) => prev.filter((c) => c.id !== id));
    });
  };

  const addTransaction = (
    data: Omit<
      Transaction,
      "id" | "syncId" | "createdAtMillis" | "receiptNumber" | "bpkkNumber"
    > & { receiptNumber?: string; bpkkNumber?: string }
  ) => {
    const ts = Date.now();
    const newTx: Transaction = {
      ...data,
      id: 0,
      syncId: generateSyncId(),
      createdAtMillis: ts,
      receiptNumber: data.isPettyCash
        ? ""
        : data.receiptNumber || generateReceiptNumber(data.month, data.year),
      bpkkNumber: data.isPettyCash
        ? data.bpkkNumber || generateBpkkNumber(data.month, data.year)
        : "",
    };
    void mutateCloud<Transaction>("transaction.save", newTx).then((saved) => {
      if (saved) {
        setTransactions((prev) => [
          { ...saved, proofPhotoDataUrl: newTx.proofPhotoDataUrl },
          ...prev,
        ]);
      }
    });
  };

  const updateTransaction = (tx: Transaction) => {
    void mutateCloud<Transaction>("transaction.save", tx).then((saved) => {
      if (saved) {
        setTransactions((prev) =>
          prev.map((t) =>
            t.syncId === saved.syncId
              ? { ...saved, proofPhotoDataUrl: tx.proofPhotoDataUrl }
              : t
          )
        );
      }
    });
  };

  const deleteTransactionDirect = (id: number) => {
    const transaction = transactions.find((item) => item.id === id);
    if (!transaction) return;
    void mutateCloud("transaction.delete", { syncId: transaction.syncId }).then((result) => {
      if (result) setTransactions((prev) => prev.filter((t) => t.id !== id));
    });
  };

  const submitDeletionTicket = (params: {
    targetType: TicketTargetType;
    targetId: number;
    targetSyncId?: string;
    targetTitle: string;
    targetAmount: number;
    targetDateMillis: number;
    reason: string;
  }) => {
    const ts = Date.now();
    const d = new Date(ts);
    const ticket = {
      ticketId: generateTicketId(d.getMonth() + 1, d.getFullYear()),
      targetType: params.targetType,
      targetId: params.targetId,
      targetSyncId: params.targetSyncId ?? "",
      targetTitle: params.targetTitle,
      targetAmount: params.targetAmount,
      targetDateMillis: params.targetDateMillis,
      reason: params.reason,
      requestedBy: activeProfile?.name ?? "Bendahara RT",
      requestedByRole: activeRole ?? "BENDAHARA_RT",
      requestedAtMillis: ts,
      status: "PENDING",
    };
    void mutateCloud<DeletionTicket>("ticket.create", ticket).then((saved) => {
      if (saved) setTickets((prev) => [saved, ...prev]);
    });
  };

  const approveTicket = (ticketId: number, reviewNotes?: string) => {
    const target = tickets.find((t) => t.id === ticketId);
    if (!target) return;
    void mutateCloud<DeletionTicket>("ticket.review", {
      ...target,
      status: "APPROVED",
      reviewedBy: activeProfile?.name ?? "Ketua RT",
      reviewNotes: reviewNotes || "Disetujui oleh Ketua RT",
    }).then((saved) => {
      if (!saved) return;
      if (target.targetType === "CITIZEN") {
        setCitizens((prev) => prev.filter((c) => c.id !== target.targetId));
      } else {
        setTransactions((prev) =>
          prev.filter((t) => t.syncId !== target.targetSyncId)
        );
      }
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? saved : t)));
    });
  };

  const rejectTicket = (ticketId: number, reviewNotes: string) => {
    const target = tickets.find((t) => t.id === ticketId);
    if (!target) return;
    void mutateCloud<DeletionTicket>("ticket.review", {
      ...target,
      status: "REJECTED",
      reviewedBy: activeProfile?.name ?? "Ketua RT",
      reviewNotes: reviewNotes || "Ditolak oleh Ketua RT",
    }).then((saved) => {
      if (saved) setTickets((prev) => prev.map((t) => (t.id === ticketId ? saved : t)));
    });
  };

  const updateUserProfile = (profile: UserProfile) => {
    void mutateCloud<UserProfile>("profile.save", profile).then((saved) => {
      if (saved) setProfiles((prev) => prev.map((p) => (p.role === saved.role ? saved : p)));
    });
  };

  return (
    <AppContext.Provider
      value={{
        hydrated,
        activeRole,
        activeProfile,
        syncError,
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
        login,
        logout,
        updatePin,
        citizens,
        transactions,
        tickets,
        profiles,
        addCitizen,
        updateCitizen,
        deleteCitizenDirect,
        addTransaction,
        updateTransaction,
        deleteTransactionDirect,
        submitDeletionTicket,
        approveTicket,
        rejectTicket,
        updateUserProfile,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
