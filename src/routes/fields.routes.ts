import { Router } from 'express';
import { getPublicFields } from '../controllers/fields.controller';
import { asyncHandler } from '../utils/asyncHandler';

const r = Router();
r.get('/', asyncHandler(getPublicFields));
export default r;