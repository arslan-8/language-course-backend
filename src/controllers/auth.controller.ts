import { Request, Response } from 'express';
import { login, seedAdmin } from '../services/auth.service';

export async function postLogin(req: Request, res: Response) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  const result = await login(email, password);
  res.json(result);
}

export async function postSeedAdmin(req: Request, res: Response) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  const user = await seedAdmin(email, password);
  res.json(user);
}