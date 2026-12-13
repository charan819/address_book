import * as contactService from '../services/contactService.js';

// `req.userId` was set by the requireAuth middleware; `req.valid` by the validate middleware.

export async function list(req, res) {
  res.json(await contactService.listContacts(req.userId, req.valid.query));
}

export async function get(req, res) {
  res.json(await contactService.getContact(req.userId, req.valid.params.id));
}

export async function create(req, res) {
  res.status(201).json(await contactService.createContact(req.userId, req.valid.body));
}

export async function update(req, res) {
  res.json(await contactService.updateContact(req.userId, req.valid.params.id, req.valid.body));
}

export async function trash(req, res) {
  res.json(await contactService.trashContact(req.userId, req.valid.params.id));
}

export async function restore(req, res) {
  res.json(await contactService.restoreContact(req.userId, req.valid.params.id));
}

export async function destroy(req, res) {
  await contactService.deleteContactForever(req.userId, req.valid.params.id);
  res.status(204).end();
}

export async function birthdays(req, res) {
  res.json(await contactService.upcomingBirthdays(req.userId, req.valid.query.days));
}
