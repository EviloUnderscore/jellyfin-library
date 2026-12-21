import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { RequireAdmin, RequireUser } from '../auth/Guards.js';
import { IsAdmin } from '../auth/User.js';
import type { RequestRepository } from './RequestRepository.js';
import type { TmdbClient } from './TmdbClient.js';

const idParams = z.object({ id: z.coerce.number().int().positive() });
const createBody = z.object({ mediaType: z.enum(['movie', 'tv']), tmdbId: z.string().regex(/^\d+$/) });
const statusBody = z.object({ status: z.enum(['open', 'available', 'rejected']) });
const searchQuery = z.object({ q: z.string().trim().min(2).max(100) });

export class RequestRoutes {
  constructor(
    private readonly repository: RequestRepository,
    private readonly tmdb: TmdbClient | null,
  ) {}

  Register(app: FastifyInstance): void {
    app.get('/api/requests', { preHandler: RequireUser }, async (request) => this.repository.List(request.user!.id));

    app.get('/api/requests/search', { preHandler: RequireUser }, async (request, reply) => {
      if (!this.tmdb) {
        return reply.code(503).send({ error: 'Recherche TMDB non configurée' });
      }
      const parsed = searchQuery.safeParse(request.query);
      if (!parsed.success) {
        return [];
      }
      const results = await this.tmdb.Search(parsed.data.q);
      const known = await this.repository.Known(results);
      return results.map((result) => {
        const key = `${result.mediaType}:${result.tmdbId}`;
        return { ...result, inLibrary: known.inLibrary.has(key), requested: known.requested.has(key) };
      });
    });

    app.post('/api/requests', { preHandler: RequireUser }, async (request, reply) => {
      const parsed = createBody.safeParse(request.body);
      if (!parsed.success || !this.tmdb) {
        return reply.code(400).send({ error: 'Demande invalide' });
      }
      const result = await this.tmdb.Find(parsed.data.mediaType, parsed.data.tmdbId);
      if (!result) {
        return reply.code(404).send({ error: 'Introuvable sur TMDB' });
      }
      if ((await this.repository.Known([result])).inLibrary.size > 0) {
        return reply.code(409).send({ error: 'Déjà dans la bibliothèque' });
      }
      return reply.code(201).send({ id: await this.repository.Create(result, request.user!.id) });
    });

    app.put('/api/requests/:id/vote', { preHandler: RequireUser }, async (request, reply) =>
      this.Vote(request.params, request.user!.id, true, reply),
    );
    app.delete('/api/requests/:id/vote', { preHandler: RequireUser }, async (request, reply) =>
      this.Vote(request.params, request.user!.id, false, reply),
    );

    app.patch('/api/requests/:id', { preHandler: RequireAdmin }, async (request, reply) => {
      const params = idParams.safeParse(request.params);
      const body = statusBody.safeParse(request.body);
      if (!params.success || !body.success) {
        return reply.code(400).send({ error: 'Statut invalide' });
      }
      await this.repository.SetStatus(params.data.id, body.data.status);
      return reply.code(204).send();
    });

    app.delete('/api/requests/:id', { preHandler: RequireUser }, async (request, reply) => {
      const params = idParams.safeParse(request.params);
      const existing = params.success ? await this.repository.Exists(params.data.id) : null;
      if (!params.success || !existing) {
        return reply.code(404).send({ error: 'Demande introuvable' });
      }
      if (!IsAdmin(request.user) && existing.requestedBy !== request.user!.id) {
        return reply.code(403).send({ error: 'Seul le demandeur ou un admin peut supprimer' });
      }
      await this.repository.Delete(params.data.id);
      return reply.code(204).send();
    });
  }

  private async Vote(params: unknown, userId: string, on: boolean, reply: import('fastify').FastifyReply) {
    const parsed = idParams.safeParse(params);
    const existing = parsed.success ? await this.repository.Exists(parsed.data.id) : null;
    if (!parsed.success || !existing) {
      return reply.code(404).send({ error: 'Demande introuvable' });
    }
    if (existing.status !== 'open') {
      return reply.code(409).send({ error: 'Cette demande est fermée' });
    }
    await this.repository.Vote(parsed.data.id, userId, on);
    return reply.code(204).send();
  }
}
