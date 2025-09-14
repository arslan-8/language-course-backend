import { Router } from 'express';
import {
  deleteStudentController,
  findStudentByKey,
  getStudentById,
  getStudents,
  upsertStudentController
} from '../controllers/students.controller';
import { requireAdmin } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const r = Router();

r.get('/', asyncHandler(getStudents));
r.get('/find', asyncHandler(findStudentByKey));
r.get('/:id', asyncHandler(getStudentById));
r.post('/', asyncHandler(upsertStudentController));
r.delete('/:id', requireAdmin, asyncHandler(deleteStudentController));

export default r;