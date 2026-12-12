import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth-server";
import { ensureNeonSchema, neonQuery, ROOM_CODE } from "@/lib/neon-server";
import { INITIAL_USER_PROFILES } from "@/lib/seedData";
import type {
  Citizen,
  DeletionTicket,
  Transaction,
  UserProfile,
} from "@/types/models";

type DbRow = Record<string, unknown>;

const jsonError = (error: string, status: number) =>
  NextResponse.json({ error }, { status });
const number = (value: unknown) => Number(value ?? 0);
const nullableString = (value: unknown) =>
  value === null || value === undefined ? null : String(value);

function mapCitizen(row: DbRow): Citizen {
  return {
    id: number(row.id),
    name: String(row.name ?? ""),
    houseNumber: String(row.house_number ?? ""),
    phone: String(row.phone ?? ""),
    type: String(row.type ?? "WARGA_TETAP") as Citizen["type"],
    monthlyFee: number(row.monthly_fee),
    notes: String(row.notes ?? ""),
    isActive: Boolean(row.is_active),
    createdAtMillis: number(row.created_at_millis),
    updatedAtMillis: number(row.updated_at_millis),
  };
}

function mapTransaction(row: DbRow): Transaction {
  return {
    id: number(row.id),
    syncId: String(row.sync_id ?? ""),
    title: String(row.title ?? ""),
    amount: number(row.amount),
    type: String(row.type ?? "PEMASUKAN") as Transaction["type"],
    category: String(row.category ?? "PEMASUKAN_LAINNYA") as Transaction["category"],
    citizenId: row.citizen_id === null ? null : number(row.citizen_id),
    citizenName: nullableString(row.citizen_name),
    address: nullableString(row.address),
    month: number(row.month),
    year: number(row.year),
    dateMillis: number(row.date_millis),
    recordedBy: String(row.recorded_by ?? "Bendahara RT"),
    paymentMethod: String(row.payment_method ?? "TUNAI") as Transaction["paymentMethod"],
    isApprovedByKetua: Boolean(row.is_approved_by_ketua),
    receiptNumber: String(row.receipt_number ?? ""),
    notes: String(row.notes ?? ""),
    createdAtMillis: number(row.created_at_millis),
    proofPhotoUri: nullableString(row.proof_photo_uri),
    proofPhotoCloudUrl: nullableString(row.proof_photo_cloud_url),
    proofPhotoDescription: nullableString(row.proof_photo_description),
    isPettyCash: Boolean(row.is_petty_cash),
    bpkkNumber: String(row.bpkk_number ?? ""),
    recipientPerson: nullableString(row.recipient_person),
  };
}

function mapTicket(row: DbRow): DeletionTicket {
  return {
    id: number(row.id),
    ticketId: String(row.ticket_id ?? ""),
    targetType: String(row.target_type ?? "TRANSACTION") as DeletionTicket["targetType"],
    targetId: number(row.target_id),
    targetSyncId: String(row.target_sync_id ?? ""),
    targetTitle: String(row.target_title ?? ""),
    targetAmount: number(row.target_amount),
    targetDateMillis: number(row.target_date_millis),
    reason: String(row.reason ?? ""),
    requestedBy: String(row.requested_by ?? ""),
    requestedByRole: String(row.requested_by_role ?? "BENDAHARA_RT") as DeletionTicket["requestedByRole"],
    requestedAtMillis: number(row.requested_at_millis),
    status: String(row.status ?? "PENDING") as DeletionTicket["status"],
    reviewedBy: nullableString(row.reviewed_by),
    reviewedAtMillis: row.reviewed_at_millis === null ? null : number(row.reviewed_at_millis),
    reviewNotes: nullableString(row.review_notes),
  };
}

