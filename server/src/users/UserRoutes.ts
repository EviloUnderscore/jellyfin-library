import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { RequireSuperadmin } from '../auth/Guards.js';
import type { UserRepository } from '../auth/UserRepository.js';

const params = z.object({ id: z.string().min(1).max(64) });
const body = z.object({ siteAdmin: z.boolean() });

export class UserRoutes {
  constructor(private readonly users: UserRepository) {}

  Register(app: FastifyInstance): void {
    app.get('/api/users', { preHandler: RequireSuperadmin }, async () => this.users.List());

    app.patch('/api/users/:id', { preHandler: RequireSuperadmin }, async (request, reply) => {
      const id = params.safeParse(request.params);
      const change = body.safeParse(request.body);
      if (!id.success || !change.success) {
        return reply.code(400).send({ error: 'Modification invalide' });
      }
      const updated = await this.users.SetSiteAdmin(id.data.id, change.data.siteAdmin);
      return updated ? reply.code(204).send() : reply.code(404).send({ error: 'Utilisateur introuvable' });
    });
  }
}
