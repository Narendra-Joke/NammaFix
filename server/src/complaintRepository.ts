import {
  complaintReportSchema,
  type ComplaintReport
} from "@nammafix/shared";
import { databasePool } from "./db.js";

export interface ComplaintRepository {
  create(report: ComplaintReport): Promise<ComplaintReport>;
  list(): Promise<ComplaintReport[]>;
  get(referenceId: string): Promise<ComplaintReport | null>;
  update(referenceId: string, report: ComplaintReport): Promise<ComplaintReport | null>;
  delete(referenceId: string): Promise<boolean>;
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
  constructor(private readonly database: ComplaintSqlExecutor = databasePool) {}

  async create(report: ComplaintReport): Promise<ComplaintReport> {
    const result = await this.database.query(
      `INSERT INTO complaints (reference_id, description, category, location, urgency, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::timestamptz)
       RETURNING ${REPORT_COLUMNS}`,
      [report.referenceId, report.description, report.category, report.location, report.urgency, report.status, report.createdAt]
    );
    return toComplaintReport(result.rows[0]!);
  }

  async list(): Promise<ComplaintReport[]> {
    const result = await this.database.query(
      `SELECT ${REPORT_COLUMNS} FROM complaints ORDER BY created_at DESC, id DESC`
    );
    return result.rows.map(toComplaintReport);
  }

  async get(referenceId: string): Promise<ComplaintReport | null> {
    const result = await this.database.query(
      `SELECT ${REPORT_COLUMNS} FROM complaints WHERE reference_id = $1 LIMIT 1`,
      [referenceId]
    );
    return result.rows[0] ? toComplaintReport(result.rows[0]) : null;
  }

  async update(referenceId: string, report: ComplaintReport): Promise<ComplaintReport | null> {
    const result = await this.database.query(
      `UPDATE complaints
       SET description = $1, category = $2, location = $3, urgency = $4, status = $5, updated_at = CURRENT_TIMESTAMP
       WHERE reference_id = $6
       RETURNING ${REPORT_COLUMNS}`,
      [report.description, report.category, report.location, report.urgency, report.status, referenceId]
    );
    return result.rows[0] ? toComplaintReport(result.rows[0]) : null;
  }

  async delete(referenceId: string): Promise<boolean> {
    const result = await this.database.query(
      "DELETE FROM complaints WHERE reference_id = $1 RETURNING id",
      [referenceId]
    );
    return (result.rowCount ?? result.rows.length) > 0;
  }
}
