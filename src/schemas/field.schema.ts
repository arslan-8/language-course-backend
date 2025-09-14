import { z } from 'zod';

export const formFieldSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(['text','date','tel','checkbox','select']),
  required: z.boolean(),
  order: z.number().int(),
  optionGroup: z.string().optional(),
  active: z.boolean().optional(),
});