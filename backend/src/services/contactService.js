// All contact logic. Every single function takes `ownerId` and puts it in the
// database filter, so a user can only ever read or change their OWN contacts.
// If someone asks for another user's contact, the query simply finds nothing → 404.
// (The old app let anyone read/update/delete any address if they knew its id.)

import { Contact } from '../models/Contact.js';
import { Tag } from '../models/Tag.js';
import { AppError, notFound } from '../utils/AppError.js';

const SORTS = {
  name: { firstName: 1, lastName: 1 },
  '-name': { firstName: -1, lastName: -1 },
  createdAt: { createdAt: 1 },
  '-createdAt': { createdAt: -1 },
  updatedAt: { updatedAt: 1 },
  '-updatedAt': { updatedAt: -1 },
};

// Case-insensitive sorting ("adam" next to "Adam", not after "Zoe").
const COLLATION = { locale: 'en', strength: 2 };

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SEARCH_FIELDS = [
  'firstName',
  'lastName',
  'company',
  'jobTitle',
  'emails.email',
  'phones.number',
];

export async function listContacts(
  ownerId,
  { search, tag, favorite, trash, sort, page, pageSize },
) {
  const filter = { owner: ownerId, deletedAt: trash ? { $ne: null } : null };
  if (favorite !== undefined) filter.isFavorite = favorite;
  if (tag) filter.tags = tag;

  if (search) {
    // Every word must match at least one field: "john acme" finds John who works at Acme.
    filter.$and = search
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => {
        const regex = new RegExp(escapeRegex(word), 'i');
        return { $or: SEARCH_FIELDS.map((field) => ({ [field]: regex })) };
      });
  }

  const [items, total] = await Promise.all([
    Contact.find(filter)
      .collation(COLLATION)
      .sort(SORTS[sort])
      .skip((page - 1) * pageSize)
      .limit(pageSize),
    Contact.countDocuments(filter),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getContact(ownerId, id) {
  const contact = await Contact.findOne({ _id: id, owner: ownerId });
  if (!contact) throw notFound('Contact');
  return contact;
}

export async function createContact(ownerId, data) {
  await assertTagsBelongToOwner(ownerId, data.tags);
  return Contact.create({ ...normalizePrimary(data), owner: ownerId });
}

export async function updateContact(ownerId, id, changes) {
  await assertTagsBelongToOwner(ownerId, changes.tags);
  const contact = await Contact.findOneAndUpdate(
    { _id: id, owner: ownerId, deletedAt: null },
    { $set: normalizePrimary(changes) },
    { returnDocument: 'after', runValidators: true },
  );
  if (!contact) throw notFound('Contact');
  return contact;
}

/** "Delete" = move to trash. It can be restored until it's permanently deleted. */
export async function trashContact(ownerId, id) {
  const contact = await Contact.findOneAndUpdate(
    { _id: id, owner: ownerId, deletedAt: null },
    { $set: { deletedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!contact) throw notFound('Contact');
  return contact;
}

export async function restoreContact(ownerId, id) {
  const contact = await Contact.findOneAndUpdate(
    { _id: id, owner: ownerId, deletedAt: { $ne: null } },
    { $set: { deletedAt: null } },
    { returnDocument: 'after' },
  );
  if (!contact) throw notFound('Contact in trash');
  return contact;
}

/** Permanent delete, only allowed for contacts already in the trash. */
export async function deleteContactForever(ownerId, id) {
  const result = await Contact.deleteOne({
    _id: id,
    owner: ownerId,
    deletedAt: { $ne: null },
  });
  if (result.deletedCount === 0) throw notFound('Contact in trash');
}

/** Contacts whose birthday falls within the next `days` days, soonest first. */
export async function upcomingBirthdays(ownerId, days, today = new Date()) {
  const contacts = await Contact.find({
    owner: ownerId,
    deletedAt: null,
    birthday: { $ne: null },
  });
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const DAY = 24 * 60 * 60 * 1000;

  return contacts
    .map((contact) => {
      const b = contact.birthday;
      let year = today.getUTCFullYear();
      let next = Date.UTC(year, b.getUTCMonth(), b.getUTCDate());
      if (next < start) next = Date.UTC(++year, b.getUTCMonth(), b.getUTCDate());
      return {
        contact,
        date: new Date(next).toISOString().slice(0, 10),
        daysUntil: Math.round((next - start) / DAY),
        turning: year - b.getUTCFullYear(),
      };
    })
    .filter((entry) => entry.daysUntil <= days)
    .sort((a, b) => a.daysUntil - b.daysUntil);
}

// ---------- helpers ----------

/** A user may only attach their own tags to a contact. */
async function assertTagsBelongToOwner(ownerId, tagIds) {
  if (!tagIds || tagIds.length === 0) return;
  const unique = [...new Set(tagIds)];
  const count = await Tag.countDocuments({
    _id: { $in: unique },
    owner: ownerId,
  });
  if (count !== unique.length) {
    throw new AppError(400, 'INVALID_TAGS', 'One or more tags do not exist');
  }
}

/** Make sure each list (phones/emails/addresses) has exactly one primary entry. */
function normalizePrimary(data) {
  const result = { ...data };
  for (const key of ['phones', 'emails', 'addresses']) {
    const list = result[key];
    if (!Array.isArray(list) || list.length === 0) continue;
    let primaryIndex = list.findIndex((item) => item.isPrimary);
    if (primaryIndex === -1) primaryIndex = 0;
    result[key] = list.map((item, i) => ({
      ...item,
      isPrimary: i === primaryIndex,
    }));
  }
  if (result.tags) result.tags = [...new Set(result.tags)];
  return result;
}
