import { Router } from 'express';
import { requireAdmin } from '../middleware/auth';
import {
  deleteAdminField, deleteAdminOption,
  getAdminFields, getPendingOptions,
  postAdminField, postApproveOption
} from '../controllers/admin.controller';
import { asyncHandler } from '../utils/asyncHandler';

const r = Router();
r.use(requireAdmin);

r.get('/fields', asyncHandler(getAdminFields));
r.post('/fields', asyncHandler(postAdminField));
r.delete('/fields/:key', asyncHandler(deleteAdminField));

r.get('/options/pending/all', asyncHandler(getPendingOptions));
r.post('/options/approve/:id', asyncHandler(postApproveOption));
r.delete('/options/:id', asyncHandler(deleteAdminOption));

export default r;