import { z } from 'zod';

export const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD required');

export const studentUpsertSchema = z.object({
  Nachname: z.string().min(1),
  Vorname: z.string().min(1),
  Geburtsdatum: dateStr,
  Adresse: z.string().optional(),
  Telefon: z.string().optional(),
  WhatsApp: z.string().optional(),
  Etikett: z.string().optional(),
  Kontakt: z.string().optional(),
  FotoFehlt: z.boolean().optional(),
  ErlaubnisDatum: dateStr.optional(),
  Bilderlaubnis: z.boolean().optional(),
  DatenschutzErlaubnis: z.boolean().optional(),
  Land: z.string().optional(), // by name from OptionItem/ Country
  Kurs: z.array(z.string()).optional(), // names
  VorherigerKurs: z.array(z.string()).optional(), // names
  firstTime: z.boolean().optional(), // for StudentCourse
});