import { Router } from 'express';
import { getOptions, postProposeOption } from '../controllers/options.controller';
import { asyncHandler } from '../utils/asyncHandler';

const r = Router();

r.get('/:group', asyncHandler(getOptions));
r.post('/:group/propose', asyncHandler(postProposeOption));

export default r;