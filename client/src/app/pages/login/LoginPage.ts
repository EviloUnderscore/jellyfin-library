import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/AuthService';

@Component({
  selector: 'app-login-page',
  imports: [FormsModule],
  templateUrl: './LoginPage.html',
  styleUrl: './LoginPage.scss',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected username = '';
  protected password = '';
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected async OnSubmit(): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.auth.Login(this.username, this.password);
      await this.router.navigateByUrl('/');
    } catch (failure) {
      this.error.set(this.Message(failure));
    } finally {
      this.busy.set(false);
    }
  }

  private Message(failure: unknown): string {
    if (failure instanceof HttpErrorResponse) {
      if (failure.status === 401) {
        return 'Identifiant ou mot de passe incorrect.';
      }
      if (failure.status === 429) {
        return 'Trop de tentatives. Réessaie dans quelques minutes.';
      }
    }
    return 'Connexion impossible pour le moment.';
  }
}
