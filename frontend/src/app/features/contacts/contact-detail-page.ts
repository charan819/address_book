// Shows one contact with all its details. Actions: favourite, edit, delete (with undo).

import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { errorMessage } from '../../core/api-error';
import { Address, Contact } from '../../core/models';
import { Avatar } from '../../shared/avatar';
import { ConfirmService } from '../../shared/confirm-dialog';
import { NotifyService } from '../../shared/notify.service';
import { TagsService } from '../tags/tags.service';
import { ContactsService } from './contacts.service';

@Component({
  selector: 'app-contact-detail-page',
  imports: [
    RouterLink,
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTooltipModule,
    Avatar,
  ],
  templateUrl: './contact-detail-page.html',
  styleUrl: './contact-detail-page.scss',
})
export class ContactDetailPage {
  private readonly contactsService = inject(ContactsService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  private readonly notify = inject(NotifyService);
  protected readonly tagsService = inject(TagsService);

  /** From the URL: /contacts/:id */
  readonly id = input.required<string>();

  protected readonly contact = signal<Contact | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  protected readonly age = computed(() => {
    const birthday = this.contact()?.birthday;
    if (!birthday) return null;
    const b = new Date(birthday);
    const now = new Date();
    let age = now.getUTCFullYear() - b.getUTCFullYear();
    const hadBirthday =
      now.getUTCMonth() > b.getUTCMonth() ||
      (now.getUTCMonth() === b.getUTCMonth() && now.getUTCDate() >= b.getUTCDate());
    if (!hadBirthday) age--;
    return age;
  });

  constructor() {
    this.tagsService.refresh();
    // Load the contact whenever the :id in the URL changes.
    effect(() => this.load(this.id()));
  }

  private load(id: string): void {
    this.loading.set(true);
    this.error.set('');
    this.contactsService.get(id).subscribe({
      next: (contact) => {
        this.contact.set(contact);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Could not load this contact'));
        this.loading.set(false);
      },
    });
  }

  protected toggleFavorite(contact: Contact): void {
    this.contactsService.update(contact.id, { isFavorite: !contact.isFavorite }).subscribe({
      next: (updated) => this.contact.set(updated),
      error: (err) => this.notify.error(errorMessage(err)),
    });
  }

  protected delete(contact: Contact): void {
    this.confirm
      .ask({
        title: 'Delete contact?',
        message: `${contact.firstName} ${contact.lastName} will be moved to the trash. You can restore it later.`,
        confirmText: 'Delete',
        danger: true,
      })
      .subscribe((yes) => {
        if (!yes) return;
        this.contactsService.trash(contact.id).subscribe({
          next: () => {
            this.router.navigate(['/contacts']);
            this.notify.withUndo(`${contact.firstName} moved to trash`, () =>
              this.undoDelete(contact),
            );
          },
          error: (err) => this.notify.error(errorMessage(err)),
        });
      });
  }

  private undoDelete(contact: Contact): void {
    this.contactsService.restore(contact.id).subscribe({
      next: () => this.router.navigate(['/contacts', contact.id]),
      error: (err) => this.notify.error(errorMessage(err)),
    });
  }

  protected restore(contact: Contact): void {
    this.contactsService.restore(contact.id).subscribe({
      next: (restored) => {
        this.contact.set(restored);
        this.notify.success('Contact restored');
      },
      error: (err) => this.notify.error(errorMessage(err)),
    });
  }

  protected formatAddress(a: Address): string[] {
    return [
      a.line1,
      a.line2,
      [a.city, a.state, a.postalCode].filter(Boolean).join(', '),
      a.country,
    ].filter(Boolean);
  }

  protected mapsLink(a: Address): string {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(this.formatAddress(a).join(', '))}`;
  }
}
