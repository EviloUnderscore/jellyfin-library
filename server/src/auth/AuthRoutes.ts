import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { JellyfinClient } from './JellyfinClient.js';
import type { SessionStore } from './SessionStore.js';
import type { User } from './User.js';
import type { UserRepository } from './UserRepository.js';

export const SESSION_COOKIE = 'library_session';

const loginBody = z.object({
  username: z.string().trim().min(1).max(128),
  password: z.string().max(512),
});

declare module 'fastify' {
  interface FastifyRequest {
    user: User | null;
  }
}

export class AuthRoutes {
  constructor(
    private readonly jellyfin: JellyfinClient,
    private readonly users: UserRepository,
    private readonly sessions: SessionStore,
    private readonly secureCookie: boolean,
  ) {}

  Register(app: FastifyInstance): void {
    app.decorateRequest('user', null);
    app.addHook('onRequest', async (request) => {
      const token = request.cookies[SESSION_COOKIE];
      request.user = token ? await this.sessions.Find(token) : null;
    });
    app.post('/api/auth/login', { config: { rateLimit: { max: 10, timeWindow: '15 minutes' } } }, (request, reply) =>
      this.Login(request, reply),
    );
    app.post('/api/auth/logout', (request, reply) => this.Logout(request, reply));
    app.get('/api/auth/me', async (request, reply) => (request.user ? request.user : reply.code(401).send()));
  }

  private async Login(request: FastifyRequest, reply: FastifyReply): Promise<FastifyReply> {
    const parsed = loginBody.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Identifiant ou mot de passe manquant' });
    }
    const identity = await this.jellyfin.Authenticate(parsed.data.username, parsed.data.password);
    if (!identity) {
      return reply.code(401).send({ error: 'Identifiant ou mot de passe incorrect' });
    }
    const user = await this.users.Save(identity);
    const session = await this.sessions.Open(user.id);
    return reply
      .setCookie(SESSION_COOKIE, session.token, {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: this.secureCookie,
        expires: session.expiresAt,
      })
      .send(user);
  }

  private async Logout(request: FastifyRequest, reply: FastifyReply): Promise<FastifyReply> {
    const token = request.cookies[SESSION_COOKIE];
    if (token) {
      await this.sessions.Close(token);
    }
    return reply.clearCookie(SESSION_COOKIE, { path: '/' }).code(204).send();
  }
}
