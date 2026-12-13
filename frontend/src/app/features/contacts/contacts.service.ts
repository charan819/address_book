// All HTTP calls for contacts. Components call these methods; they never build URLs themselves.
// (The auth token is added automatically by the interceptor.)

import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Contact, ContactInput, ContactQuery, Page, UpcomingBirthday } from '../../core/models';

const API = '/api/v1/contacts';

@Injectable({ providedIn: 'root' })
export class ContactsService {
  private readonly http = inject(HttpClient);

  list(query: ContactQuery = {}): Observable<Page<Contact>> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '')
        params = params.set(key, String(value));
    }
    return this.http.get<Page<Contact>>(API, { params });
  }

  get(id: string): Observable<Contact> {
    return this.http.get<Contact>(`${API}/${id}`);
  }

  create(input: ContactInput): Observable<Contact> {
    return this.http.post<Contact>(API, input);
  }

  update(id: string, changes: Partial<ContactInput>): Observable<Contact> {
    return this.http.patch<Contact>(`${API}/${id}`, changes);
  }

  /** Moves the contact to the trash (can be undone with restore). */
  trash(id: string): Observable<Contact> {
    return this.http.delete<Contact>(`${API}/${id}`);
  }

  restore(id: string): Observable<Contact> {
    return this.http.post<Contact>(`${API}/${id}/restore`, {});
  }

  deleteForever(id: string): Observable<void> {
    return this.http.delete<void>(`${API}/${id}/permanent`);
  }

  upcomingBirthdays(days = 30): Observable<UpcomingBirthday[]> {
    return this.http.get<UpcomingBirthday[]>(`${API}/birthdays/upcoming`, {
      params: { days },
    });
  }
}
