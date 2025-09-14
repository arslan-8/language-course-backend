import { prisma } from '../db/prisma';

export async function listActiveOptions(group: string) {
  return prisma.optionItem.findMany({
    where: { group, active: true },
    orderBy: { value: 'asc' },
  });
}

export async function proposeOption(group: string, value: string) {
  const existing = await prisma.optionItem.findUnique({
    where: { group_value: { group, value } as any },
  });
  if (existing) {
    // idempotent: return existing
    return existing;
  }
  return prisma.optionItem.create({
    data: { group, value, active: false, pending: true },
  });
}

export async function listAllPending() {
  return prisma.optionItem.findMany({ where: { pending: true }, orderBy: [{ group: 'asc' }, { value: 'asc' }] });
}

export async function approveOption(id: number) {
  const updated = await prisma.optionItem.update({
    where: { id },
    data: { pending: false, active: true },
  });
  // If it's a Land, also ensure exists in Country table
  if (updated.group === 'Land') {
    await prisma.country.upsert({
      where: { name: updated.value },
      update: {},
      create: { name: updated.value },
    });
  }
  // If it's a Kurs or VorherigerKurs, ensure Course exists
  if (updated.group === 'Kurs' || updated.group === 'VorherigerKurs') {
    await prisma.course.upsert({
      where: { name: updated.value },
      update: {},
      create: { name: updated.value },
    });
  }
  return updated;
}

export async function deleteOption(id: number) {
  return prisma.optionItem.delete({ where: { id } });
}