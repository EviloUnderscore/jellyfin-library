import { describe, expect, it } from 'vitest';
import { JellyfinClient } from '../src/auth/JellyfinClient.js';

function FakeFetch(status: number, body: unknown): { fetcher: typeof fetch; calls: string[] } {
  const calls: string[] = [];
  const fetcher = (async (url: string | URL | Request) => {
    calls.push(String(url));
    return new Response(JSON.stringify(body), { status });
  }) as typeof fetch;
  return { fetcher, calls };
}

describe('JellyfinClient', () => {
  it('returns the user and closes the Jellyfin session on success', async () => {
    const fake = FakeFetch(200, {
      AccessToken: 'token',
      User: { Id: 'abc', Name: 'Olivier', Policy: { IsAdministrator: true } },
    });
    const user = await new JellyfinClient('http://jf', fake.fetcher).Authenticate('olivier', 'secret');
    expect(user).toEqual({ id: 'abc', name: 'Olivier', jellyfinAdmin: true });
    expect(fake.calls).toEqual(['http://jf/Users/AuthenticateByName', 'http://jf/Sessions/Logout']);
  });

  it('returns null on wrong credentials', async () => {
    const fake = FakeFetch(401, {});
    expect(await new JellyfinClient('http://jf', fake.fetcher).Authenticate('olivier', 'bad')).toBeNull();
  });

  it('refuses a disabled Jellyfin account', async () => {
    const fake = FakeFetch(200, { AccessToken: 't', User: { Id: 'x', Name: 'X', Policy: { IsDisabled: true } } });
    expect(await new JellyfinClient('http://jf', fake.fetcher).Authenticate('x', 'y')).toBeNull();
  });

  it('throws when Jellyfin is unreachable or failing', async () => {
    const fake = FakeFetch(500, {});
    await expect(new JellyfinClient('http://jf', fake.fetcher).Authenticate('x', 'y')).rejects.toThrow();
  });
});
