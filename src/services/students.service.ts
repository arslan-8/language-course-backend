// src/services/students.service.ts
import { prisma } from '../db/prisma';
import { parseISO } from 'date-fns';

function ymdToDate(s: string) {
  // Safe parse "YYYY-MM-DD" to Date
  return parseISO(s);
}

export async function findStudent(
  Nachname: string,
  Vorname: string,
  Geburtsdatum: string
) {
  const dob = ymdToDate(Geburtsdatum);
  const s = await prisma.student.findUnique({
    where: {
      Nachname_Vorname_Geburtsdatum: {
        Nachname,
        Vorname,
        Geburtsdatum: dob,
      } as any,
    },
    include: {
      land: true,
      courses: { include: { course: true } },
    },
  });
  if (!s) return null;
  return s;
}

export async function listStudents(skip = 0, take = 20) {
  return prisma.student.findMany({
    skip,
    take,
    orderBy: { id: 'desc' },
    include: {
      land: true,
      courses: { include: { course: true } },
    },
  });
}

export async function getStudent(id: number) {
  return prisma.student.findUnique({
    where: { id },
    include: {
      land: true,
      courses: { include: { course: true } },
    },
  });
}

/**
 * Public upsert that ONLY accepts the composite identity fields:
 *   - Nachname
 *   - Vorname
 *   - Geburtsdatum (YYYY-MM-DD)
 *
 * Behavior:
 * - If a record with the composite key already exists → throw 409 DUPLICATE_STUDENT (no mutation).
 * - If it does not exist → create a minimal record with ONLY the three core fields.
 * - No other fields (Adresse, Telefon, Land, Kurse, Consents, etc.) are created/updated here.
 *   Those are expected to be added/updated by an Admin workflow.
 */
export async function upsertStudent(payload: any) {
  const Nachname: string = payload.Nachname;
  const Vorname: string = payload.Vorname;
  const GeburtsdatumStr: string = payload.Geburtsdatum;

  // Validate presence minimally here; detailed validation is handled by Zod in controller.
  if (!Nachname || !Vorname || !GeburtsdatumStr) {
    const err: any = new Error('Nachname, Vorname und Geburtsdatum sind erforderlich.');
    err.status = 400;
    throw err;
  }

  const dob = ymdToDate(GeburtsdatumStr);

  // Check duplicate by composite unique
  const existing = await prisma.student.findUnique({
    where: {
      Nachname_Vorname_Geburtsdatum: {
        Nachname,
        Vorname,
        Geburtsdatum: dob,
      } as any,
    },
    select: { id: true },
  });

  if (existing) {
    const err: any = new Error('Duplicate student – existing record cannot be added again.');
    err.status = 409;
    err.details = { code: 'DUPLICATE_STUDENT', studentId: existing.id };
    throw err;
  }

  // Create ONLY the core identity fields; everything else is left for Admin to add/update.
  const created = await prisma.student.create({
    data: {
      Nachname,
      Vorname,
      Geburtsdatum: dob,
    },
    include: {
      land: true,
      courses: { include: { course: true } },
    },
  });

  return created;
}

export async function deleteStudent(id: number) {
  return prisma.student.delete({ where: { id } });
}