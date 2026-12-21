import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BuildApp } from './App.js';
import { LoadConfig } from './Config.js';
import { Database } from './db/Database.js';
import { Migrator } from './db/Migrator.js';

const config = LoadConfig(process.env);
const database = new Database(config.DATABASE_URL);
const migrations = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../migrations');
const executed = await new Migrator(database, migrations).Run();
const app = await BuildApp(config, database);
if (executed.length > 0) {
  app.log.info({ executed }, 'migrations appliquées');
}
const shutdown = async (): Promise<void> => {
  await app.close();
  await database.Close();
  process.exit(0);
};
process.on('SIGTERM', () => void shutdown());
process.on('SIGINT', () => void shutdown());
await app.listen({ port: config.PORT, host: config.HOST });
