import { z } from 'zod';

export const optionProposeSchema = z.object({
  value: z.string().min(1),
});

export const approveOptionSchema = z.object({
  id: z.number().int(),
});