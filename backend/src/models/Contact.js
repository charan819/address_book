// A contact in a user's address book.
//
// Phones, emails and addresses are stored *inside* the contact document as arrays
// ("embedded documents"). They always belong to exactly one contact and are always
// read together with it, which is the classic case where MongoDB embedding fits best.

import mongoose from 'mongoose';
import { toJSONOptions } from './toJSON.js';

const { Schema } = mongoose;

export const PHONE_LABELS = ['mobile', 'home', 'work', 'other'];
export const EMAIL_LABELS = ['personal', 'work', 'other'];
export const ADDRESS_LABELS = ['home', 'work', 'other'];

const phoneSchema = new Schema(
  {
    label: { type: String, enum: PHONE_LABELS, default: 'mobile' },
    number: { type: String, required: true, trim: true }, // text, so "+91" and leading zeros survive
    isPrimary: { type: Boolean, default: false },
  },
  { _id: false },
);

const emailSchema = new Schema(
  {
    label: { type: String, enum: EMAIL_LABELS, default: 'personal' },
    email: { type: String, required: true, trim: true, lowercase: true },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: false },
);

const addressSchema = new Schema(
  {
    label: { type: String, enum: ADDRESS_LABELS, default: 'home' },
    line1: { type: String, trim: true, default: '' },
    line2: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    postalCode: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: '' },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: false },
);

const contactSchema = new Schema(
  {
    // Who this contact belongs to. EVERY query filters on this field.
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },

    firstName: { type: String, required: true, trim: true, maxlength: 100 },
    lastName: { type: String, trim: true, default: '', maxlength: 100 },
    company: { type: String, trim: true, default: '', maxlength: 100 },
    jobTitle: { type: String, trim: true, default: '', maxlength: 100 },
    birthday: { type: Date, default: null },
    notes: { type: String, default: '', maxlength: 2000 },

    phones: { type: [phoneSchema], default: [] },
    emails: { type: [emailSchema], default: [] },
    addresses: { type: [addressSchema], default: [] },

    tags: [{ type: Schema.Types.ObjectId, ref: 'Tag' }],
    isFavorite: { type: Boolean, default: false },

    // null = active. A date = in the trash since then (so "delete" can be undone).
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true, toJSON: toJSONOptions() },
);

// Makes the common query "my active contacts, sorted by name" fast.
contactSchema.index({ owner: 1, deletedAt: 1, firstName: 1, lastName: 1 });

export const Contact = mongoose.model('Contact', contactSchema);
