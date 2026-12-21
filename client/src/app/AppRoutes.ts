import { Routes } from '@angular/router';
import { AuthGuard, GuestGuard, SuperadminGuard } from './core/AuthGuard';

export const routes: Routes = [
  { path: 'login', canActivate: [GuestGuard], loadComponent: () => import('./pages/login/LoginPage').then((m) => m.LoginPage) },
  {
    path: '',
    canActivate: [AuthGuard],
    loadComponent: () => import('./layout/ShellLayout').then((m) => m.ShellLayout),
    children: [
      { path: '', title: 'Catalogue', loadComponent: () => import('./pages/catalog/CatalogPage').then((m) => m.CatalogPage) },
      { path: 'titre/:id', title: 'Fiche', loadComponent: () => import('./pages/title/TitlePage').then((m) => m.TitlePage) },
      { path: 'soirees', title: 'Soirées film', loadComponent: () => import('./pages/nights/NightsPage').then((m) => m.NightsPage) },
      { path: 'soirees/:id', title: 'Soirée film', loadComponent: () => import('./pages/night/NightPage').then((m) => m.NightPage) },
      { path: 'demandes', title: 'Demandes', loadComponent: () => import('./pages/requests/RequestsPage').then((m) => m.RequestsPage) },
      {
        path: 'utilisateurs',
        title: 'Utilisateurs',
        canActivate: [SuperadminGuard],
        loadComponent: () => import('./pages/users/UsersPage').then((m) => m.UsersPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
