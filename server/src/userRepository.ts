import { databasePool } from "./db.js";

export interface UserRecord { id: number; username: string; passwordHash: string; createdAt: string; }
export interface UserRepository {
  create(username: string, passwordHash: string): Promise<UserRecord>;
  getByUsername(username: string): Promise<UserRecord | null>;
  getById(id: number): Promise<UserRecord | null>;
}
export interface UserSqlExecutor {
  query(text: string, values?: unknown[]): Promise<{ rows: Array<Record<string, unknown>> }>;
}

function mapUser(row: Record<string, unknown>): UserRecord {
  return {
    id: Number(row.id),
    username: String(row.username),
    passwordHash: String(row.passwordHash),
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt)
  };
}

const columns = 'id, username, password_hash AS "passwordHash", created_at AS "createdAt"';

export class PostgresUserRepository implements UserRepository {
  constructor(private readonly database: UserSqlExecutor = databasePool) {}

  async create(username: string, passwordHash: string): Promise<UserRecord> {
    const result = await this.database.query(
      `INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING ${columns}`,
      [username, passwordHash]
    );
    return mapUser(result.rows[0]!);
  }

  async getByUsername(username: string): Promise<UserRecord | null> {
    const result = await this.database.query(`SELECT ${columns} FROM users WHERE username = $1 LIMIT 1`, [username]);
    return result.rows[0] ? mapUser(result.rows[0]) : null;
  }

  async getById(id: number): Promise<UserRecord | null> {
    const result = await this.database.query(`SELECT ${columns} FROM users WHERE id = $1 LIMIT 1`, [id]);
    return result.rows[0] ? mapUser(result.rows[0]) : null;
  }
}
