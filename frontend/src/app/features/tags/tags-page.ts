// Create, rename, recolour and delete tags. Clicking a tag shows its contacts.

import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { errorMessage } from '../../core/api-error';
import { Tag } from '../../core/models';
import { ConfirmService } from '../../shared/confirm-dialog';
import { NotifyService } from '../../shared/notify.service';
import { TagsService } from './tags.service';

const PALETTE = [
  '#e53935',
  '#fb8c00',
  '#fdd835',
  '#43a047',
  '#00897b',
  '#1e88e5',
  '#5c6bc0',
  '#8e24aa',
  '#d81b60',
  '#6d4c41',
];

@Component({
  selector: 'app-tags-page',
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatTooltipModule,
  ],
  template: `
    <div class="page narrow">
      <header class="page-header">
        <div>
          <h1>Tags</h1>
          <p class="muted">Group your contacts, e.g. Family, Work, Gym.</p>
        </div>
      </header>

      <form class="new-tag" (ngSubmit)="create()">
        <input
          type="color"
          [value]="newColor"
          (input)="newColor = colorOf($event)"
          aria-label="Tag colour"
          class="color"
        />
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="grow">
          <mat-label>New tag name</mat-label>
          <input
            matInput
            [(ngModel)]="newName"
            name="name"
            maxlength="30"
            data-testid="new-tag-name"
          />
        </mat-form-field>
        <button matButton="filled" type="submit" [disabled]="!newName.trim()">
          <mat-icon>add</mat-icon> Add tag
        </button>
      </form>

      <ul class="tag-list">
        @for (t of tagsService.tags(); track t.id) {
          <li>
            @if (editingId() === t.id) {
              <input
                type="color"
                [value]="editColor"
                (input)="editColor = colorOf($event)"
                class="color"
                aria-label="Tag colour"
              />
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="grow">
                <mat-label>Name</mat-label>
                <input
                  matInput
                  [(ngModel)]="editName"
                  maxlength="30"
                  (keydown.enter)="saveEdit(t)"
                />
              </mat-form-field>
              <button matButton="filled" (click)="saveEdit(t)">Save</button>
              <button matButton (click)="editingId.set(null)">Cancel</button>
            } @else {
              <span class="dot big" [style.background]="t.color"></span>
              <a class="grow name" [routerLink]="['/contacts']" [queryParams]="{ tag: t.id }">{{
                t.name
              }}</a>
              <span class="muted"
                >{{ t.contactCount ?? 0 }} {{ t.contactCount === 1 ? 'contact' : 'contacts' }}</span
              >
              <button matIconButton (click)="startEdit(t)" matTooltip="Edit" aria-label="Edit tag">
                <mat-icon>edit</mat-icon>
              </button>
              <button matIconButton (click)="delete(t)" matTooltip="Delete" aria-label="Delete tag">
                <mat-icon>delete_outline</mat-icon>
              </button>
            }
          </li>
        } @empty {
          <li class="muted">No tags yet.</li>
        }
      </ul>
    </div>
  `,
  styles: `
    .new-tag,
    .tag-list li {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .new-tag {
      margin-bottom: 16px;
    }
    .grow {
      flex: 1;
    }
    .color {
      width: 40px;
      height: 40px;
      padding: 0;
      border: none;
      background: none;
      cursor: pointer;
    }
    .tag-list {
      list-style: none;
      padding: 0;
      margin: 0;
      li {
        padding: 8px 0;
        min-height: 48px;
        border-bottom: 1px solid var(--mat-sys-outline-variant);
      }
    }
    .name {
      color: inherit;
      font-weight: 500;
      text-decoration: none;
      &:hover {
        text-decoration: underline;
      }
    }
    .dot.big {
      width: 16px;
      height: 16px;
    }
  `,
})
export class TagsPage {
  protected readonly tagsService = inject(TagsService);
  private readonly confirm = inject(ConfirmService);
  private readonly notify = inject(NotifyService);

  protected newName = '';
  protected newColor = PALETTE[Math.floor(Math.random() * PALETTE.length)];

  protected readonly editingId = signal<string | null>(null);
  protected editName = '';
  protected editColor = '#5c6bc0';

  constructor() {
    this.tagsService.refresh();
  }

  protected create(): void {
    const name = this.newName.trim();
    if (!name) return;
    this.tagsService.create({ name, color: this.newColor }).subscribe({
      next: () => {
        this.newName = '';
        this.newColor = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      },
      error: (err) => this.notify.error(errorMessage(err)),
    });
  }

  protected colorOf(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected startEdit(tag: Tag): void {
    this.editingId.set(tag.id);
    this.editName = tag.name;
    this.editColor = tag.color;
  }

  protected saveEdit(tag: Tag): void {
    this.tagsService
      .update(tag.id, { name: this.editName.trim(), color: this.editColor })
      .subscribe({
        next: () => this.editingId.set(null),
        error: (err) => this.notify.error(errorMessage(err)),
      });
  }

  protected delete(tag: Tag): void {
    const count = tag.contactCount ?? 0;
    this.confirm
      .ask({
        title: `Delete "${tag.name}"?`,
        message:
          count > 0
            ? `It will be removed from ${count} ${count === 1 ? 'contact' : 'contacts'}. The contacts themselves are kept.`
            : 'This tag is not used by any contact.',
        confirmText: 'Delete',
        danger: true,
      })
      .subscribe((yes) => {
        if (!yes) return;
        this.tagsService.delete(tag.id).subscribe({
          next: () => this.notify.success('Tag deleted'),
          error: (err) => this.notify.error(errorMessage(err)),
        });
      });
  }
}
