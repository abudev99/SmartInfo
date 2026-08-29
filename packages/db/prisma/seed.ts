import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const db = new PrismaClient();

// ─── Production Safeguard ─────────────────────────────────────────────────────
// This seed creates well-known credentials (admin123, user123) and must NEVER
// run against a production database. We abort early if DATABASE_URL does not
// look like a local/dev connection.
const dbUrl = process.env.DATABASE_URL || '';
const isLocalDb =
  dbUrl.includes('localhost') ||
  dbUrl.includes('127.0.0.1') ||
  dbUrl.includes('@db:') || // docker-compose service name
  dbUrl.includes('@postgres:'); // common compose service name

if (!isLocalDb) {
  console.error(
    '❌  SEED ABORTED: DATABASE_URL does not look like a local development database.\n' +
    '   Refusing to seed a non-local database to protect production data.\n' +
    '   URL starts with: ' + dbUrl.substring(0, 40) + '...',
  );
  process.exit(1);
}

// ─── Template Contents ────────────────────────────────────────────────────────

const yillikMoliyaviyHisobotContent = JSON.stringify({
  type: 'document',
  sizeClass: 'A4',
  palette: { primary: '#0A7FBF', secondary: '#14181D', accent: '#0E7C4A' },
  zones: [
    {
      name: 'header',
      blocks: [
        { id: 'h1', kind: 'text', x: 10, y: 10, width: 190, height: 20, content: 'Yillik Moliyaviy Hisobot 2026', fontSize: 8, colorRole: 'primary' },
        { id: 'h2', kind: 'text', x: 10, y: 32, width: 190, height: 10, content: 'Tashkilot nomi', fontSize: 4, colorRole: 'secondary' }
      ]
    },
    {
      name: 'metrics',
      blocks: [
        { id: 'm1', kind: 'metric', x: 10, y: 50, width: 40, height: 30, label: 'Daromad', value: '4.8 mlrd', colorRole: 'primary' },
        { id: 'm2', kind: 'metric', x: 55, y: 50, width: 40, height: 30, label: 'Xarajat', value: '3.2 mlrd', colorRole: 'secondary' },
        { id: 'm3', kind: 'metric', x: 100, y: 50, width: 40, height: 30, label: "O'sish", value: '+24.8%', colorRole: 'accent' },
        { id: 'm4', kind: 'metric', x: 145, y: 50, width: 45, height: 30, label: 'Loyihalar', value: '142 ta', colorRole: 'primary' }
      ]
    },
    {
      name: 'chart',
      blocks: [
        {
          id: 'c1', kind: 'chart', x: 10, y: 90, width: 90, height: 60, chartType: 'bar',
          data: [{ label: 'Q1', value: 1200 }, { label: 'Q2', value: 1400 }, { label: 'Q3', value: 1100 }, { label: 'Q4', value: 1500 }],
          colorRole: 'primary'
        }
      ]
    },
    {
      name: 'table',
      blocks: [
        {
          id: 't1', kind: 'table', x: 105, y: 90, width: 95, height: 60,
          headers: ["Ko'rsatkich", '2025', '2026', "O'zgarish"],
          rows: [
            ['Daromad', '4.1 mlrd', '4.8 mlrd', '+17%'],
            ['Xarajat', '2.9 mlrd', '3.2 mlrd', '+10%'],
            ['Foyda', '1.2 mlrd', '1.6 mlrd', '+33%']
          ],
          colorRole: 'secondary'
        }
      ]
    }
  ]
});

