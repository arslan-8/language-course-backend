import { Request, Response } from 'express';
import { listActiveOptions, proposeOption } from '../services/options.service';
import { optionProposeSchema } from '../schemas/option.schema';

export async function getOptions(req: Request, res: Response) {
  const group = String(req.params.group);
  const items = await listActiveOptions(group);
  res.json(items);
}

export async function postProposeOption(req: Request, res: Response) {
  const group = String(req.params.group);
  const parse = optionProposeSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: 'Validation error', details: parse.error.flatten() });
  const created = await proposeOption(group, parse.data.value);
  res.json(created);
}