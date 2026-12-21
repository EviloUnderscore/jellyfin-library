import type { FastifyReply, FastifyRequest } from 'fastify';
import { IsAdmin } from './User.js';

export async function RequireUser(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  if (!request.user) {
    await reply.code(401).send({ error: 'Connexion requise' });
  }
}

export async function RequireAdmin(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  if (!IsAdmin(request.user)) {
    await reply.code(request.user ? 403 : 401).send({ error: 'Réservé aux admins' });
  }
}

export async function RequireSuperadmin(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  if (request.user?.role !== 'superadmin') {
    await reply.code(request.user ? 403 : 401).send({ error: 'Réservé au super admin' });
  }
}
