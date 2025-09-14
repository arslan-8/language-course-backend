import { prisma } from '../db/prisma';

const CORE_KEYS = new Set(['Nachname','Vorname','Geburtsdatum']);

export async function listFields() {
  return prisma.formField.findMany({ orderBy: { order: 'asc' } });
}

export async function upsertField(input: {
  key: string; label: string; type: string; required: boolean; order: number; optionGroup?: string; active?: boolean
}) {
  if (CORE_KEYS.has(input.key)) {
    // core fields forced to required and active
    input.required = true;
    input.active = true;
  }
  return prisma.formField.upsert({
    where: { key: input.key },
    update: { ...input },
    create: { ...input },
  });
}

export async function deleteField(key: string) {
  if (CORE_KEYS.has(key)) {
    throw Object.assign(new Error('Cannot delete core field'), { status: 400 });
  }
  return prisma.formField.delete({ where: { key } });
}