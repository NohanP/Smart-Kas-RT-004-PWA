import "server-only";

export const ROOM_CODE = "RT004-RW08-JATI-PULOGADUNG";

type NeonResponse<Row> = {
  rows?: Row[];
};

let schemaReady = false;

export async function neonQuery<Row = Record<string, unknown>>(
  query: string,
  params: unknown[] = []
): Promise<Row[]> {
  const connectionString =
    process.env.NEON_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("NEON_DATABASE_URL belum dikonfigurasi di server.");
  }

  const connection = new URL(connectionString);
  if (!connection.hostname.endsWith(".neon.tech")) {
    throw new Error("Host database bukan endpoint Neon yang valid.");
  }

  const response = await fetch(`https://${connection.host}/sql`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Neon-Connection-String": connectionString,
    },
    body: JSON.stringify({ query, params }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Neon mengembalikan HTTP ${response.status}.`);
  }

  const result = (await response.json()) as NeonResponse<Row>;
  return result.rows ?? [];
}

export async function ensureNeonSchema() {
  if (schemaReady) return;

  const statements = [
    `CREATE TABLE IF NOT EXISTS citizens (
      id BIGSERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      house_number VARCHAR(50) NOT NULL,
      phone VARCHAR(50) DEFAULT '',
      type VARCHAR(50) NOT NULL DEFAULT 'WARGA_TETAP',
      monthly_fee BIGINT NOT NULL DEFAULT 50000,
      notes TEXT DEFAULT '',
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      room_code VARCHAR(100) DEFAULT '${ROOM_CODE}',
      created_at_millis BIGINT NOT NULL DEFAULT 0,
      updated_at_millis BIGINT NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS transactions (
      id BIGSERIAL PRIMARY KEY,
      sync_id VARCHAR(100) UNIQUE NOT NULL,
      title VARCHAR(255) NOT NULL,
      amount BIGINT NOT NULL,
      type VARCHAR(50) NOT NULL,
      category VARCHAR(100) NOT NULL,
      citizen_id BIGINT REFERENCES citizens(id) ON DELETE SET NULL,
      citizen_name VARCHAR(255),
      address VARCHAR(255),
      month INT NOT NULL,
      year INT NOT NULL,
      date_millis BIGINT NOT NULL,
      recorded_by VARCHAR(100) NOT NULL DEFAULT 'Bendahara RT',
      payment_method VARCHAR(50) NOT NULL DEFAULT 'TUNAI',
      is_approved_by_ketua BOOLEAN NOT NULL DEFAULT TRUE,
      receipt_number VARCHAR(100) DEFAULT '',
      notes TEXT DEFAULT '',
      created_at_millis BIGINT NOT NULL,
      proof_photo_uri TEXT,
      proof_photo_cloud_url TEXT,
      proof_photo_description TEXT,
      is_petty_cash BOOLEAN NOT NULL DEFAULT FALSE,
      bpkk_number VARCHAR(100) DEFAULT '',
      recipient_person VARCHAR(255),
      room_code VARCHAR(100) DEFAULT '${ROOM_CODE}',
      is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
      updated_at_millis BIGINT NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS deletion_tickets (
      id BIGSERIAL PRIMARY KEY,
      ticket_id VARCHAR(100) UNIQUE NOT NULL,
      target_type VARCHAR(50) NOT NULL DEFAULT 'TRANSACTION',
      target_id BIGINT NOT NULL,
      target_sync_id VARCHAR(100) NOT NULL DEFAULT '',
      target_title VARCHAR(255) NOT NULL,
      target_amount BIGINT NOT NULL DEFAULT 0,
      target_date_millis BIGINT NOT NULL,
      reason TEXT NOT NULL,
      requested_by VARCHAR(100) NOT NULL,
      requested_by_role VARCHAR(50) NOT NULL DEFAULT 'BENDAHARA_RT',
      requested_at_millis BIGINT NOT NULL,
      status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
      reviewed_by VARCHAR(100),
      reviewed_at_millis BIGINT,
      review_notes TEXT,
      room_code VARCHAR(100) DEFAULT '${ROOM_CODE}'
    )`,
    `CREATE TABLE IF NOT EXISTS user_profiles (
      role VARCHAR(50) PRIMARY KEY,
      role_title VARCHAR(100) NOT NULL,
      name VARCHAR(255) NOT NULL,
      phone VARCHAR(50),
      email VARCHAR(100),
      notes TEXT,
      updated_at_millis BIGINT NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS pwa_credentials (
      role VARCHAR(50) PRIMARY KEY,
      pin_hash TEXT NOT NULL,
      updated_at_millis BIGINT NOT NULL,
      failed_attempts INT NOT NULL DEFAULT 0,
      locked_until_millis BIGINT NOT NULL DEFAULT 0
    )`,
    `ALTER TABLE pwa_credentials ADD COLUMN IF NOT EXISTS failed_attempts INT NOT NULL DEFAULT 0`,
    `ALTER TABLE pwa_credentials ADD COLUMN IF NOT EXISTS locked_until_millis BIGINT NOT NULL DEFAULT 0`,
    `CREATE SEQUENCE IF NOT EXISTS citizens_id_seq`,
    `ALTER TABLE citizens ALTER COLUMN id SET DEFAULT nextval('citizens_id_seq')`,
    `ALTER SEQUENCE citizens_id_seq OWNED BY citizens.id`,
    `SELECT setval('citizens_id_seq', GREATEST((SELECT last_value FROM citizens_id_seq), COALESCE((SELECT MAX(id) FROM citizens), 0), 1), true)`,
    `CREATE SEQUENCE IF NOT EXISTS transactions_id_seq`,
    `ALTER TABLE transactions ALTER COLUMN id SET DEFAULT nextval('transactions_id_seq')`,
    `ALTER SEQUENCE transactions_id_seq OWNED BY transactions.id`,
    `SELECT setval('transactions_id_seq', GREATEST((SELECT last_value FROM transactions_id_seq), COALESCE((SELECT MAX(id) FROM transactions), 0), 1), true)`,
  ];

  for (const statement of statements) {
    await neonQuery(statement);
  }
  schemaReady = true;
}
