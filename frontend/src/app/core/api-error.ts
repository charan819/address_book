// Turns an HTTP error from our API into text we can show the user.
// The backend always answers errors as:
//   { "error": { "code": "...", "message": "...", "details": [{ "field": "...", "message": "..." }] } }

import { HttpErrorResponse } from '@angular/common/http';

interface ApiErrorBody {
  error?: { code?: string; message?: string; details?: { field: string; message: string }[] };
}

export function errorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Cannot reach the server. Is the backend running?';
    return (err.error as ApiErrorBody | null)?.error?.message ?? fallback;
  }
  return fallback;
}

/** Field-level problems, e.g. ["emails.0.email: Invalid email address"]. */
export function errorDetails(err: unknown): string[] {
  if (!(err instanceof HttpErrorResponse)) return [];
  const details = (err.error as ApiErrorBody | null)?.error?.details ?? [];
  return details.map((d) => `${d.field}: ${d.message}`);
}
