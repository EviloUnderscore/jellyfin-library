import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/AuthService';
import { Duration, ErrorMessage, ImageUrl } from '../../core/Format';
import { NightCandidate, NightDetail } from '../../models/Night';
import { CatalogService } from '../../services/CatalogService';
import { NightService } from '../../services/NightService';

@Component({
  selector: 'app-night-page',
  imports: [FormsModule, RouterLink, DatePipe],
  templateUrl: './NightPage.html',
  styleUrl: './NightPage.scss',
})
export class NightPage {
  private readonly nights = inject(NightService);
  private readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  readonly id = input.required<string>();

  protected readonly night = signal<NightDetail | null>(null);
  protected readonly error = signal('');
  protected readonly query = signal('');
  protected readonly imageUrl = ImageUrl;
  protected readonly duration = Duration;
  protected readonly canManage = computed(
    () => this.auth.isAdmin() || this.night()?.createdById === this.auth.user()?.id,
  );
  protected readonly maxVotes = computed(() => Math.max(1, ...(this.night()?.candidates.map((c) => c.votes) ?? [0])));
  protected readonly suggestions = computed(() => {
    const query = this.query().toLowerCase().trim();
    const taken = new Set(this.night()?.candidates.map((candidate) => candidate.titleId));
    if (query.length < 2) {
      return [];
    }
    return (this.catalog.catalog()?.titles ?? [])
      .filter((title) => !taken.has(title.id) && `${title.name} ${title.originalName ?? ''}`.toLowerCase().includes(query))
      .slice(0, 8);
  });

  ngOnInit(): void {
    void this.catalog.Load();
    void this.Refresh();
  }

  protected Add(titleId: string): Promise<void> {
    this.query.set('');
    return this.Run(() => this.nights.AddCandidate(this.NightId(), titleId));
  }

  protected Vote(candidate: NightCandidate): Promise<void> {
    return this.Run(() => this.nights.Vote(this.NightId(), candidate.titleId, !candidate.votedByMe));
  }

  protected Remove(candidate: NightCandidate): Promise<void> {
    return this.Run(() => this.nights.RemoveCandidate(this.NightId(), candidate.titleId));
  }

  protected CanRemove(candidate: NightCandidate): boolean {
    return this.canManage() || candidate.addedById === this.auth.user()?.id;
  }

  protected Close(): Promise<void> {
    return this.Run(() => this.nights.Close(this.NightId()));
  }

  protected Reopen(): Promise<void> {
    return this.Run(() => this.nights.Reopen(this.NightId()));
  }

  protected async Delete(): Promise<void> {
    try {
      await this.nights.Delete(this.NightId());
      await this.router.navigateByUrl('/soirees');
    } catch (failure) {
      this.error.set(ErrorMessage(failure, 'Suppression impossible.'));
    }
  }

  private NightId(): number {
    return Number(this.id());
  }

  private async Run(action: () => Promise<unknown>): Promise<void> {
    this.error.set('');
    try {
      await action();
    } catch (failure) {
      this.error.set(ErrorMessage(failure, 'Action impossible.'));
    }
    await this.Refresh();
  }

  private async Refresh(): Promise<void> {
    try {
      this.night.set(await this.nights.Get(this.NightId()));
    } catch {
      this.error.set('Soirée introuvable.');
    }
  }
}
