import * as tagService from '../services/tagService.js';

export async function list(req, res) {
  res.json(await tagService.listTags(req.userId));
}

export async function create(req, res) {
  res.status(201).json(await tagService.createTag(req.userId, req.valid.body));
}

export async function update(req, res) {
  res.json(await tagService.updateTag(req.userId, req.valid.params.id, req.valid.body));
}

export async function destroy(req, res) {
  await tagService.deleteTag(req.userId, req.valid.params.id);
  res.status(204).end();
}
