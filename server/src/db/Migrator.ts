import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Database } from './Database.js';

export class Migrator {
  constructor(
    private readonly database: Database,
    private readonly folder: string,
  ) {}

  async Run(): Promise<string[]> {
    await this.database.Query(
      'CREATE TABLE IF NOT EXISTS schema_migration (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())',
    );
    const applied = new Set(
      (await this.database.Query<{ name: string }>('SELECT name FROM schema_migration')).map((row) => row.name),
    );
    const files = (await readdir(this.folder)).filter((file) => file.endsWith('.sql')).sort();
    const executed: string[] = [];
    for (const file of files) {
      if (applied.has(file)) {
        continue;
      }
      const sql = await readFile(path.join(this.folder, file), 'utf8');
      await this.database.Transaction(async (client) => {
        await client.query(sql);
        await client.query('INSERT INTO schema_migration (name) VALUES ($1)', [file]);
      });
      executed.push(file);
    }
    return executed;
  }
}
