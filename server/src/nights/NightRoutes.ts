import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { RequireAdmin, RequireUser } from '../auth/Guards.js';
import { IsAdmin } from '../auth/User.js';
import type { NightRepository } from './NightRepository.js';

const idParams = z.object({ id: z.coerce.number().int().positive() });
const candidateParams = idParams.extend({ titleId: z.string().regex(/^[a-f0-9]{32}$/) });
const createBody = z.object({
  name: z.string().trim().min(1).max(120),
  scheduledAt: z.iso.datetime({ offset: true }).nullable().optional(),
});
const candidateBody = z.object({ titleId: z.string().regex(/^[a-f0-9]{32}$/) });

export class NightRoutes {
  constructor(private readonly repository: NightRepository) {}

  Register(app: FastifyInstance): void {
    app.get('/api/nights', { preHandler: RequireUser }, async () => this.repository.List());

    app.post('/api/nights', { preHandler: RequireAdmin }, async (request, reply) => {
      const body = createBody.safeParse(request.body);
      if (!body.success) {
        return reply.code(400).send({ error: 'Nom de soirée manquant' });
      }
      const id = await this.repository.Create(body.data.name, body.data.scheduledAt ?? null, request.user!.id);
      return reply.code(201).send({ id });
    });

    app.get('/api/nights/:id', { preHandler: RequireUser }, async (request, reply) => {
      const params = idParams.safeParse(request.params);
      const night = params.success ? await this.repository.Get(params.data.id, request.user!.id) : null;
      return night ?? reply.code(404).send({ error: 'Soirée introuvable' });
    });

    app.post('/api/nights/:id/candidates', { preHandler: RequireUser }, async (request, reply) => {
      const params = idParams.safeParse(request.params);
      const body = candidateBody.safeParse(request.body);
      if (!params.success || !body.success) {
        return reply.code(400).send({ error: 'Film invalide' });
      }
      const night = await this.OpenNight(params.data.id, reply);
      if (!night) {
        return reply;
      }
      await this.repository.AddCandidate(params.data.id, body.data.titleId, request.user!.id);
      await this.repository.Vote(params.data.id, body.data.titleId, request.user!.id, true);
      return reply.code(204).send();
    });

    app.delete('/api/nights/:id/candidates/:titleId', { preHandler: RequireUser }, async (request, reply) => {
      const params = candidateParams.safeParse(request.params);
      if (!params.success) {
        return reply.code(404).send();
      }
      const night = await this.OpenNight(params.data.id, reply);
      if (!night) {
        return reply;
      }
      const adder = await this.repository.CandidateAdder(params.data.id, params.data.titleId);
      if (!this.CanManage(request, night.createdBy) && adder !== request.user!.id) {
        return reply.code(403).send({ error: 'Seul celui qui a proposé le film peut le retirer' });
      }
      await this.repository.RemoveCandidate(params.data.id, params.data.titleId);
      return reply.code(204).send();
    });

    app.put('/api/nights/:id/votes/:titleId', { preHandler: RequireUser }, async (request, reply) =>
      this.Vote(request, reply, true),
    );
    app.delete('/api/nights/:id/votes/:titleId', { preHandler: RequireUser }, async (request, reply) =>
      this.Vote(request, reply, false),
    );

    app.post('/api/nights/:id/close', { preHandler: RequireUser }, async (request, reply) =>
      this.Manage(request, reply, (id) => this.repository.Close(id)),
    );
    app.post('/api/nights/:id/reopen', { preHandler: RequireUser }, async (request, reply) =>
      this.Manage(request, reply, (id) => this.repository.Reopen(id)),
    );
    app.delete('/api/nights/:id', { preHandler: RequireUser }, async (request, reply) =>
      this.Manage(request, reply, (id) => this.repository.Delete(id)),
    );
  }

  private async Vote(request: FastifyRequest, reply: FastifyReply, on: boolean): Promise<FastifyReply> {
    const params = candidateParams.safeParse(request.params);
    if (!params.success) {
      return reply.code(404).send();
    }
    if (!(await this.OpenNight(params.data.id, reply))) {
      return reply;
    }
    await this.repository.Vote(params.data.id, params.data.titleId, request.user!.id, on);
    return reply.code(204).send();
  }

  private async Manage(request: FastifyRequest, reply: FastifyReply, action: (id: number) => Promise<void>): Promise<FastifyReply> {
    const params = idParams.safeParse(request.params);
    const night = params.success ? await this.repository.Owner(params.data.id) : null;
    if (!params.success || !night) {
      return reply.code(404).send({ error: 'Soirée introuvable' });
    }
    if (!this.CanManage(request, night.createdBy)) {
      return reply.code(403).send({ error: 'Seul l’organisateur ou un admin peut faire ça' });
    }
    await action(params.data.id);
    return reply.code(204).send();
  }

  private async OpenNight(id: number, reply: FastifyReply): Promise<{ createdBy: string } | null> {
    const night = await this.repository.Owner(id);
    if (!night) {
      await reply.code(404).send({ error: 'Soirée introuvable' });
      return null;
    }
    if (night.closed) {
      await reply.code(409).send({ error: 'Cette soirée est close' });
      return null;
    }
    return night;
  }

  private CanManage(request: FastifyRequest, createdBy: string): boolean {
    return IsAdmin(request.user) || request.user?.id === createdBy;
  }
}
