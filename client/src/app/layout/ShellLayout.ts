import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/AuthService';

@Component({
  selector: 'app-shell-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './ShellLayout.html',
  styleUrl: './ShellLayout.scss',
})
export class ShellLayout {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected async OnLogout(): Promise<void> {
    await this.auth.Logout();
    await this.router.navigateByUrl('/login');
  }
}