const strategikTaqdimotContent = JSON.stringify({
  type: 'presentation',
  sizeClass: 'SLIDE_16_9',
  palette: { primary: '#0A7FBF', secondary: '#14181D' },
  slides: [
    {
      id: 's1',
      zones: [{
        name: 'main', blocks: [
          { id: 'st1', kind: 'text', x: 20, y: 40, width: 214, height: 30, content: 'Strategik Taqdimot 2026', fontSize: 10, colorRole: 'primary' },
          { id: 'st2', kind: 'metric', x: 20, y: 80, width: 60, height: 40, label: 'Maqsad', value: '+30%', colorRole: 'secondary' }
        ]
      }]
    },
    {
      id: 's2',
      zones: [{
        name: 'main', blocks: [
          { id: 'st3', kind: 'text', x: 20, y: 20, width: 214, height: 20, content: 'Bozor Tahlili', fontSize: 8, colorRole: 'primary' },
          {
            id: 'st4', kind: 'chart', x: 20, y: 45, width: 100, height: 80, chartType: 'bar',
            data: [{ label: '2024', value: 80 }, { label: '2025', value: 95 }, { label: '2026', value: 120 }],
            colorRole: 'primary'
          }
        ]
      }]
    },
    {
      id: 's3',
      zones: [{
        name: 'main', blocks: [
          { id: 'st5', kind: 'text', x: 20, y: 20, width: 214, height: 20, content: "Moliyaviy Ko'rsatkichlar", fontSize: 8, colorRole: 'primary' },
          {
            id: 'st6', kind: 'table', x: 20, y: 45, width: 214, height: 90,
            headers: ["Ko'rsatkich", 'Reja', 'Fakt'],
            rows: [['Daromad', '100 mlrd', '112 mlrd'], ['Foyda', '20 mlrd', '24 mlrd']],
            colorRole: 'secondary'
          }
        ]
      }]
    },
    {
      id: 's4',
      zones: [{
        name: 'main', blocks: [
          { id: 'st7', kind: 'text', x: 20, y: 50, width: 214, height: 30, content: 'Xulosa va Keyingi Qadamlar', fontSize: 10, colorRole: 'primary' }
        ]
      }]
    }
  ]
});

const vazirlikHaftalikContent = JSON.stringify({
  type: 'document',
  sizeClass: 'A3',
  palette: { primary: '#0A7FBF', secondary: '#14181D', accent: '#B8730A' },
  zones: [
    {
      name: 'header',
      blocks: [
        { id: 'vh1', kind: 'text', x: 10, y: 10, width: 277, height: 20, content: 'Vazirlik Haftalik Infografika', fontSize: 10, colorRole: 'primary' }
      ]
    },
    {
      name: 'stats',
      blocks: [
        { id: 'vs1', kind: 'metric', x: 10, y: 40, width: 60, height: 40, label: "Ko'rsatkich 1", value: '1,234', colorRole: 'primary' },
        { id: 'vs2', kind: 'metric', x: 75, y: 40, width: 60, height: 40, label: "Ko'rsatkich 2", value: '567', colorRole: 'secondary' },
        { id: 'vs3', kind: 'metric', x: 140, y: 40, width: 60, height: 40, label: "Ko'rsatkich 3", value: '89%', colorRole: 'accent' }
      ]
    },
    {
      name: 'chart',
      blocks: [
        {
          id: 'vc1', kind: 'chart', x: 10, y: 90, width: 277, height: 120, chartType: 'line',
          data: [
            { label: 'Dush', value: 45 }, { label: 'Se', value: 52 },
            { label: 'Chor', value: 48 }, { label: 'Pay', value: 61 }, { label: 'Jum', value: 55 }
          ],
          colorRole: 'primary'
        }
      ]
    }
  ]
});

const bankKreditPortfeliContent = JSON.stringify({
  type: 'document',
  sizeClass: 'A4',
  palette: { primary: '#0A7FBF', secondary: '#14181D', danger: '#C0223B' },
  zones: [
    {
      name: 'header',
      blocks: [
        { id: 'bh1', kind: 'text', x: 10, y: 10, width: 190, height: 20, content: 'Bank Kredit Portfeli Tahlili', fontSize: 8, colorRole: 'primary' }
      ]
    },
    {
      name: 'table',
      blocks: [
        {
          id: 'bt1', kind: 'table', x: 10, y: 40, width: 190, height: 80,
          headers: ['Segmant', 'Hajmi (mlrd)', 'NPL %', 'Holati'],
          rows: [
            ['Korporativ', '45.2', '2.1%', 'Yaxshi'],
            ['Kichik biznes', '18.7', '4.3%', 'Normal'],
            ['Ipoteka', '32.1', '1.8%', 'Yaxshi'],
            ["Iste'mol", '12.4', '6.7%', 'Xavfli']
          ],
          colorRole: 'secondary'
        }
      ]
    },
    {
      name: 'chart',
      blocks: [
        {
          id: 'bc1', kind: 'chart', x: 10, y: 130, width: 90, height: 80, chartType: 'pie',
          data: [
            { label: 'Korporativ', value: 45 }, { label: 'Kichik', value: 19 },
            { label: 'Ipoteka', value: 32 }, { label: "Iste'mol", value: 12 }
          ],
          colorRole: 'primary'
        }
      ]
    },
    {
      name: 'footer',
      blocks: [
        { id: 'bf1', kind: 'text', x: 10, y: 220, width: 190, height: 10, content: 'Hisobot sanasi: 2026-08-12 | Manba: Bank ABS tizimi', fontSize: 3, colorRole: 'secondary' }
      ]
    }
  ]
});

