import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ErrorMessage } from '../../core/Format';
import { AppUser } from '../../models/AppUser';
import { UserService } from '../../services/UserService';

@Component({
  selector: 'app-users-page',
  imports: [DatePipe],
  templateUrl: './UsersPage.html',
  styleUrl: './UsersPage.scss',
})
export class UsersPage {
  private readonly users = inject(UserService);

  protected readonly list = signal<AppUser[]>([]);
  protected readonly error = signal('');

  constructor() {
    void this.Refresh();
  }

  protected async Toggle(user: AppUser): Promise<void> {
    this.error.set('');
    try {
      await this.users.SetSiteAdmin(user.id, !user.siteAdmin);
      await this.Refresh();
    } catch (failure) {
      this.error.set(ErrorMessage(failure, 'Modification impossible.'));
    }
  }

  protected RoleLabel(user: AppUser): string {
    if (user.role === 'superadmin') {
      return 'Super admin';
    }
    if (user.jellyfinAdmin) {
      return 'Admin (via Jellyfin)';
    }
    return user.siteAdmin ? 'Admin' : 'Membre';
  }

  private async Refresh(): Promise<void> {
    this.list.set(await this.users.List());
  }
}