async function loadData(role: string) {
  await ensureNeonSchema();
  const [citizenRows, transactionRows, ticketRows, profileRows] = await Promise.all([
    neonQuery<DbRow>(
      "SELECT * FROM citizens WHERE room_code = $1 ORDER BY name ASC",
      [ROOM_CODE]
    ),
    neonQuery<DbRow>(
      "SELECT * FROM transactions WHERE room_code = $1 AND is_deleted = FALSE ORDER BY date_millis DESC",
      [ROOM_CODE]
    ),
    neonQuery<DbRow>(
      "SELECT * FROM deletion_tickets WHERE room_code = $1 ORDER BY requested_at_millis DESC",
      [ROOM_CODE]
    ),
    neonQuery<DbRow>("SELECT * FROM user_profiles ORDER BY role"),
  ]);
  const profiles: UserProfile[] = profileRows.length
    ? profileRows.map((row) => ({
        role: String(row.role) as UserProfile["role"],
        roleTitle: String(row.role_title ?? ""),
        name: String(row.name ?? ""),
        phone: String(row.phone ?? ""),
        email: String(row.email ?? ""),
        notes: String(row.notes ?? ""),
      }))
    : INITIAL_USER_PROFILES;

  return {
    role,
    citizens: citizenRows.map(mapCitizen),
    transactions: transactionRows.map(mapTransaction),
    tickets: ticketRows.map(mapTicket),
    profiles,
  };
}

const roleCanRecord = (role: string) =>
  role === "KETUA_RT" || role === "BENDAHARA_RT";
const roleCanSubmitTicket = (role: string) =>
  role === "BENDAHARA_RT" || role === "SEKRETARIS_RT";

