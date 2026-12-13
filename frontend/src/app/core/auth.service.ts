// Keeps track of who is logged in, and talks to /api/v1/auth.
//
// - The access token lives only in memory (a private field), NOT in localStorage,
//   so a malicious script on the page can't steal it from storage.
// - The refresh token lives in an httpOnly cookie that the browser sends automatically
//   to /api/v1/auth/*. We never see it in JavaScript.
// - On page load, restoreSession() asks /auth/refresh "am I still logged in?".

import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, firstValueFrom, map, Observable, of, shareReplay, tap } from 'rxjs';
import { Session, User } from './models';

const API = '/api/v1/auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly currentUser = signal<User | null>(null);
  private accessToken: string | null = null;
  private refreshInFlight: Observable<Session> | null = null;

  /** The logged-in user (or null). Components can read this signal in templates. */
  readonly user = this.currentUser.asReadonly();
  readonly isLoggedIn = computed(() => this.currentUser() !== null);

  getAccessToken(): string | null {
    return this.accessToken;
  }

  register(body: { name: string; email: string; password: string }): Observable<User> {
    return this.http.post<Session>(`${API}/register`, body).pipe(
      tap((session) => this.setSession(session)),
      map((session) => session.user),
    );
  }

  login(body: { email: string; password: string }): Observable<User> {
    return this.http.post<Session>(`${API}/login`, body).pipe(
      tap((session) => this.setSession(session)),
      map((session) => session.user),
    );
  }

  /**
   * Get a fresh access token using the refresh cookie.
   * If several requests fail at the same moment, they all share ONE refresh call.
   */
  refresh(): Observable<Session> {
    this.refreshInFlight ??= this.http.post<Session>(`${API}/refresh`, {}).pipe(
      tap((session) => this.setSession(session)),
      finalize(() => (this.refreshInFlight = null)),
      shareReplay(1),
    );
    return this.refreshInFlight;
  }

  /** Called once when the app starts (see app.config.ts). Never fails. */
  async restoreSession(): Promise<void> {
    await firstValueFrom(this.refresh().pipe(catchError(() => of(null))));
  }

  logout(): void {
    this.http
      .post(`${API}/logout`, {})
      .pipe(catchError(() => of(null)))
      .subscribe(() => {
        this.clearSession();
        this.router.navigate(['/login']);
      });
  }

  /** The refresh token is no longer valid: send the user back to the login page. */
  sessionExpired(): void {
    this.clearSession();
    this.router.navigate(['/login'], { queryParams: { expired: 1 } });
  }

  updateProfile(name: string): Observable<User> {
    return this.http.patch<{ user: User }>(`${API}/me`, { name }).pipe(
      map((res) => res.user),
      tap((user) => this.currentUser.set(user)),
    );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<User> {
    return this.http.post<Session>(`${API}/change-password`, { currentPassword, newPassword }).pipe(
      tap((session) => this.setSession(session)),
      map((session) => session.user),
    );
  }

  private setSession(session: Session): void {
    this.accessToken = session.accessToken;
    this.currentUser.set(session.user);
  }

  private clearSession(): void {
    this.accessToken = null;
    this.currentUser.set(null);
  }
}
