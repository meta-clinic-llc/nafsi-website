import { mkdirSync } from "node:fs";
import { join } from "node:path";

export async function subscribe(formId, email) {
  const { DatabaseSync } = await import("node:sqlite");
  const directory = join(process.cwd(), ".migration");
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const database = new DatabaseSync(join(directory, "newsletter.sqlite"));
  try {
    database.exec(`
      PRAGMA busy_timeout = 3000;
      CREATE TABLE IF NOT EXISTS subscriptions (
        form_id TEXT NOT NULL,
        email TEXT NOT NULL COLLATE NOCASE,
        submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (form_id, email)
      );
    `);
    database.prepare("INSERT OR IGNORE INTO subscriptions (form_id, email) VALUES (?, ?)")
      .run(formId, email);
  } finally {
    database.close();
  }
}
