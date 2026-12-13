// Small pop-up messages at the bottom of the screen ("snackbars"), with an optional Undo button.

import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class NotifyService {
  private readonly snackBar = inject(MatSnackBar);

  success(message: string): void {
    this.snackBar.open(message, 'OK', { duration: 3000 });
  }

  error(message: string): void {
    this.snackBar.open(message, 'Dismiss', { duration: 6000, panelClass: 'snack-error' });
  }

  /** Shows the message with an "Undo" button; calls `onUndo` if it's clicked. */
  withUndo(message: string, onUndo: () => void): void {
    this.snackBar.open(message, 'Undo', { duration: 7000 }).onAction().subscribe(onUndo);
  }
}
