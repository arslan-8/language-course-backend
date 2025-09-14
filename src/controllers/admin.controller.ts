import { Request, Response } from 'express';
import { approveOption, deleteOption, listAllPending } from '../services/options.service';
import { deleteField, listFields, upsertField } from '../services/fields.service';
import { formFieldSchema } from '../schemas/field.schema';

export async function getAdminFields(_req: Request, res: Response) {
  const fields = await listFields();
  res.json(fields);
}

export async function postAdminField(req: Request, res: Response) {
  const parse = formFieldSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: 'Validation error', details: parse.error.flatten() });
  const saved = await upsertField(parse.data as any);
  res.json(saved);
}

export async function deleteAdminField(req: Request, res: Response) {
  try {
    const key = String(req.params.key);
    const deleted = await deleteField(key);
    res.json(deleted);
  } catch (e: any) {
    res.status(e.status || 500).json({ error: e.message });
  }
}

export async function getPendingOptions(_req: Request, res: Response) {
  const pending = await listAllPending();
  res.json(pending);
}

export async function postApproveOption(req: Request, res: Response) {
  const id = Number(req.params.id);
  const updated = await approveOption(id);
  res.json(updated);
}

export async function deleteAdminOption(req: Request, res: Response) {
  const id = Number(req.params.id);
  const deleted = await deleteOption(id);
  res.json(deleted);
}