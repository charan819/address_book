// TypeScript "shapes" for the data the API sends and receives.
// They match the backend's Mongoose models (backend/src/models).

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

/** What /auth/login, /auth/register and /auth/refresh return. */
export interface Session {
  user: User;
  accessToken: string;
}

export const PHONE_LABELS = ['mobile', 'home', 'work', 'other'] as const;
export const EMAIL_LABELS = ['personal', 'work', 'other'] as const;
export const ADDRESS_LABELS = ['home', 'work', 'other'] as const;

export type PhoneLabel = (typeof PHONE_LABELS)[number];
export type EmailLabel = (typeof EMAIL_LABELS)[number];
export type AddressLabel = (typeof ADDRESS_LABELS)[number];

export interface Phone {
  label: PhoneLabel;
  number: string;
  isPrimary: boolean;
}

export interface ContactEmail {
  label: EmailLabel;
  email: string;
  isPrimary: boolean;
}

export interface Address {
  label: AddressLabel;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isPrimary: boolean;
}

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  company: string;
  jobTitle: string;
  /** ISO date-time string (midnight UTC) or null */
  birthday: string | null;
  notes: string;
  phones: Phone[];
  emails: ContactEmail[];
  addresses: Address[];
  /** tag ids */
  tags: string[];
  isFavorite: boolean;
  /** null = active, a date = in the trash */
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** What we send when creating/updating a contact. Birthday is "YYYY-MM-DD" or null. */
export interface ContactInput {
  firstName: string;
  lastName: string;
  company: string;
  jobTitle: string;
  birthday: string | null;
  notes: string;
  phones: Phone[];
  emails: ContactEmail[];
  addresses: Address[];
  tags: string[];
  isFavorite: boolean;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  contactCount?: number;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type SortOption = 'name' | '-name' | 'createdAt' | '-createdAt' | 'updatedAt' | '-updatedAt';

export interface ContactQuery {
  search?: string;
  tag?: string;
  favorite?: boolean;
  trash?: boolean;
  sort?: SortOption;
  page?: number;
  pageSize?: number;
}

export interface UpcomingBirthday {
  contact: Contact;
  date: string;
  daysUntil: number;
  turning: number;
}
