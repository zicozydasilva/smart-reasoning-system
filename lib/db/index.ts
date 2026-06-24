import fs from "node:fs";
import path from "path";

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";

import * as schema from "@/lib/db/schema";
import { env } from "@/lib/env";

let sqlite: Database.Database | null = null;
let database: ReturnType<typeof drizzle<typeof schema>> | null = null;

function resolveDatabasePath(): string {
  return path.isAbsolute(env.DATABASE_PATH)
    ? env.DATABASE_PATH
    : path.join(process.cwd(), env.DATABASE_PATH);
}

function runMigrations(connection: Database.Database) {
  connection.exec(`
    CREATE TABLE IF NOT EXISTS reasoning_runs (
      id TEXT PRIMARY KEY,
      input TEXT NOT NULL,
      mode TEXT NOT NULL,
      intake TEXT NOT NULL,
      plan TEXT NOT NULL,
      sub_answers TEXT NOT NULL,
      critique TEXT NOT NULL,
      final_answer TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scan_jobs (
      id TEXT PRIMARY KEY,
      source_type TEXT NOT NULL,
      repository_name TEXT NOT NULL,
      status TEXT NOT NULL,
      current_stage TEXT NOT NULL,
      total_files INTEGER NOT NULL,
      processed_files INTEGER NOT NULL,
      error_message TEXT,
      summary TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scan_files (
      id TEXT PRIMARY KEY,
      scan_job_id TEXT NOT NULL,
      path TEXT NOT NULL,
      language TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      content_hash TEXT NOT NULL,
      risk_tags TEXT NOT NULL,
      summary TEXT NOT NULL,
      content TEXT,
      FOREIGN KEY (scan_job_id) REFERENCES scan_jobs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS findings (
      id TEXT PRIMARY KEY,
      scan_job_id TEXT NOT NULL,
      file_path TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      severity TEXT NOT NULL,
      confidence TEXT NOT NULL,
      status TEXT NOT NULL,
      evidence TEXT NOT NULL,
      remediation TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (scan_job_id) REFERENCES scan_jobs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_events (
      id TEXT PRIMARY KEY,
      scan_job_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      agent_name TEXT NOT NULL,
      input_summary TEXT NOT NULL,
      output_summary TEXT NOT NULL,
      metadata TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (scan_job_id) REFERENCES scan_jobs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS eval_runs (
      id TEXT PRIMARY KEY,
      scanner_version TEXT NOT NULL,
      prompt_version TEXT NOT NULL,
      metrics TEXT NOT NULL,
      case_results TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  try {
    connection.exec(`ALTER TABLE scan_files ADD COLUMN content TEXT;`);
  } catch {
    // Column already exists.
  }

  try {
    connection.exec(`ALTER TABLE findings ADD COLUMN rule_id TEXT;`);
  } catch {
    // Column already exists.
  }

  try {
    connection.exec(`ALTER TABLE findings ADD COLUMN confidence_explanation TEXT;`);
  } catch {
    // Column already exists.
  }

  try {
    connection.exec(`ALTER TABLE findings ADD COLUMN processor_trace TEXT;`);
  } catch {
    // Column already exists.
  }
}

export function getDb() {
  if (!sqlite || !database) {
    const databasePath = resolveDatabasePath();
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });

    sqlite = new Database(databasePath);
    sqlite.pragma("journal_mode = WAL");
    sqlite.pragma("foreign_keys = ON");

    runMigrations(sqlite);
    database = drizzle(sqlite, { schema });
  }

  return database;
}
