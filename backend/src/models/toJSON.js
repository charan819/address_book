// Shared "how to turn a database document into JSON" rules for all models:
// - expose `id` (a string) instead of Mongo's `_id`
// - hide internal fields (`__v`, `owner`) and anything listed in `hidden` (e.g. passwordHash)

export function toJSONOptions(hidden = []) {
  return {
    virtuals: true,
    versionKey: false,
    transform(_doc, ret) {
      delete ret._id;
      delete ret.owner;
      for (const field of hidden) delete ret[field];
      return ret;
    },
  };
}
