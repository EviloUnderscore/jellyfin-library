import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance } from 'fastify';
import { AuthRoutes } from './auth/AuthRoutes.js';
import { JellyfinClient } from './auth/JellyfinClient.js';
import { RoleResolver } from './auth/RoleResolver.js';
import { SessionStore } from './auth/SessionStore.js';
import { UserRepository } from './auth/UserRepository.js';
import { CatalogImporter } from './catalog/CatalogImporter.js';
import { CatalogRepository } from './catalog/CatalogRepository.js';
import { CatalogRoutes } from './catalog/CatalogRoutes.js';
import { CatalogSource } from './catalog/CatalogSource.js';
import type { Config } from './Config.js';
import type { Database } from './db/Database.js';
import { NightRepository } from './nights/NightRepository.js';
import { NightRoutes } from './nights/NightRoutes.js';
import { RequestRepository } from './requests/RequestRepository.js';
import { RequestRoutes } from './requests/RequestRoutes.js';
import { TmdbClient } from './requests/TmdbClient.js';
import { UserRoutes } from './users/UserRoutes.js';

export async function BuildApp(config: Config, database: Database): Promise<FastifyInstance> {
  const app = Fastify({ logger: { level: 'info' }, trustProxy: true });
  await app.register(helmet);
  await app.register(cookie);
  await app.register(rateLimit, { global: false });

  const roles = new RoleResolver(config.SUPERADMINS);
  const users = new UserRepository(database, roles);
  const sessions = new SessionStore(database, roles, config.SESSION_DAYS);
  const catalog = new CatalogRepository(database);
  const requests = new RequestRepository(database);
  const importer = new CatalogImporter(new CatalogSource(config.CATALOG_FILE), catalog, [requests], app.log);

  new AuthRoutes(new JellyfinClient(config.JELLYFIN_URL), users, sessions, config.COOKIE_SECURE).Register(app);
  new CatalogRoutes(catalog, config.IMAGES_DIR).Register(app);
  new RequestRoutes(requests, config.TMDB_API_KEY ? new TmdbClient(config.TMDB_API_KEY) : null).Register(app);
  new NightRoutes(new NightRepository(database)).Register(app);
  new UserRoutes(users).Register(app);
  app.get('/api/health', async () => ({ ok: true }));

  const sync = async (): Promise<void> => {
    try {
      await importer.SyncIfChanged();
    } catch (error) {
      app.log.error({ error }, 'import du catalogue impossible');
    }
  };
  await sync();
  const timers = [
    setInterval(() => void sync(), config.CATALOG_POLL_SECONDS * 1000),
    setInterval(() => void sessions.Purge(), 3_600_000),
  ];
  app.addHook('onClose', async () => {
    for (const timer of timers) {
      clearInterval(timer);
    }
  });
  return app;
}
