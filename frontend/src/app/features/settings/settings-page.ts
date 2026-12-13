// Account settings: change display name and password.

import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { errorMessage } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { NotifyService } from '../../shared/notify.service';

/** Form-level rule: "new password" and "confirm password" must be equal. */
function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const { newPassword, confirmPassword } = group.value as Record<string, string>;
  return newPassword === confirmPassword ? null : { mismatch: true };
}

@Component({
  selector: 'app-settings-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  template: `
    <div class="page narrow">
      <header class="page-header">
        <h1>Settings</h1>
      </header>

      <section class="form-card">
        <h2><mat-icon>person</mat-icon> Profile</h2>
        <form [formGroup]="profile" (ngSubmit)="saveProfile()">
          <mat-form-field appearance="outline">
            <mat-label>Name</mat-label>
            <input matInput formControlName="name" />
            @if (profile.controls.name.hasError('required')) {
              <mat-error>Name is required</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Email</mat-label>
            <input matInput [value]="auth.user()?.email" disabled />
            <mat-hint>Email can't be changed</mat-hint>
          </mat-form-field>
          <div class="actions">
            <button
              matButton="filled"
              type="submit"
              [disabled]="profile.pristine || savingProfile()"
            >
              Save profile
            </button>
          </div>
        </form>
      </section>

      <section class="form-card">
        <h2><mat-icon>lock</mat-icon> Change password</h2>
        <p class="muted">Changing your password logs you out on all other devices.</p>
        @if (passwordError()) {
          <p class="error-box" role="alert">{{ passwordError() }}</p>
        }
        <form [formGroup]="password" (ngSubmit)="changePassword()">
          <mat-form-field appearance="outline">
            <mat-label>Current password</mat-label>
            <input
              matInput
              type="password"
              formControlName="currentPassword"
              autocomplete="current-password"
            />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>New password</mat-label>
            <input
              matInput
              type="password"
              formControlName="newPassword"
              autocomplete="new-password"
            />
            <mat-hint>At least 8 characters</mat-hint>
            @if (password.controls.newPassword.hasError('minlength')) {
              <mat-error>At least 8 characters</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Confirm new password</mat-label>
            <input
              matInput
              type="password"
              formControlName="confirmPassword"
              autocomplete="new-password"
            />
          </mat-form-field>
          @if (password.hasError('mismatch') && password.controls.confirmPassword.touched) {
            <p class="field-error">The new passwords don't match</p>
          }
          <div class="actions">
            <button matButton="filled" type="submit" [disabled]="savingPassword()">
              Change password
            </button>
          </div>
        </form>
      </section>
    </div>
  `,
  styles: `
    form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      max-width: 420px;
    }
    .form-card {
      padding: 16px 20px;
      margin-bottom: 16px;
      border-radius: 16px;
      background: var(--mat-sys-surface-container-low);
      h2 {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0 0 16px;
        font: var(--mat-sys-title-small);
        color: var(--mat-sys-primary);
      }
    }
    .actions {
      margin-top: 8px;
    }
    .field-error {
      color: var(--mat-sys-error);
      font: var(--mat-sys-body-small);
      margin: 0;
    }
  `,
})
export class SettingsPage {
  protected readonly auth = inject(AuthService);
  private readonly notify = inject(NotifyService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly savingProfile = signal(false);
  protected readonly savingPassword = signal(false);
  protected readonly passwordError = signal('');

  protected readonly profile = this.fb.group({
    name: [this.auth.user()?.name ?? '', [Validators.required, Validators.maxLength(100)]],
  });

  protected readonly password = this.fb.group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  protected saveProfile(): void {
    if (this.profile.invalid) return;
    this.savingProfile.set(true);
    this.auth.updateProfile(this.profile.getRawValue().name).subscribe({
      next: () => {
        this.notify.success('Profile saved');
        this.profile.markAsPristine();
        this.savingProfile.set(false);
      },
      error: (err) => {
        this.notify.error(errorMessage(err));
        this.savingProfile.set(false);
      },
    });
  }

  protected changePassword(): void {
    if (this.password.invalid) {
      this.password.markAllAsTouched();
      return;
    }
    this.savingPassword.set(true);
    this.passwordError.set('');
    const { currentPassword, newPassword } = this.password.getRawValue();
    this.auth.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.notify.success('Password changed');
        this.password.reset();
        this.savingPassword.set(false);
      },
      error: (err) => {
        this.passwordError.set(errorMessage(err, 'Could not change the password'));
        this.savingPassword.set(false);
      },
    });
  }
}