export async function GET(request: NextRequest) {
  const session = getSession(request);
  if (!session) return jsonError("Sesi berakhir. Silakan masuk kembali.", 401);

  try {
    return NextResponse.json(await loadData(session.role), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Gagal memuat data Neon.", error);
    return jsonError("Data Neon tidak dapat dimuat. Periksa koneksi database.", 502);
  }
}

export async function POST(request: NextRequest) {
  const session = getSession(request);
  if (!session) return jsonError("Sesi berakhir. Silakan masuk kembali.", 401);

  let body: { action?: string; record?: DbRow };
  try {
    body = await request.json();
  } catch {
    return jsonError("Permintaan tidak valid.", 400);
  }
  const record = body.record ?? {};
  const now = Date.now();

  try {
    await ensureNeonSchema();

    switch (body.action) {
      case "citizen.save": {
        const values = [
          record.name,
          record.houseNumber,
          record.phone ?? "",
          record.type,
          record.monthlyFee,
          record.notes ?? "",
          record.isActive,
          ROOM_CODE,
          record.createdAtMillis ?? now,
          now,
        ];
        let rows: DbRow[];
        if (
          typeof record.id === "number" &&
          Number.isSafeInteger(record.id) &&
          record.id > 0
        ) {
          rows = await neonQuery<DbRow>(
            `INSERT INTO citizens
              (id, name, house_number, phone, type, monthly_fee, notes, is_active, room_code, created_at_millis, updated_at_millis)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
             ON CONFLICT (id) DO UPDATE SET
               name = EXCLUDED.name, house_number = EXCLUDED.house_number, phone = EXCLUDED.phone,
               type = EXCLUDED.type, monthly_fee = EXCLUDED.monthly_fee, notes = EXCLUDED.notes,
               is_active = EXCLUDED.is_active, updated_at_millis = EXCLUDED.updated_at_millis
             RETURNING *`,
            [record.id, ...values]
          );
        } else {
          rows = await neonQuery<DbRow>(
            `INSERT INTO citizens
              (name, house_number, phone, type, monthly_fee, notes, is_active, room_code, created_at_millis, updated_at_millis)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
            values
          );
        }
        return NextResponse.json({ record: mapCitizen(rows[0]) });
      }

      case "citizen.delete": {
        if (session.role !== "KETUA_RT") return jsonError("Akses Ketua RT diperlukan.", 403);
        await neonQuery("DELETE FROM citizens WHERE id = $1 AND room_code = $2", [
          record.id,
          ROOM_CODE,
        ]);
        return NextResponse.json({ record: true });
      }

      case "transaction.save": {
        if (!roleCanRecord(session.role)) return jsonError("Akses pencatatan kas diperlukan.", 403);
        const photoCloud =
          record.proofPhotoCloudUrl ?? record.proofPhotoDataUrl ?? null;
        const photoUri = record.proofPhotoUri ?? null;
        const values = [
          record.syncId,
          record.title,
          record.amount,
          record.type,
          record.category,
          record.citizenId ?? null,
          record.citizenName ?? null,
          record.address ?? null,
          record.month,
          record.year,
          record.dateMillis,
          record.recordedBy,
          record.paymentMethod,
          record.isApprovedByKetua,
          record.receiptNumber ?? "",
          record.notes ?? "",
          record.createdAtMillis ?? now,
          photoUri,
          photoCloud,
          record.proofPhotoDescription ?? null,
          record.isPettyCash,
          record.bpkkNumber ?? "",
          record.recipientPerson ?? null,
          ROOM_CODE,
          now,
        ];
        const rows = await neonQuery<DbRow>(
          `INSERT INTO transactions (
            sync_id, title, amount, type, category, citizen_id, citizen_name, address,
            month, year, date_millis, recorded_by, payment_method, is_approved_by_ketua,
            receipt_number, notes, created_at_millis, proof_photo_uri, proof_photo_cloud_url,
            proof_photo_description, is_petty_cash, bpkk_number, recipient_person,
            room_code, is_deleted, updated_at_millis
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
            $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, FALSE, $25
          )
          ON CONFLICT (sync_id) DO UPDATE SET
            title = EXCLUDED.title, amount = EXCLUDED.amount, type = EXCLUDED.type,
            category = EXCLUDED.category, citizen_id = EXCLUDED.citizen_id,
            citizen_name = EXCLUDED.citizen_name, address = EXCLUDED.address,
            month = EXCLUDED.month, year = EXCLUDED.year, date_millis = EXCLUDED.date_millis,
            recorded_by = EXCLUDED.recorded_by, payment_method = EXCLUDED.payment_method,
            is_approved_by_ketua = EXCLUDED.is_approved_by_ketua,
            receipt_number = EXCLUDED.receipt_number, notes = EXCLUDED.notes,
            proof_photo_uri = EXCLUDED.proof_photo_uri,
            proof_photo_cloud_url = EXCLUDED.proof_photo_cloud_url,
            proof_photo_description = EXCLUDED.proof_photo_description,
            is_petty_cash = EXCLUDED.is_petty_cash, bpkk_number = EXCLUDED.bpkk_number,
            recipient_person = EXCLUDED.recipient_person, updated_at_millis = EXCLUDED.updated_at_millis,
            is_deleted = FALSE
          RETURNING *`,
          values
        );
        return NextResponse.json({ record: mapTransaction(rows[0]) });
      }

      case "transaction.delete": {
        if (session.role !== "KETUA_RT") return jsonError("Akses Ketua RT diperlukan.", 403);
        await neonQuery(
          "UPDATE transactions SET is_deleted = TRUE, updated_at_millis = $1 WHERE sync_id = $2 AND room_code = $3",
          [now, record.syncId, ROOM_CODE]
        );
        return NextResponse.json({ record: true });
      }

      case "ticket.create": {
        if (!roleCanSubmitTicket(session.role)) return jsonError("Peran ini tidak dapat mengajukan tiket.", 403);
        const rows = await neonQuery<DbRow>(
          `INSERT INTO deletion_tickets (
            ticket_id, target_type, target_id, target_sync_id, target_title, target_amount,
            target_date_millis, reason, requested_by, requested_by_role, requested_at_millis,
            status, room_code
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'PENDING', $12)
          RETURNING *`,
          [
            record.ticketId,
            record.targetType,
            record.targetId,
            record.targetSyncId ?? "",
            record.targetTitle,
            record.targetAmount,
            record.targetDateMillis,
            record.reason,
            record.requestedBy,
            record.requestedByRole,
            record.requestedAtMillis,
            ROOM_CODE,
          ]
        );
        return NextResponse.json({ record: mapTicket(rows[0]) });
      }

      case "ticket.review": {
        if (session.role !== "KETUA_RT") return jsonError("Akses Ketua RT diperlukan.", 403);
        if (!["APPROVED", "REJECTED"].includes(String(record.status))) {
          return jsonError("Status tiket tidak valid.", 400);
        }
        const rows = await neonQuery<DbRow>(
          `WITH reviewed AS (
             UPDATE deletion_tickets
             SET status = $1, reviewed_by = $2, reviewed_at_millis = $3, review_notes = $4
             WHERE id = $5 AND room_code = $6
             RETURNING id, target_type, target_id, target_sync_id
           ),
           deleted_citizens AS (
             DELETE FROM citizens
             WHERE $1 = 'APPROVED'
               AND id IN (SELECT target_id FROM reviewed WHERE target_type = 'CITIZEN')
               AND room_code = $6
           ),
           deleted_transactions AS (
             UPDATE transactions
             SET is_deleted = TRUE, updated_at_millis = $3
             WHERE $1 = 'APPROVED'
               AND sync_id IN (SELECT target_sync_id FROM reviewed WHERE target_type <> 'CITIZEN')
               AND room_code = $6
           )
           SELECT tickets.* FROM deletion_tickets tickets
           JOIN reviewed ON reviewed.id = tickets.id`,
          [
            record.status,
            record.reviewedBy,
            now,
            record.reviewNotes ?? "",
            record.id,
            ROOM_CODE,
          ]
        );
        if (rows.length === 0) return jsonError("Tiket tidak ditemukan.", 404);
        return NextResponse.json({ record: mapTicket(rows[0]) });
      }

      case "profile.save": {
        if (session.role !== "KETUA_RT") return jsonError("Akses Ketua RT diperlukan.", 403);
        const rows = await neonQuery<DbRow>(
          `INSERT INTO user_profiles (role, role_title, name, phone, email, notes, updated_at_millis)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (role) DO UPDATE SET role_title = EXCLUDED.role_title,
             name = EXCLUDED.name, phone = EXCLUDED.phone, email = EXCLUDED.email,
             notes = EXCLUDED.notes, updated_at_millis = EXCLUDED.updated_at_millis
           RETURNING *`,
          [record.role, record.roleTitle, record.name, record.phone, record.email, record.notes, now]
        );
        const row = rows[0];
        const profile: UserProfile = {
          role: String(row.role) as UserProfile["role"],
          roleTitle: String(row.role_title ?? ""),
          name: String(row.name ?? ""),
          phone: String(row.phone ?? ""),
          email: String(row.email ?? ""),
          notes: String(row.notes ?? ""),
        };
        return NextResponse.json({ record: profile });
      }

      case "backup.import": {
        if (session.role !== "KETUA_RT") {
          return jsonError(
            "Hanya Ketua RT yang memiliki otoritas impor backup data.",
            403
          );
        }
        const mode = String(record.mode ?? "MERGE");
        const importCitizens = Array.isArray(record.citizens)
          ? (record.citizens as DbRow[])
          : [];
        const importTransactions = Array.isArray(record.transactions)
          ? (record.transactions as DbRow[])
          : [];
        const importTickets = Array.isArray(record.tickets)
          ? (record.tickets as DbRow[])
          : [];
        const importProfiles = Array.isArray(record.profiles)
          ? (record.profiles as DbRow[])
          : [];

        if (mode === "REPLACE") {
          await neonQuery(
            "DELETE FROM deletion_tickets WHERE room_code = $1",
            [ROOM_CODE]
          );
          await neonQuery("DELETE FROM transactions WHERE room_code = $1", [
            ROOM_CODE,
          ]);
          await neonQuery("DELETE FROM citizens WHERE room_code = $1", [
            ROOM_CODE,
          ]);
        }

        const citizenIdSet = new Set<number>();
        for (const c of importCitizens) {
          const cid = number(c.id);
          if (cid > 0) {
            await neonQuery(
              `INSERT INTO citizens
                (id, name, house_number, phone, type, monthly_fee, notes, is_active, room_code, created_at_millis, updated_at_millis)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
               ON CONFLICT (id) DO UPDATE SET
                 name = EXCLUDED.name, house_number = EXCLUDED.house_number, phone = EXCLUDED.phone,
                 type = EXCLUDED.type, monthly_fee = EXCLUDED.monthly_fee, notes = EXCLUDED.notes,
                 is_active = EXCLUDED.is_active, room_code = EXCLUDED.room_code,
                 updated_at_millis = EXCLUDED.updated_at_millis`,
              [
                cid,
                String(c.name ?? ""),
                String(c.houseNumber ?? ""),
                String(c.phone ?? ""),
                String(c.type ?? "WARGA_TETAP"),
                number(c.monthlyFee) || 50000,
                String(c.notes ?? ""),
                c.isActive !== false,
                ROOM_CODE,
                number(c.createdAtMillis) || now,
                now,
              ]
            );
            citizenIdSet.add(cid);
          } else {
            const inserted = await neonQuery<DbRow>(
              `INSERT INTO citizens
                (name, house_number, phone, type, monthly_fee, notes, is_active, room_code, created_at_millis, updated_at_millis)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
              [
                String(c.name ?? ""),
                String(c.houseNumber ?? ""),
                String(c.phone ?? ""),
                String(c.type ?? "WARGA_TETAP"),
                number(c.monthlyFee) || 50000,
                String(c.notes ?? ""),
                c.isActive !== false,
                ROOM_CODE,
                number(c.createdAtMillis) || now,
                now,
              ]
            );
            if (inserted[0]) citizenIdSet.add(number(inserted[0].id));
          }
        }

        // Also include existing citizen IDs when merging so foreign keys never fail
        const existingCitizenRows = await neonQuery<DbRow>(
          "SELECT id FROM citizens"
        );
        for (const r of existingCitizenRows) {
          citizenIdSet.add(number(r.id));
        }

        await neonQuery(
          `SELECT setval('citizens_id_seq', GREATEST(COALESCE((SELECT MAX(id) FROM citizens), 0), 1), true)`
        );

        for (const tx of importTransactions) {
          const rawCid =
            tx.citizenId === null || tx.citizenId === undefined
              ? null
              : number(tx.citizenId);
          const safeCid =
            rawCid && citizenIdSet.has(rawCid) ? rawCid : null;
          const syncId =
            String(tx.syncId ?? "").trim() ||
            `TX-IMP-${now}-${Math.random().toString(36).slice(2, 7)}`;
          const photoCloud =
            nullableString(tx.proofPhotoCloudUrl) ??
            nullableString(tx.proofPhotoDataUrl);

          await neonQuery(
            `INSERT INTO transactions (
              sync_id, title, amount, type, category, citizen_id, citizen_name, address,
              month, year, date_millis, recorded_by, payment_method, is_approved_by_ketua,
              receipt_number, notes, created_at_millis, proof_photo_uri, proof_photo_cloud_url,
              proof_photo_description, is_petty_cash, bpkk_number, recipient_person,
              room_code, is_deleted, updated_at_millis
            ) VALUES (
              $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
              $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, FALSE, $25
            )
            ON CONFLICT (sync_id) DO UPDATE SET
              title = EXCLUDED.title, amount = EXCLUDED.amount, type = EXCLUDED.type,
              category = EXCLUDED.category, citizen_id = EXCLUDED.citizen_id,
              citizen_name = EXCLUDED.citizen_name, address = EXCLUDED.address,
              month = EXCLUDED.month, year = EXCLUDED.year, date_millis = EXCLUDED.date_millis,
              recorded_by = EXCLUDED.recorded_by, payment_method = EXCLUDED.payment_method,
              is_approved_by_ketua = EXCLUDED.is_approved_by_ketua,
              receipt_number = EXCLUDED.receipt_number, notes = EXCLUDED.notes,
              proof_photo_uri = EXCLUDED.proof_photo_uri,
              proof_photo_cloud_url = EXCLUDED.proof_photo_cloud_url,
              proof_photo_description = EXCLUDED.proof_photo_description,
              is_petty_cash = EXCLUDED.is_petty_cash, bpkk_number = EXCLUDED.bpkk_number,
              recipient_person = EXCLUDED.recipient_person,
              room_code = EXCLUDED.room_code, is_deleted = FALSE,
              updated_at_millis = EXCLUDED.updated_at_millis`,
            [
              syncId,
              String(tx.title ?? "Transaksi Kas"),
              number(tx.amount),
              String(tx.type ?? "PEMASUKAN"),
              String(tx.category ?? "PEMASUKAN_LAINNYA"),
              safeCid,
              nullableString(tx.citizenName),
              nullableString(tx.address),
              number(tx.month) || 1,
              number(tx.year) || new Date().getFullYear(),
              number(tx.dateMillis) || now,
              String(tx.recordedBy ?? "Bendahara RT"),
              String(tx.paymentMethod ?? "TUNAI"),
              tx.isApprovedByKetua !== false,
              String(tx.receiptNumber ?? ""),
              String(tx.notes ?? ""),
              number(tx.createdAtMillis) || now,
              nullableString(tx.proofPhotoUri),
              photoCloud,
              nullableString(tx.proofPhotoDescription),
              Boolean(tx.isPettyCash),
              String(tx.bpkkNumber ?? ""),
              nullableString(tx.recipientPerson),
              ROOM_CODE,
              now,
            ]
          );
        }

        await neonQuery(
          `SELECT setval('transactions_id_seq', GREATEST(COALESCE((SELECT MAX(id) FROM transactions), 0), 1), true)`
        );

        for (const tk of importTickets) {
          const ticketId =
            String(tk.ticketId ?? "").trim() ||
            `TIK-IMP-${now}-${Math.random().toString(36).slice(2, 6)}`;
          await neonQuery(
            `INSERT INTO deletion_tickets (
              ticket_id, target_type, target_id, target_sync_id, target_title, target_amount,
              target_date_millis, reason, requested_by, requested_by_role, requested_at_millis,
              status, reviewed_by, reviewed_at_millis, review_notes, room_code
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
            ON CONFLICT (ticket_id) DO UPDATE SET
              status = EXCLUDED.status,
              reviewed_by = EXCLUDED.reviewed_by,
              reviewed_at_millis = EXCLUDED.reviewed_at_millis,
              review_notes = EXCLUDED.review_notes`,
            [
              ticketId,
              String(tk.targetType ?? "TRANSACTION"),
              number(tk.targetId),
              String(tk.targetSyncId ?? ""),
              String(tk.targetTitle ?? ""),
              number(tk.targetAmount),
              number(tk.targetDateMillis) || now,
              String(tk.reason ?? "-"),
              String(tk.requestedBy ?? "Bendahara RT"),
              String(tk.requestedByRole ?? "BENDAHARA_RT"),
              number(tk.requestedAtMillis) || now,
              String(tk.status ?? "PENDING"),
              nullableString(tk.reviewedBy),
              tk.reviewedAtMillis === null || tk.reviewedAtMillis === undefined
                ? null
                : number(tk.reviewedAtMillis),
              nullableString(tk.reviewNotes),
              ROOM_CODE,
            ]
          );
        }

        for (const prof of importProfiles) {
          if (!prof.role) continue;
          await neonQuery(
            `INSERT INTO user_profiles (role, role_title, name, phone, email, notes, updated_at_millis)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             ON CONFLICT (role) DO UPDATE SET
               role_title = EXCLUDED.role_title, name = EXCLUDED.name,
               phone = EXCLUDED.phone, email = EXCLUDED.email,
               notes = EXCLUDED.notes, updated_at_millis = EXCLUDED.updated_at_millis`,
            [
              String(prof.role),
              String(prof.roleTitle ?? prof.role),
              String(prof.name ?? ""),
              String(prof.phone ?? ""),
              String(prof.email ?? ""),
              String(prof.notes ?? ""),
              now,
            ]
          );
        }

        const freshData = await loadData(session.role);
        return NextResponse.json({ record: freshData });
      }

      default:
        return jsonError("Aksi data tidak dikenal.", 400);
    }
  } catch (error) {
    console.error("Operasi data Neon gagal.", error);
    return jsonError("Perubahan tidak tersimpan ke Neon. Periksa koneksi database.", 502);
  }
}
