// HTTP calls for tags, plus a shared signal with the current list so every page
// (list filters, contact form, detail page) shows the same, up-to-date tags.

import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Tag } from '../../core/models';

const API = '/api/v1/tags';

@Injectable({ providedIn: 'root' })
export class TagsService {
  private readonly http = inject(HttpClient);

  private readonly allTags = signal<Tag[]>([]);
  readonly tags = this.allTags.asReadonly();
  /** Quick lookup: tag id → tag */
  readonly byId = computed(() => new Map(this.allTags().map((t) => [t.id, t])));

  load(): Observable<Tag[]> {
    return this.http.get<Tag[]>(API).pipe(tap((tags) => this.allTags.set(tags)));
  }

  /** Load once in the background; errors are ignored (pages still work without tags). */
  refresh(): void {
    this.load().subscribe({ error: () => undefined });
  }

  create(body: { name: string; color?: string }): Observable<Tag> {
    return this.http.post<Tag>(API, body).pipe(tap(() => this.refresh()));
  }

  update(id: string, body: { name?: string; color?: string }): Observable<Tag> {
    return this.http.patch<Tag>(`${API}/${id}`, body).pipe(tap(() => this.refresh()));
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${API}/${id}`).pipe(tap(() => this.refresh()));
  }
}
