// URL → middleware → controller, for /api/v1/contacts/...

import { Router } from 'express';
import * as contacts from '../controllers/contactController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import {
  idParams,
  contactBody,
  contactPatchBody,
  contactListQuery,
  birthdaysQuery,
} from '../validation/schemas.js';

export const contactRoutes = Router();

// Every contact route requires a logged-in user.
contactRoutes.use(requireAuth);

contactRoutes.get('/', validate({ query: contactListQuery }), contacts.list);
contactRoutes.post('/', validate({ body: contactBody }), contacts.create);

// Must come before '/:id', otherwise "birthdays" would be treated as an id.
contactRoutes.get('/birthdays/upcoming', validate({ query: birthdaysQuery }), contacts.birthdays);

contactRoutes.get('/:id', validate({ params: idParams }), contacts.get);
contactRoutes.patch(
  '/:id',
  validate({ params: idParams, body: contactPatchBody }),
  contacts.update,
);
contactRoutes.delete('/:id', validate({ params: idParams }), contacts.trash);
contactRoutes.post('/:id/restore', validate({ params: idParams }), contacts.restore);
contactRoutes.delete('/:id/permanent', validate({ params: idParams }), contacts.destroy);
