import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/AuthService';
import { ErrorMessage, ImageUrl } from '../../core/Format';
import { NightSummary } from '../../models/Night';
import { NightService } from '../../services/NightService';

@Component({
  selector: 'app-nights-page',
  imports: [FormsModule, RouterLink, DatePipe],
  templateUrl: './NightsPage.html',
  styleUrl: './NightsPage.scss',
})
export class NightsPage {
  private readonly nights = inject(NightService);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  protected readonly list = signal<NightSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected name = '';
  protected date = '';
  protected readonly imageUrl = ImageUrl;

  constructor() {
    this.nights
      .List()
      .then((list) => this.list.set(list))
      .finally(() => this.loading.set(false));
  }

  protected async Create(): Promise<void> {
    this.error.set('');
    try {
      const id = await this.nights.Create(this.name.trim(), this.date ? new Date(this.date).toISOString() : null);
      await this.router.navigate(['/soirees', id]);
    } catch (failure) {
      this.error.set(ErrorMessage(failure, 'Création impossible.'));
    }
  }
}