// ─── Main Seed ────────────────────────────────────────────────────────────────

async function main() {
  console.log('Seeding...');

  const adminHash = await bcrypt.hash('admin123', 10);
  const userHash = await bcrypt.hash('user123', 10);

  await db.user.upsert({
    where: { id: 'usr-admin' },
    update: { passwordHash: adminHash },
    create: {
      id: 'usr-admin',
      email: 'admin@smartinfo.uz',
      passwordHash: adminHash,
      name: 'Administrator (Bosh Tahririyat)',
      organization: 'SmartInfo HQ',
      role: 'ADMIN',
      status: 'FAOL',
      createdAt: new Date('2026-01-01T00:00:00Z'),
    },
  });

  await db.user.upsert({
    where: { id: 'usr-alisher' },
    update: { passwordHash: userHash },
    create: {
      id: 'usr-alisher',
      email: 'alisher@smartinfo.uz',
      passwordHash: userHash,
      name: 'Alisher Navoiy',
      organization: 'Moliya Vazirligi / MChJ',
      role: 'USER',
      status: 'FAOL',
      createdAt: new Date('2026-02-15T10:30:00Z'),
    },
  });

  await db.user.upsert({
    where: { id: 'usr-bobur' },
    update: { passwordHash: userHash },
    create: {
      id: 'usr-bobur',
      email: 'bobur@agrobak.uz',
      passwordHash: userHash,
      name: 'Zahiriddin Bobur',
      organization: 'AgroBank ATB',
      role: 'USER',
      status: 'FAOL',
      createdAt: new Date('2026-03-01T14:20:00Z'),
    },
  });

  await db.user.upsert({
    where: { id: 'usr-nodira' },
    update: { passwordHash: userHash },
    create: {
      id: 'usr-nodira',
      email: 'nodira@edu.uz',
      passwordHash: userHash,
      name: 'Nodirabegim Begim',
      organization: "O'zbekiston Milliy Universiteti",
      role: 'USER',
      status: 'BLOKLANGAN',
      createdAt: new Date('2026-04-10T09:15:00Z'),
    },
  });

  await db.template.upsert({
    where: { slug: 'yillik-moliyaviy-hisobot' },
    update: { content: JSON.parse(yillikMoliyaviyHisobotContent) },
    create: {
      slug: "yillik-moliyaviy-hisobot",
      title: "Yillik Moliyaviy Hisobot 2026",
      titleCyrl: "Йиллик Молиявий Ҳисобот 2026",
      category: "Hisobotlar",
      categoryCyrl: "Ҳисоботлар",
      description: "Vazirlik va banklar uchun mo'ljallangan Excel sinxronizatsiyali rasmiy moliyaviy hisobot qolipi.",
      descriptionCyrl: "Вазирлик ва банклар учун мўлжалланган Excel синхронизацияли расмий молиявий ҳисобот қолипи.",
      format: "A4 • Vector SVG",
      price: 120000,
      isFree: false,
      downloadsCount: 342,
      content: JSON.parse(yillikMoliyaviyHisobotContent),
    },
  });

  await db.template.upsert({
    where: { slug: 'strategik-taqdimot-deck' },
    update: { content: JSON.parse(strategikTaqdimotContent) },
    create: {
      slug: "strategik-taqdimot-deck",
      title: "Korporativ Strategik Taqdimot",
      titleCyrl: "Корпоратив Стратегик Тақдимот",
      category: "Taqdimotlar",
      categoryCyrl: "Тақдимотлар",
      description: "8 slaydli yuqori aniqlikdagi korporativ strategiya va rivojlanish taqdimoti qolipi.",
      descriptionCyrl: "8 слайдли юқори аниқликдаги корпоратив стратегия ва ривожланиш тақдимоти қолипи.",
      format: "16:9 • 8 Slayd",
      price: 180000,
      isFree: false,
      downloadsCount: 512,
      content: JSON.parse(strategikTaqdimotContent),
    },
  });

  await db.template.upsert({
    where: { slug: 'vazirlik-haftalik-infografika' },
    update: { content: JSON.parse(vazirlikHaftalikContent) },
    create: {
      slug: "vazirlik-haftalik-infografika",
      title: "Vazirlik Haftalik Infografikasi",
      titleCyrl: "Вазирлик Ҳафталик Инфографикаси",
      category: "Posterlar",
      categoryCyrl: "Постерлар",
      description: "Katta formatli chop etishga tayyor haftalik ko'rsatkichlar infografika posteri.",
      descriptionCyrl: "Катта formatli чоп этишга тайёр ҳафталик кўрсаткичлар инфографика постери.",
      format: "A3 • CMYK Print",
      price: 0,
      isFree: true,
      downloadsCount: 1280,
      content: JSON.parse(vazirlikHaftalikContent),
    },
  });

  await db.template.upsert({
    where: { slug: 'bank-kredit-portfeli' },
    update: { content: JSON.parse(bankKreditPortfeliContent) },
    create: {
      slug: "bank-kredit-portfeli",
      title: "Bank Kredit Portfeli Tahlili",
      titleCyrl: "Банк Кредит Портфели Таҳлили",
      category: "Hisobotlar",
      categoryCyrl: "Ҳисоботлар",
      description: "Banklar va moliya muassasalari uchun avtomatik kredit diagrammalari bo'lgan hisobot.",
      descriptionCyrl: "Банклар ва молия муассасалари учун автоматик кредит диаграммалари бўлган ҳисобот.",
      format: "A4 • Excel Direct",
      price: 250000,
      isFree: false,
      downloadsCount: 219,
      content: JSON.parse(bankKreditPortfeliContent),
    },
  });

  // `update` mirrors `create` (minus id/createdAt) so re-running the seed
  // actually resets these demo projects' content/status — an empty update
  // silently no-ops on an existing row, which is how stale/pre-schema
  // content (e.g. missing the `type` discriminator) can survive forever
  // even after this file is corrected.
  await db.project.upsert({
    where: { id: 'PRJ-101' },
    update: {
      userId: 'usr-alisher',
      templateSlug: 'yillik-moliyaviy-hisobot',
      name: '2026 Q1 Moliya Smetasi',
      client: 'Moliya Vazirligi HQ',
      status: 'Tugallangan',
      amount: 120000,
      paidAt: new Date('2026-08-10T12:00:00Z'),
      editableUntil: new Date('2026-08-11T12:00:00Z'),
      format: 'PDF / Vector SVG',
      content: JSON.parse(yillikMoliyaviyHisobotContent),
    },
    create: {
      id: 'PRJ-101',
      userId: 'usr-alisher',
      templateSlug: 'yillik-moliyaviy-hisobot',
      name: '2026 Q1 Moliya Smetasi',
      client: 'Moliya Vazirligi HQ',
      status: 'Tugallangan',
      amount: 120000,
      paidAt: new Date('2026-08-10T12:00:00Z'),
      editableUntil: new Date('2026-08-11T12:00:00Z'),
      format: 'PDF / Vector SVG',
      content: JSON.parse(yillikMoliyaviyHisobotContent),
      createdAt: new Date('2026-08-10T11:45:00Z')
    },
  });

  await db.project.upsert({
    where: { id: 'PRJ-102' },
    update: {
      userId: 'usr-alisher',
      templateSlug: 'strategik-taqdimot-deck',
      name: 'Raqamli Transformatsiya Taqdimoti',
      client: 'AgroBank ATB',
      status: 'Jarayonda',
      amount: 180000,
      paidAt: new Date('2026-08-11T15:30:00Z'),
      editableUntil: new Date('2026-08-12T15:30:00Z'),
      format: '16:9 Presentation',
      content: JSON.parse(strategikTaqdimotContent),
    },
    create: {
      id: 'PRJ-102',
      userId: 'usr-alisher',
      templateSlug: 'strategik-taqdimot-deck',
      name: 'Raqamli Transformatsiya Taqdimoti',
      client: 'AgroBank ATB',
      status: 'Jarayonda',
      amount: 180000,
      paidAt: new Date('2026-08-11T15:30:00Z'),
      editableUntil: new Date('2026-08-12T15:30:00Z'),
      format: '16:9 Presentation',
      content: JSON.parse(strategikTaqdimotContent),
      createdAt: new Date('2026-08-11T15:00:00Z')
    },
  });

  await db.project.upsert({
    where: { id: 'PRJ-103' },
    update: {
      userId: 'usr-bobur',
      templateSlug: 'bank-kredit-portfeli',
      name: 'Kredit Portfeli Yillik Tahlili',
      client: 'UzAuto Motors',
      status: 'Jarayonda',
      amount: 250000,
      paidAt: new Date('2026-08-12T08:00:00Z'),
      editableUntil: new Date('2026-08-13T08:00:00Z'),
      format: 'Excel Direct / A4',
      content: JSON.parse(bankKreditPortfeliContent),
    },
    create: {
      id: 'PRJ-103',
      userId: 'usr-bobur',
      templateSlug: 'bank-kredit-portfeli',
      name: 'Kredit Portfeli Yillik Tahlili',
      client: 'UzAuto Motors',
      status: 'Jarayonda',
      amount: 250000,
      paidAt: new Date('2026-08-12T08:00:00Z'),
      editableUntil: new Date('2026-08-13T08:00:00Z'),
      format: 'Excel Direct / A4',
      content: JSON.parse(bankKreditPortfeliContent),
      createdAt: new Date('2026-08-12T07:45:00Z')
    },
  });

  await db.project.upsert({
    where: { id: 'PRJ-104' },
    update: {
      userId: 'usr-nodira',
      templateSlug: 'vazirlik-haftalik-infografika',
      name: 'Universitet Ilmiy Natijalari',
      client: "O'zMU Tahririyati",
      status: 'Kutilmoqda',
      amount: 0,
      paidAt: null,
      editableUntil: null,
      format: 'A3 Poster',
      content: JSON.parse(vazirlikHaftalikContent),
    },
    create: {
      id: 'PRJ-104',
      userId: 'usr-nodira',
      templateSlug: 'vazirlik-haftalik-infografika',
      name: 'Universitet Ilmiy Natijalari',
      client: "O'zMU Tahririyati",
      status: 'Kutilmoqda',
      amount: 0,
      paidAt: null,
      editableUntil: null,
      format: 'A3 Poster',
      content: JSON.parse(vazirlikHaftalikContent),
      createdAt: new Date('2026-08-12T06:10:00Z')
    },
  });

  await db.payment.upsert({
    where: { id: 'PAY-901' },
    update: {},
    create: {
      id: 'PAY-901',
      userId: 'usr-alisher',
      projectId: 'PRJ-101',
      provider: 'PAYME',
      amount: 120000,
      description: 'Yillik Moliyaviy Hisobot 2026 - Qolip sotib olish',
      status: 'Tugallangan',
      createdAt: new Date('2026-08-10T12:00:00Z')
    },
  });

  await db.payment.upsert({
    where: { id: 'PAY-902' },
    update: {},
    create: {
      id: 'PAY-902',
      userId: 'usr-alisher',
      projectId: 'PRJ-102',
      provider: 'CLICK',
      amount: 180000,
      description: 'Korporativ Strategik Taqdimot - Qolip sotib olish',
      status: 'Tugallangan',
      createdAt: new Date('2026-08-11T15:30:00Z')
    },
  });

  await db.payment.upsert({
    where: { id: 'PAY-903' },
    update: {},
    create: {
      id: 'PAY-903',
      userId: 'usr-bobur',
      projectId: 'PRJ-103',
      provider: 'BANK',
      amount: 250000,
      description: 'Bank Kredit Portfeli Tahlili - Korporativ shartnoma',
      status: 'Tugallangan',
      createdAt: new Date('2026-08-12T08:00:00Z')
    },
  });

  await db.aiLog.upsert({
    where: { id: 'AIL-001' },
    update: {},
    create: {
      id: 'AIL-001',
      userId: 'usr-alisher',
      action: 'AI_GENERATE',
      prompt: "2026-yil 1-chorak moliyaviy o'sish sur'atlari bo'yicha qisqa tahlil matni",
      tokensUsed: 420,
      durationMs: 650,
      createdAt: new Date('2026-08-12T06:30:00Z')
    },
  });

  await db.aiLog.upsert({
    where: { id: 'AIL-002' },
    update: {},
    create: {
      id: 'AIL-002',
      userId: 'usr-alisher',
      action: 'AUTO_TRANSLATE',
      prompt: "O'zbekcha (Lotin) -> O'zbekcha (Kirill) hisobot o'girish",
      tokensUsed: 180,
      durationMs: 210,
      createdAt: new Date('2026-08-12T06:45:00Z')
    },
  });

  await db.aiLog.upsert({
    where: { id: 'AIL-003' },
    update: {},
    create: {
      id: 'AIL-003',
      userId: 'usr-bobur',
      action: 'EXCEL_IMPORT',
      prompt: 'Moliya_2026_Bank.xlsx faylidan jadvallar ajratib olish',
      tokensUsed: 310,
      durationMs: 820,
      createdAt: new Date('2026-08-12T07:15:00Z')
    },
  });

  console.log('Seeding done.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
