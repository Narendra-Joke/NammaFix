import {
  complaintReportSchema,
  type ComplaintReport
} from "@nammafix/shared";
import { databasePool } from "./db.js";

export interface ComplaintRepository {
  create(userId: number, report: ComplaintReport): Promise<ComplaintReport>;
  createWithinLimit(userId: number, report: ComplaintReport): Promise<ComplaintReport>;
  list(userId: number): Promise<ComplaintReport[]>;
  get(userId: number, referenceId: string): Promise<ComplaintReport | null>;
  update(userId: number, referenceId: string, report: ComplaintReport): Promise<ComplaintReport | null>;
  delete(userId: number, referenceId: string): Promise<boolean>;
}

export interface ComplaintDbRow extends Record<string, unknown> {
  referenceId: string;
  description: string;
  category: string;
  location: string;
  urgency: string;
  status: string;
  createdAt: Date | string;
}

export interface ComplaintSqlExecutor {
  query(text: string, values?: unknown[]): Promise<{
    rows: ComplaintDbRow[];
    rowCount: number | null;
  }>;
}

export interface ComplaintSqlClient extends ComplaintSqlExecutor { release(): void; }
export interface ComplaintSqlPool extends ComplaintSqlExecutor { connect(): Promise<ComplaintSqlClient>; }

export const MAX_COMPLAINTS_PER_USER = 5;
export const COMPLAINT_LIMIT_MESSAGE = "This is a testing site. Currently, you can create a maximum of 5 complaints per user. To submit another complaint, please delete an existing one first.";

export class ComplaintLimitExceededError extends Error {
  constructor() {
    super(COMPLAINT_LIMIT_MESSAGE);
    this.name = "ComplaintLimitExceededError";
  }
}

const REPORT_COLUMNS = `
  reference_id AS "referenceId",
  description,
  category,
  location,
  urgency,
  status,
  created_at AS "createdAt"
`;

function toComplaintReport(row: ComplaintDbRow): ComplaintReport {
  const createdAt = row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt;
  const result = complaintReportSchema.safeParse({
    referenceId: row.referenceId,
    description: row.description,
    category: row.category,
    location: row.location,
    urgency: row.urgency,
    status: row.status,
    createdAt
  });
  if (!result.success) throw new Error("Stored complaint data does not match the report schema.");
  return result.data;
}

export class PostgresComplaintRepository implements ComplaintRepository {
  constructor(private readonly database: ComplaintSqlExecutor & Partial<Pick<ComplaintSqlPool, "connect">> = databasePool) {}

  async create(userId: number, report: ComplaintReport): Promise<ComplaintReport> {
    const result = await this.database.query(
      `INSERT INTO complaints (user_id, reference_id, description, category, location, urgency, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz)
       RETURNING ${REPORT_COLUMNS}`,
      [userId, report.referenceId, report.description, report.category, report.location, report.urgency, report.status, report.createdAt]
    );
    return toComplaintReport(result.rows[0]!);
  }

  async createWithinLimit(userId: number, report: ComplaintReport): Promise<ComplaintReport> {
    if (!this.database.connect) throw new Error("A transaction-capable database pool is required to create complaints.");
    const client = await this.database.connect();
    let transactionOpen = false;
    try {
      await client.query("BEGIN");
      transactionOpen = true;
      await client.query("SELECT pg_advisory_xact_lock($1::bigint)", [userId]);
      const count = await client.query(
        "SELECT COUNT(*)::int AS count FROM complaints WHERE user_id = $1",
        [userId]
      );
      if (Number(count.rows[0]?.count ?? 0) >= MAX_COMPLAINTS_PER_USER) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        throw new ComplaintLimitExceededError();
      }
      const result = await client.query(
        `INSERT INTO complaints (user_id, reference_id, description, category, location, urgency, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz)
         RETURNING ${REPORT_COLUMNS}`,
        [userId, report.referenceId, report.description, report.category, report.location, report.urgency, report.status, report.createdAt]
      );
      await client.query("COMMIT");
      transactionOpen = false;
      return toComplaintReport(result.rows[0]!);
    } catch (error) {
      if (transactionOpen) {
        try { await client.query("ROLLBACK"); } catch { /* Preserve the original database error. */ }
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async list(userId: number): Promise<ComplaintReport[]> {
    const result = await this.database.query(
      `SELECT ${REPORT_COLUMNS} FROM complaints WHERE user_id = $1 ORDER BY created_at DESC, id DESC`, [userId]
    );
    return result.rows.map(toComplaintReport);
  }

  async get(userId: number, referenceId: string): Promise<ComplaintReport | null> {
    const result = await this.database.query(
      `SELECT ${REPORT_COLUMNS} FROM complaints WHERE user_id = $1 AND reference_id = $2 LIMIT 1`,
      [userId, referenceId]
    );
    return result.rows[0] ? toComplaintReport(result.rows[0]) : null;
  }

  async update(userId: number, referenceId: string, report: ComplaintReport): Promise<ComplaintReport | null> {
    const result = await this.database.query(
      `UPDATE complaints
       SET description = $1, category = $2, location = $3, urgency = $4, status = $5, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $6 AND reference_id = $7
       RETURNING ${REPORT_COLUMNS}`,
      [report.description, report.category, report.location, report.urgency, report.status, userId, referenceId]
    );
    return result.rows[0] ? toComplaintReport(result.rows[0]) : null;
  }

  async delete(userId: number, referenceId: string): Promise<boolean> {
    const result = await this.database.query(
      "DELETE FROM complaints WHERE user_id = $1 AND reference_id = $2 RETURNING id",
      [userId, referenceId]
    );
    return (result.rowCount ?? result.rows.length) > 0;
  }
}
