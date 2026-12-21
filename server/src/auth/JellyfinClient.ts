import type { JellyfinIdentity } from './User.js';

interface JellyfinAuthResponse {
  AccessToken: string;
  User: {
    Id: string;
    Name: string;
    Policy?: { IsAdministrator?: boolean; IsDisabled?: boolean };
  };
}

export class JellyfinClient {
  constructor(
    private readonly baseUrl: string,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  async Authenticate(username: string, password: string): Promise<JellyfinIdentity | null> {
    const response = await this.fetcher(`${this.baseUrl}/Users/AuthenticateByName`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: this.Header() },
      body: JSON.stringify({ Username: username, Pw: password }),
    });
    if (response.status === 401 || response.status === 400) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`Jellyfin a répondu ${response.status}`);
    }
    const body = (await response.json()) as JellyfinAuthResponse;
    await this.EndSession(body.AccessToken);
    if (body.User.Policy?.IsDisabled) {
      return null;
    }
    return { id: body.User.Id, name: body.User.Name, jellyfinAdmin: body.User.Policy?.IsAdministrator === true };
  }

  private async EndSession(token: string): Promise<void> {
    await this.fetcher(`${this.baseUrl}/Sessions/Logout`, {
      method: 'POST',
      headers: { Authorization: this.Header(token) },
    }).catch(() => undefined);
  }

  private Header(token?: string): string {
    const parts = ['Client="Library"', 'Device="library-server"', 'DeviceId="library-server"', 'Version="0.1.0"'];
    if (token) {
      parts.push(`Token="${token}"`);
    }
    return `MediaBrowser ${parts.join(', ')}`;
  }
}
