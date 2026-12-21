import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/AuthService';
import { Duration, ErrorMessage, ImageUrl, JellyfinUrl, LanguageName, Quality, Size } from '../../core/Format';
import { NightSummary } from '../../models/Night';
import { TitleDetail, Track } from '../../models/Title';
import { CatalogService } from '../../services/CatalogService';
import { NightService } from '../../services/NightService';

@Component({
  selector: 'app-title-page',
  imports: [FormsModule, RouterLink],
  templateUrl: './TitlePage.html',
  styleUrl: './TitlePage.scss',
})
export class TitlePage {
  private readonly catalog = inject(CatalogService);
  private readonly nights = inject(NightService);
  protected readonly auth = inject(AuthService);

  readonly id = input.required<string>();

  protected readonly title = signal<TitleDetail | null>(null);
  protected readonly error = signal('');
  protected readonly openNights = signal<NightSummary[]>([]);
  protected readonly nightId = signal<number | null>(null);
  protected readonly nightMessage = signal('');
  protected readonly openSeason = signal<number | null>(null);

  protected readonly imageUrl = ImageUrl;
  protected readonly languageName = LanguageName;
  protected readonly quality = Quality;
  protected readonly duration = Duration;
  protected readonly size = Size;
  protected readonly jellyfinUrl = JellyfinUrl;
  protected readonly frenchAudio = computed(() => this.title()?.audioLangs.includes('fr') ?? false);

  ngOnInit(): void {
    void this.Load();
  }

  protected TrackLabel(track: Track): string {
    const parts = [LanguageName(track.lang), track.codec.toUpperCase()];
    if (track.layout || track.channels) {
      parts.push(track.layout ?? `${track.channels} canaux`);
    }
    if (track.forced) {
      parts.push('forcés');
    }
    if (track.sdh) {
      parts.push('malentendants');
    }
    if (track.external !== undefined) {
      parts.push(track.external ? 'externe' : 'interne');
    }
    return parts.join(' · ');
  }

  protected async AddToNight(): Promise<void> {
    const nightId = this.nightId();
    if (!nightId) {
      return;
    }
    try {
      await this.nights.AddCandidate(nightId, this.id());
      this.nightMessage.set('Ajouté à la soirée, avec ton vote.');
    } catch (failure) {
      this.nightMessage.set(ErrorMessage(failure, 'Ajout impossible.'));
    }
  }

  private async Load(): Promise<void> {
    try {
      this.title.set(await this.catalog.Get(this.id()));
      const open = (await this.nights.List()).filter((night) => !night.closedAt);
      this.openNights.set(open);
      this.nightId.set(open[0]?.id ?? null);
    } catch {
      this.error.set('Titre introuvable.');
    }
  }
}
