import { Request, Response } from 'express';
import { studentUpsertSchema } from '../schemas/student.schema';
import { deleteStudent, findStudent, getStudent, listStudents, upsertStudent } from '../services/students.service';

export async function getStudents(req: Request, res: Response) {
  const skip = Number(req.query.skip || 0);
  const take = Math.min(Number(req.query.take || 20), 100);
  const data = await listStudents(skip, take);
  res.json(data);
}

export async function getStudentById(req: Request, res: Response) {
  const id = Number(req.params.id);
  const s = await getStudent(id);
  if (!s) return res.status(404).json({ error: 'Not found' });
  res.json(s);
}

export async function findStudentByKey(req: Request, res: Response) {
  const { Nachname, Vorname, Geburtsdatum } = req.query as any;
  if (!Nachname || !Vorname || !Geburtsdatum) {
    return res.status(400).json({ error: 'Nachname, Vorname, Geburtsdatum required' });
  }
  const s = await findStudent(String(Nachname), String(Vorname), String(Geburtsdatum));
  if (!s) return res.json({ exists: false });
  const missing: string[] = [];
  if (!s.ErlaubnisDatum) missing.push('ErlaubnisDatum');
  if (!s.Bilderlaubnis) missing.push('Bilderlaubnis');
  if (!s.DatenschutzErlaubnis) missing.push('Datenschutzerlaubnis');
  res.json({ exists: true, consentComplete: missing.length === 0, missing, studentId: s.id });
}

export async function upsertStudentController(req: Request, res: Response) {
  const parse = studentUpsertSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ error: 'Validation error', details: parse.error.flatten() });
  }
  const result = await upsertStudent(parse.data);
  res.json(result);
}

export async function deleteStudentController(req: Request, res: Response) {
  const id = Number(req.params.id);
  await deleteStudent(id);
  res.json({ ok: true });
}