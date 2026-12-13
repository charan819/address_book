// URL → middleware → controller, for /api/v1/tags/...

import { Router } from 'express';
import * as tags from '../controllers/tagController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { idParams, tagBody, tagPatchBody } from '../validation/schemas.js';

export const tagRoutes = Router();

tagRoutes.use(requireAuth);

tagRoutes.get('/', tags.list);
tagRoutes.post('/', validate({ body: tagBody }), tags.create);
tagRoutes.patch('/:id', validate({ params: idParams, body: tagPatchBody }), tags.update);
tagRoutes.delete('/:id', validate({ params: idParams }), tags.destroy);
