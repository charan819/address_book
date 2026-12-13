// The main page: search, filter, sort and page through contacts.
//
// How it works with signals:
//   searchText, sort, page ... are signals (values that can change)
//   `query` is computed from them; whenever any of them changes, the list reloads.
// The "favourite" and "tag" filters live in the URL (?favorite=true&tag=...),
// so links like "Favourites" in the side menu work and can be bookmarked.

import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import { errorMessage } from '../../core/api-error';
import { Contact, SortOption, UpcomingBirthday } from '../../core/models';
import { Avatar } from '../../shared/avatar';
import { NotifyService } from '../../shared/notify.service';
import { TagsService } from '../tags/tags.service';
import { ContactsService } from './contacts.service';

@Component({
  selector: 'app-contact-list-page',
  imports: [
    FormsModule,
    RouterLink,
    DatePipe,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatSelectModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatTooltipModule,
    Avatar,
  ],
  templateUrl: './contact-list-page.html',
  styleUrl: './contact-list-page.scss',
})
export class ContactListPage {
  private readonly contacts = inject(ContactsService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotifyService);
  protected readonly tagsService = inject(TagsService);

  // From the URL query string (bound by the router)
  readonly favorite = input<string>();
  readonly tag = input<string>();

  protected readonly searchText = signal('');
  protected readonly sort = signal<SortOption>('name');
  protected readonly page = signal(1);
  protected readonly pageSize = signal(20);
  private readonly reloadCounter = signal(0);

  protected readonly sortOptions: { value: SortOption; label: string }[] = [
    { value: 'name', label: 'Name (A–Z)' },
    { value: '-name', label: 'Name (Z–A)' },
    { value: '-createdAt', label: 'Newest first' },
    { value: 'createdAt', label: 'Oldest first' },
    { value: '-updatedAt', label: 'Recently updated' },
  ];

  /** Waits until the user stops typing for 250 ms before searching. */
  private readonly debouncedSearch = toSignal(
    toObservable(this.searchText).pipe(debounceTime(250), distinctUntilChanged()),
    { initialValue: '' },
  );

  private readonly query = computed(() => ({
    search: this.debouncedSearch().trim() || undefined,
    favorite: this.favorite() === 'true' ? true : undefined,
    tag: this.tag() || undefined,
    sort: this.sort(),
    page: this.page(),
    pageSize: this.pageSize(),
    reload: this.reloadCounter(), // changing this forces a reload
  }));

  protected readonly loading = signal(true);
  protected readonly error = signal('');

  /** The current page of results; reloads automatically when `query` changes. */
  protected readonly result = toSignal(
    toObservable(this.query).pipe(
      tap(() => {
        this.loading.set(true);
        this.error.set('');
      }),
      switchMap(({ reload: _reload, ...q }) =>
        this.contacts.list(q).pipe(
          catchError((err) => {
            this.error.set(errorMessage(err, 'Could not load contacts'));
            return of(null);
          }),
        ),
      ),
      tap(() => this.loading.set(false)),
    ),
    { initialValue: null },
  );

  protected readonly hasFilters = computed(
    () => !!(this.debouncedSearch() || this.favorite() || this.tag()),
  );

  protected readonly birthdays = signal<UpcomingBirthday[]>([]);

  constructor() {
    this.tagsService.refresh();
    this.contacts.upcomingBirthdays(14).subscribe({
      next: (list) => this.birthdays.set(list),
      error: () => undefined,
    });

    // Go back to page 1 whenever the search or filters change.
    effect(() => {
      this.debouncedSearch();
      this.favorite();
      this.tag();
      this.sort();
      untracked(() => this.page.set(1));
    });
  }

  protected setFilter(filter: { favorite?: string | null; tag?: string | null }): void {
    this.router.navigate([], { queryParams: filter, queryParamsHandling: 'merge' });
  }

  protected onPage(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.page.set(event.pageIndex + 1);
  }

  protected toggleFavorite(contact: Contact, event: Event): void {
    event.stopPropagation();
    event.preventDefault();
    this.contacts.update(contact.id, { isFavorite: !contact.isFavorite }).subscribe({
      next: () => this.reloadCounter.update((n) => n + 1),
      error: (err) => this.notify.error(errorMessage(err)),
    });
  }

  protected primaryPhone(contact: Contact): string {
    return (contact.phones.find((p) => p.isPrimary) ?? contact.phones[0])?.number ?? '';
  }

  protected primaryEmail(contact: Contact): string {
    return (contact.emails.find((e) => e.isPrimary) ?? contact.emails[0])?.email ?? '';
  }

  protected clearFilters(): void {
    this.searchText.set('');
    this.router.navigate([], { queryParams: {} });
  }
}
