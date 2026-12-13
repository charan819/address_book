// Which page shows for which URL.
// Pages are "lazy loaded" (loadComponent): their code is only downloaded when first visited.

import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guards';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Log in · Address Book',
    loadComponent: () => import('./features/auth/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    title: 'Create account · Address Book',
    loadComponent: () => import('./features/auth/register-page').then((m) => m.RegisterPage),
  },
  {
    // Everything inside the Shell (toolbar + side menu) requires login.
    path: '',
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'contacts' },
      {
        path: 'contacts',
        title: 'Contacts · Address Book',
        loadComponent: () =>
          import('./features/contacts/contact-list-page').then((m) => m.ContactListPage),
      },
      {
        path: 'contacts/new',
        title: 'New contact · Address Book',
        loadComponent: () =>
          import('./features/contacts/contact-form-page').then((m) => m.ContactFormPage),
      },
      {
        path: 'contacts/:id',
        title: 'Contact · Address Book',
        loadComponent: () =>
          import('./features/contacts/contact-detail-page').then((m) => m.ContactDetailPage),
      },
      {
        path: 'contacts/:id/edit',
        title: 'Edit contact · Address Book',
        loadComponent: () =>
          import('./features/contacts/contact-form-page').then((m) => m.ContactFormPage),
      },
      {
        path: 'tags',
        title: 'Tags · Address Book',
        loadComponent: () => import('./features/tags/tags-page').then((m) => m.TagsPage),
      },
      {
        path: 'trash',
        title: 'Trash · Address Book',
        loadComponent: () => import('./features/contacts/trash-page').then((m) => m.TrashPage),
      },
      {
        path: 'settings',
        title: 'Settings · Address Book',
        loadComponent: () =>
          import('./features/settings/settings-page').then((m) => m.SettingsPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
