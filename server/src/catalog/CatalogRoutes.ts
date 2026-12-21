import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import { RequireUser } from '../auth/Guards.js';
import { IsAdmin } from '../auth/User.js';
import type { CatalogRepository } from './CatalogRepository.js';

const IMAGE_NAME = /^[a-f0-9]{32}-(poster|backdrop)-[a-f0-9]+\.jpg$/;

export class CatalogRoutes {
  constructor(
    private readonly repository: CatalogRepository,
    private readonly imagesDir: string,
  ) {}

  Register(app: FastifyInstance): void {
    app.get('/api/catalog', { preHandler: RequireUser }, async (request) => {
      const admin = IsAdmin(request.user);
      const titles = await this.repository.List();
      return {
        updatedAt: (await this.repository.LastImport())?.generatedAt ?? null,
        titles: admin ? titles : titles.map((title) => ({ ...title, checkStatus: undefined })),
      };
    });

    app.get<{ Params: { id: string } }>('/api/catalog/:id', { preHandler: RequireUser }, async (request, reply) => {
      const title = await this.repository.Get(request.params.id);
      if (!title) {
        return reply.code(404).send({ error: 'Titre introuvable' });
      }
      return IsAdmin(request.user) ? title : { ...title, checkStatus: undefined, details: this.PublicDetails(title.details) };
    });

    app.get<{ Params: { name: string } }>('/api/images/:name', { preHandler: RequireUser }, async (request, reply) => {
      const name = request.params.name;
      if (!IMAGE_NAME.test(name)) {
        return reply.code(404).send();
      }
      const file = path.join(this.imagesDir, name);
      try {
        const info = await stat(file);
        return reply
          .header('Content-Type', 'image/jpeg')
          .header('Content-Length', info.size)
          .header('Cache-Control', 'private, max-age=31536000, immutable')
          .send(createReadStream(file));
      } catch {
        return reply.code(404).send();
      }
    });
  }

  private PublicDetails(details: unknown): unknown {
    const value = details as { seasons?: { number: number; episodes: { id: string; episode: number | null; title: string | null; runtime: number | null }[] }[] };
    if (!value.seasons) {
      return null;
    }
    return {
      seasons: value.seasons.map((season) => ({
        number: season.number,
        episodes: season.episodes.map((episode) => ({
          id: episode.id,
          episode: episode.episode,
          title: episode.title,
          runtime: episode.runtime,
        })),
      })),
    };
  }
}
