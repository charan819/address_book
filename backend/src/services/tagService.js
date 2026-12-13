// Tag logic. Like contacts, every query is filtered by the owner.

import mongoose from 'mongoose';
import { Tag } from '../models/Tag.js';
import { Contact } from '../models/Contact.js';
import { AppError, notFound } from '../utils/AppError.js';

/** All of the user's tags, each with how many active contacts use it. */
export async function listTags(ownerId) {
  const [tags, counts] = await Promise.all([
    Tag.find({ owner: ownerId }).collation({ locale: 'en', strength: 2 }).sort({ name: 1 }),
    Contact.aggregate([
      {
        $match: {
          owner: new mongoose.Types.ObjectId(ownerId),
          deletedAt: null,
        },
      },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
    ]),
  ]);
  const countById = new Map(counts.map((c) => [String(c._id), c.count]));
  return tags.map((tag) => ({
    ...tag.toJSON(),
    contactCount: countById.get(tag.id) ?? 0,
  }));
}

export async function createTag(ownerId, data) {
  await assertNameFree(ownerId, data.name);
  return Tag.create({ ...data, owner: ownerId });
}

export async function updateTag(ownerId, id, changes) {
  if (changes.name) await assertNameFree(ownerId, changes.name, id);
  const tag = await Tag.findOneAndUpdate(
    { _id: id, owner: ownerId },
    { $set: changes },
    { returnDocument: 'after', runValidators: true },
  );
  if (!tag) throw notFound('Tag');
  return tag;
}

/** Deleting a tag also removes it from every contact that had it. */
export async function deleteTag(ownerId, id) {
  const tag = await Tag.findOneAndDelete({ _id: id, owner: ownerId });
  if (!tag) throw notFound('Tag');
  await Contact.updateMany({ owner: ownerId, tags: tag._id }, { $pull: { tags: tag._id } });
}

async function assertNameFree(ownerId, name, exceptId) {
  const existing = await Tag.findOne({ owner: ownerId, name })
    .collation({ locale: 'en', strength: 2 }) // "work" and "Work" count as the same
    .select('_id');
  if (existing && existing.id !== exceptId) {
    throw new AppError(409, 'DUPLICATE', `A tag named "${name}" already exists`);
  }
}
