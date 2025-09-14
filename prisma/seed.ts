// prisma/seed.ts
import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

// Countries (German names)
import isoCountries from 'i18n-iso-countries';
// @ts-ignore
import deLocale from 'i18n-iso-countries/langs/de.json';

const prisma = new PrismaClient();

async function upsertOption(group: string, value: string) {
  const found = await prisma.optionItem.findFirst({ where: { group, value } });
  if (found) {
    await prisma.optionItem.update({
      where: { id: found.id },
      data: { active: true, pending: false },
    });
  } else {
    await prisma.optionItem.create({
      data: { group, value, active: true, pending: false },
    });
  }
}

async function main() {
  // --- Admin user from .env ---
  const adminEmail = process.env.ADMIN_EMAIL?.trim() || 'admin@example.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { password: passwordHash, role: 'admin' },
    create: { email: adminEmail, password: passwordHash, role: 'admin' },
  });
  console.log(`✔ Admin seeded: ${adminEmail}`);

  // --- Options: Kontakt (Dominik, Ursula) ---
  for (const v of ['Dominik', 'Ursula']) {
    await upsertOption('Kontakt', v);
  }

  // --- Options: Kurs & VorherigerKurs ---
  const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  for (const v of levels) {
    await upsertOption('Kurs', v);
    await upsertOption('VorherigerKurs', v);
  }
  console.log('✔ Kurs, VorherigerKurs, Kontakt options seeded');

  // --- Options: Land (all countries in German) ---
  try {
    isoCountries.registerLocale(deLocale);
    const namesObj = isoCountries.getNames('de') as Record<string, string>;
    const countryNames = Array.from(new Set(Object.values(namesObj))).sort((a, b) =>
      a.localeCompare(b, 'de')
    );
    for (const v of countryNames) await upsertOption('Land', v);
    console.log(`✔ Land options seeded (${countryNames.length})`);
  } catch (e) {
    console.warn('⚠ Konnte Länderliste nicht laden. Bitte "i18n-iso-countries" installieren.');
  }

  // --- Form fields in the requested order ---
  // NOTE: Keys map to DB columns; Labels are the visible German names.
  // Required stays as previously: core 3 + Land, Kurs, ErlaubnisDatum, Bilderlaubnis, DatenschutzErlaubnis
  type FF = {
    key: string;
    label: string;
    type: 'text' | 'date' | 'tel' | 'checkbox' | 'select';
    required?: boolean;
    order: number;
    optionGroup?: string | null;
    active?: boolean;
  };

  const fields: FF[] = [
    { key: 'Nachname',            label: 'Nachname',             type: 'text',     required: true,  order: 1 },
    { key: 'Vorname',             label: 'Vorname',              type: 'text',     required: true,  order: 2 },
    { key: 'Geburtsdatum',        label: 'Geburtsdatum',         type: 'date',     required: true,  order: 3 },

    { key: 'Kontakt',             label: 'Kontakt',              type: 'select',   required: false, order: 4,  optionGroup: 'Kontakt' },
    { key: 'Adresse',             label: 'Adresse',              type: 'text',     required: false, order: 5 },
    { key: 'Land',                label: 'Land',                 type: 'select',   required: true,  order: 6,  optionGroup: 'Land' },
    { key: 'Etikett',             label: 'Etikett',              type: 'text',     required: false, order: 7 },
    { key: 'Email',               label: 'E-Mail',               type: 'text',     required: false, order: 8 },
    { key: 'Telefon',             label: 'Telefon',              type: 'tel',      required: false, order: 9 },
    { key: 'WhatsApp',            label: 'WhatsApp',             type: 'tel',      required: false, order: 10 },
    { key: 'VorherigerKurs',      label: 'Vorheriger Kurs',      type: 'select',   required: false, order: 11, optionGroup: 'VorherigerKurs' },
    { key: 'Kurs',                label: 'Kurs',                 type: 'select',   required: true,  order: 12, optionGroup: 'Kurs' },
    { key: 'FotoFehlt',           label: 'Foto fehlt',           type: 'checkbox', required: false, order: 13 },
    { key: 'ErlaubnisDatum',      label: 'Einwilligungsdatum',   type: 'date',     required: true,  order: 14 },
    { key: 'Bilderlaubnis',       label: 'Bilderlaubnis',        type: 'checkbox', required: true,  order: 15 },
    { key: 'DatenschutzErlaubnis',label: 'Datenschutzerlaubnis', type: 'checkbox', required: true,  order: 16 },
  ];

  for (const f of fields) {
    await prisma.formField.upsert({
      where: { key: f.key },
      update: {
        label: f.label,
        type: f.type as any,
        required: Boolean(f.required),
        order: f.order,
        optionGroup: f.type === 'select' ? (f.optionGroup ?? f.key) : null,
        active: f.active ?? true,
      },
      create: {
        key: f.key,
        label: f.label,
        type: f.type as any,
        required: Boolean(f.required),
        order: f.order,
        optionGroup: f.type === 'select' ? (f.optionGroup ?? f.key) : null,
        active: f.active ?? true,
      },
    });
  }

  // Ensure core are required & active
  for (const key of ['Nachname', 'Vorname', 'Geburtsdatum']) {
    await prisma.formField.update({ where: { key }, data: { required: true, active: true } });
  }

  console.log('✔ Form fields seeded/updated (custom order)');
}

main()
  .then(async () => {
    console.log('✅ Seed complete');
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Seed failed:', e);
    await prisma.$disconnect();
    process.exit(1);
  });