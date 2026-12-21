import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/AuthService';
import { ErrorMessage, TmdbPoster } from '../../core/Format';
import { MediaRequest, RequestStatus, SearchResult } from '../../models/MediaRequest';
import { RequestService } from '../../services/RequestService';

@Component({
  selector: 'app-requests-page',
  imports: [FormsModule, RouterLink],
  templateUrl: './RequestsPage.html',
  styleUrl: './RequestsPage.scss',
})
export class RequestsPage {
  private readonly requests = inject(RequestService);
  protected readonly auth = inject(AuthService);

  protected readonly list = signal<MediaRequest[]>([]);
  protected readonly tab = signal<RequestStatus>('open');
  protected readonly query = signal('');
  protected readonly results = signal<SearchResult[] | null>(null);
  protected readonly searching = signal(false);
  protected readonly error = signal('');
  protected readonly shown = computed(() => this.list().filter((request) => request.status === this.tab()));
  protected readonly counts = computed(() => ({
    open: this.list().filter((request) => request.status === 'open').length,
    available: this.list().filter((request) => request.status === 'available').length,
    rejected: this.list().filter((request) => request.status === 'rejected').length,
  }));
  protected readonly poster = TmdbPoster;

  constructor() {
    void this.Refresh();
  }

  protected async Search(): Promise<void> {
    const query = this.query().trim();
    if (query.length < 2) {
      return;
    }
    this.searching.set(true);
    this.error.set('');
    try {
      this.results.set(await this.requests.Search(query));
    } catch (failure) {
      this.error.set(ErrorMessage(failure, 'Recherche impossible.'));
    } finally {
      this.searching.set(false);
    }
  }

  protected async Request(result: SearchResult): Promise<void> {
    await this.Run(() => this.requests.Create(result));
    this.results.set(this.results()?.map((item) => (item === result ? { ...item, requested: true } : item)) ?? null);
    this.tab.set('open');
  }

  protected Vote(request: MediaRequest): Promise<void> {
    return this.Run(() => this.requests.Vote(request.id, !request.votedByMe));
  }

  protected SetStatus(request: MediaRequest, status: RequestStatus): Promise<void> {
    return this.Run(() => this.requests.SetStatus(request.id, status));
  }

  protected Delete(request: MediaRequest): Promise<void> {
    return this.Run(() => this.requests.Delete(request.id));
  }

  protected CanDelete(request: MediaRequest): boolean {
    return this.auth.isAdmin() || request.requestedBy === this.auth.user()?.name;
  }

  private async Run(action: () => Promise<unknown>): Promise<void> {
    this.error.set('');
    try {
      await action();
      await this.Refresh();
    } catch (failure) {
      this.error.set(ErrorMessage(failure, 'Action impossible.'));
    }
  }

  private async Refresh(): Promise<void> {
    this.list.set(await this.requests.List());
  }
}
