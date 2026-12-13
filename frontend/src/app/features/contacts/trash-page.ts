// Deleted contacts. They can be restored, or deleted forever.

import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { errorMessage } from '../../core/api-error';
import { Contact } from '../../core/models';
import { Avatar } from '../../shared/avatar';
import { ConfirmService } from '../../shared/confirm-dialog';
import { NotifyService } from '../../shared/notify.service';
import { ContactsService } from './contacts.service';

@Component({
  selector: 'app-trash-page',
  imports: [RouterLink, DatePipe, MatButtonModule, MatIconModule, MatProgressBarModule, Avatar],
  template: `
    <div class="page narrow">
      <header class="page-header">
        <div>
          <h1>Trash</h1>
          <p class="muted">Deleted contacts stay here until you delete them forever.</p>
        </div>
      </header>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" />
      }
      @if (error()) {
        <p class="error-box" role="alert">{{ error() }}</p>
      }

      @if (!loading() && contacts().length === 0 && !error()) {
        <div class="empty">
          <mat-icon>delete_outline</mat-icon>
          <p>The trash is empty.</p>
        </div>
      }

      <ul class="trash-list">
        @for (c of contacts(); track c.id) {
          <li>
            <app-avatar [firstName]="c.firstName" [lastName]="c.lastName" />
            <div class="main">
              <a [routerLink]="['/contacts', c.id]">{{ c.firstName }} {{ c.lastName }}</a>
              <span class="muted">Deleted {{ c.deletedAt | date: 'medium' }}</span>
            </div>
            <button matButton="tonal" (click)="restore(c)">
              <mat-icon>restore</mat-icon> Restore
            </button>
            <button matButton class="danger-text" (click)="deleteForever(c)">Delete forever</button>
          </li>
        }
      </ul>
    </div>
  `,
  styles: `
    .trash-list {
      list-style: none;
      padding: 0;
      margin: 0;
      li {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 0;
        border-bottom: 1px solid var(--mat-sys-outline-variant);
      }
    }
    .main {
      flex: 1;
      display: flex;
      flex-direction: column;
      a {
        color: inherit;
        font-weight: 500;
      }
    }
    .empty {
      text-align: center;
      padding: 48px 0;
      color: var(--mat-sys-on-surface-variant);
      mat-icon {
        font-size: 48px;
        width: 48px;
        height: 48px;
      }
    }
  `,
})
export class TrashPage {
  private readonly contactsService = inject(ContactsService);
  private readonly confirm = inject(ConfirmService);
  private readonly notify = inject(NotifyService);

  protected readonly contacts = signal<Contact[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  constructor() {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.contactsService.list({ trash: true, sort: '-updatedAt', pageSize: 100 }).subscribe({
      next: (page) => {
        this.contacts.set(page.items);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Could not load the trash'));
        this.loading.set(false);
      },
    });
  }

  protected restore(contact: Contact): void {
    this.contactsService.restore(contact.id).subscribe({
      next: () => {
        this.notify.success(`${contact.firstName} restored`);
        this.load();
      },
      error: (err) => this.notify.error(errorMessage(err)),
    });
  }

  protected deleteForever(contact: Contact): void {
    this.confirm
      .ask({
        title: 'Delete forever?',
        message: `${contact.firstName} ${contact.lastName} will be permanently deleted. This cannot be undone.`,
        confirmText: 'Delete forever',
        danger: true,
      })
      .subscribe((yes) => {
        if (!yes) return;
        this.contactsService.deleteForever(contact.id).subscribe({
          next: () => {
            this.notify.success('Contact permanently deleted');
            this.load();
          },
          error: (err) => this.notify.error(errorMessage(err)),
        });
      });
  }
}
