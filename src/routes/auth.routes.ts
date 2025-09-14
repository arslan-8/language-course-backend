import { Router } from 'express';
import { postLogin, postSeedAdmin } from '../controllers/auth.controller';
import { asyncHandler } from '../utils/asyncHandler';

const r = Router();
r.post('/login', asyncHandler(postLogin));
r.post('/seed-admin', asyncHandler(postSeedAdmin));

export default r;