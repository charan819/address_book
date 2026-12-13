// Rules for every piece of data that comes INTO the API, written with Zod.
// "Never trust user input": anything that doesn't match these rules is rejected
// with a 400 error before it gets anywhere near the database.

import { z } from 'zod';
import { PHONE_LABELS, EMAIL_LABELS, ADDRESS_LABELS } from '../models/Contact.js';

// ---------- building blocks ----------

export const objectId = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id');
export const idParams = z.object({ id: objectId });

const email = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .pipe(z.email('Invalid email address'));
const optionalText = (max) => z.string().trim().max(max);

// ---------- auth ----------

export const registerBody = z.object({
  name: z.string({ error: 'Name is required' }).trim().min(1, 'Name is required').max(100),
  email,
  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
});

export const loginBody = z.object({
  email,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});

export const updateMeBody = z.object({
  name: z.string({ error: 'Name is required' }).trim().min(1, 'Name is required').max(100),
});

export const changePasswordBody = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

// ---------- contacts ----------

const phone = z.object({
  label: z.enum(PHONE_LABELS).optional(),
  number: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s\-().]{3,25}$/, 'Phone number may contain digits, spaces, + - ( ) only'),
  isPrimary: z.boolean().optional(),
});

const contactEmail = z.object({
  label: z.enum(EMAIL_LABELS).optional(),
  email,
  isPrimary: z.boolean().optional(),
});

const address = z.object({
  label: z.enum(ADDRESS_LABELS).optional(),
  line1: optionalText(200).optional(),
  line2: optionalText(200).optional(),
  city: optionalText(100).optional(),
  state: optionalText(100).optional(),
  postalCode: optionalText(20).optional(),
  country: optionalText(100).optional(),
  isPrimary: z.boolean().optional(),
});

// Birthday comes in as "YYYY-MM-DD" (or null to clear it) and is stored as a Date.
const birthday = z
  .union([z.iso.date('Birthday must be a date (YYYY-MM-DD)'), z.null()])
  .transform((value) => (value ? new Date(`${value}T00:00:00.000Z`) : null));

// Note: no .default() values here on purpose. For PATCH we use .partial(), and only the
// fields actually sent should change. Defaults for new contacts live in the Mongoose model.
export const contactBody = z.object({
  firstName: z
    .string({ error: 'First name is required' })
    .trim()
    .min(1, 'First name is required')
    .max(100),
  lastName: optionalText(100).optional(),
  company: optionalText(100).optional(),
  jobTitle: optionalText(100).optional(),
  birthday: birthday.optional(),
  notes: z.string().max(2000).optional(),
  phones: z.array(phone).max(10).optional(),
  emails: z.array(contactEmail).max(10).optional(),
  addresses: z.array(address).max(5).optional(),
  tags: z.array(objectId).max(20).optional(),
  isFavorite: z.boolean().optional(),
});

export const contactPatchBody = contactBody.partial();

const booleanString = z.enum(['true', 'false']).transform((v) => v === 'true');

export const SORT_OPTIONS = ['name', '-name', 'createdAt', '-createdAt', 'updatedAt', '-updatedAt'];

export const contactListQuery = z.object({
  search: z.string().trim().max(100).optional(),
  tag: objectId.optional(),
  favorite: booleanString.optional(),
  trash: booleanString.optional(),
  sort: z.enum(SORT_OPTIONS).default('name'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const birthdaysQuery = z.object({
  days: z.coerce.number().int().min(1).max(366).default(30),
});

// ---------- tags ----------

const color = z.string().regex(/^#[0-9a-f]{6}$/i, 'Color must look like #1a2b3c');

export const tagBody = z.object({
  name: z.string().trim().min(1, 'Tag name is required').max(30),
  color: color.optional(),
});

export const tagPatchBody = tagBody.partial();
