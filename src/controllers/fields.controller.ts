import { Request, Response } from 'express';
import { listFields } from '../services/fields.service';

export async function getPublicFields(_req: Request, res: Response) {
  const fields = await listFields();
  res.json(fields);
}