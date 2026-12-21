import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './AuthService';

export const AuthGuard: CanActivateFn = () =>
  inject(AuthService).user() ? true : inject(Router).createUrlTree(['/login']);

export const GuestGuard: CanActivateFn = () =>
  inject(AuthService).user() ? inject(Router).createUrlTree(['/']) : true;

export const SuperadminGuard: CanActivateFn = () =>
  inject(AuthService).isSuperadmin() ? true : inject(Router).createUrlTree(['/']);
