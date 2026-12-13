// One page for both "New contact" (/contacts/new) and "Edit contact" (/contacts/:id/edit).
//
// Uses Angular *reactive forms*: the form's structure and validation rules are defined
// here in TypeScript, and the HTML just connects inputs to them with formControlName.
// Phones, emails and addresses are FormArrays, lists the user can add to and remove from.

import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormArray, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { errorDetails, errorMessage } from '../../core/api-error';
import {
  Address,
  ADDRESS_LABELS,
  Contact,
  ContactEmail,
  ContactInput,
  EMAIL_LABELS,
  Phone,
  PHONE_LABELS,
} from '../../core/models';
import { NotifyService } from '../../shared/notify.service';
import { TagsService } from '../tags/tags.service';
import { ContactsService } from './contacts.service';

/** Digits, spaces and + - ( ) only. Same rule as the backend. */
const PHONE_PATTERN = /^\+?[0-9\s\-().]{3,25}$/;

// Helper functions that build one row of each list.
function phoneGroup(fb: NonNullableFormBuilder, p?: Partial<Phone>) {
  return fb.group({
    label: [p?.label ?? ('mobile' as Phone['label'])],
    number: [p?.number ?? '', Validators.pattern(PHONE_PATTERN)],
    isPrimary: [p?.isPrimary ?? false],
  });
}

function emailGroup(fb: NonNullableFormBuilder, e?: Partial<ContactEmail>) {
  return fb.group({
    label: [e?.label ?? ('personal' as ContactEmail['label'])],
    email: [e?.email ?? '', Validators.email],
    isPrimary: [e?.isPrimary ?? false],
  });
}

function addressGroup(fb: NonNullableFormBuilder, a?: Partial<Address>) {
  return fb.group({
    label: [a?.label ?? ('home' as Address['label'])],
    line1: [a?.line1 ?? '', Validators.maxLength(200)],
    line2: [a?.line2 ?? '', Validators.maxLength(200)],
    city: [a?.city ?? '', Validators.maxLength(100)],
    state: [a?.state ?? '', Validators.maxLength(100)],
    postalCode: [a?.postalCode ?? '', Validators.maxLength(20)],
    country: [a?.country ?? '', Validators.maxLength(100)],
    isPrimary: [a?.isPrimary ?? false],
  });
}

type ListName = 'phones' | 'emails' | 'addresses';

@Component({
  selector: 'app-contact-form-page',
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTooltipModule,
  ],
  templateUrl: './contact-form-page.html',
  styleUrl: './contact-form-page.scss',
})
export class ContactFormPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly contactsService = inject(ContactsService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotifyService);
  protected readonly tagsService = inject(TagsService);

  /** From the URL: undefined on /contacts/new, the contact id on /contacts/:id/edit */
  readonly id = input<string>();
  protected readonly isEdit = computed(() => !!this.id());

  protected readonly phoneLabels = PHONE_LABELS;
  protected readonly emailLabels = EMAIL_LABELS;
  protected readonly addressLabels = ADDRESS_LABELS;

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly errorList = signal<string[]>([]);

  protected readonly form = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', Validators.maxLength(100)],
    company: ['', Validators.maxLength(100)],
    jobTitle: ['', Validators.maxLength(100)],
    birthday: [''],
    notes: ['', Validators.maxLength(2000)],
    isFavorite: [false],
    tags: this.fb.control<string[]>([]),
    phones: this.fb.array([phoneGroup(this.fb)]),
    emails: this.fb.array([emailGroup(this.fb)]),
    addresses: this.fb.array<ReturnType<typeof addressGroup>>([]),
  });

  constructor() {
    this.tagsService.refresh();
    effect(() => {
      const id = this.id();
      if (id) this.loadContact(id);
    });
  }

  private loadContact(id: string): void {
    this.loading.set(true);
    this.contactsService.get(id).subscribe({
      next: (contact) => {
        this.fillForm(contact);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Could not load this contact'));
        this.loading.set(false);
      },
    });
  }

  /** Put an existing contact's values into the form (edit mode). */
  private fillForm(c: Contact): void {
    this.form.patchValue({
      firstName: c.firstName,
      lastName: c.lastName,
      company: c.company,
      jobTitle: c.jobTitle,
      birthday: c.birthday ? c.birthday.slice(0, 10) : '',
      notes: c.notes,
      isFavorite: c.isFavorite,
      tags: c.tags,
    });
    this.replaceList(
      this.form.controls.phones,
      c.phones.map((p) => phoneGroup(this.fb, p)),
    );
    this.replaceList(
      this.form.controls.emails,
      c.emails.map((e) => emailGroup(this.fb, e)),
    );
    this.replaceList(
      this.form.controls.addresses,
      c.addresses.map((a) => addressGroup(this.fb, a)),
    );
  }

  private replaceList<T extends FormArray>(array: T, groups: T['controls']): void {
    array.clear();
    for (const g of groups) array.push(g);
  }

  // ---------- add / remove / primary for the lists ----------

  protected add(list: ListName): void {
    if (list === 'phones') this.form.controls.phones.push(phoneGroup(this.fb));
    if (list === 'emails') this.form.controls.emails.push(emailGroup(this.fb));
    if (list === 'addresses') this.form.controls.addresses.push(addressGroup(this.fb));
  }

  protected remove(list: ListName, index: number): void {
    this.form.controls[list].removeAt(index);
  }

  protected makePrimary(list: ListName, index: number): void {
    const array = this.form.controls[list] as FormArray;
    array.controls.forEach((group, i) => group.get('isPrimary')?.setValue(i === index));
    this.form.markAsDirty();
  }

  // ---------- save ----------

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Please fix the highlighted fields.');
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.errorList.set([]);

    const value = this.form.getRawValue();
    const input: ContactInput = {
      ...value,
      birthday: value.birthday || null,
      // Skip rows the user left empty.
      phones: value.phones.filter((p) => p.number.trim()),
      emails: value.emails.filter((e) => e.email.trim()),
      addresses: value.addresses.filter((a) =>
        [a.line1, a.line2, a.city, a.state, a.postalCode, a.country].some((v) => v.trim()),
      ),
    };

    const id = this.id();
    const request = id
      ? this.contactsService.update(id, input)
      : this.contactsService.create(input);

    request.subscribe({
      next: (contact) => {
        this.notify.success(id ? 'Contact updated' : 'Contact created');
        this.router.navigate(['/contacts', contact.id]);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Could not save the contact'));
        this.errorList.set(errorDetails(err));
        this.saving.set(false);
      },
    });
  }
}
