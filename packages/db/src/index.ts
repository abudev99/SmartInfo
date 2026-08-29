import { PrismaClient, Prisma } from '@prisma/client';

// ── Singleton guard ──────────────────────────────────────────────────────────
// Under Next.js hot-reload a new module is re-evaluated on every change, which
// would create a fresh PrismaClient (and a new connection pool) each time.
// Caching the instance on globalThis prevents that.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db: PrismaClient =
  globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db;
}

// ── Safe user select ─────────────────────────────────────────────────────────
// Reused wherever a user is joined/included so passwordHash is never serialised
// into an API response.
export const safeUserSelect = {
  id: true,
  email: true,
  name: true,
  organization: true,
  role: true,
  status: true,
  createdAt: true,
} as const;

// Users
export async function getUsers(skip = 0, take = 50) {
  return db.user.findMany({ skip, take, orderBy: { createdAt: 'desc' } });
}
export async function getUserByEmail(email: string) {
  return db.user.findUnique({ where: { email } });
}
export async function getUserById(id: string) {
  return db.user.findUnique({ where: { id } });
}
export async function updateUserStatus(id: string, status: 'FAOL' | 'BLOKLANGAN') {
  return db.user.update({ where: { id }, data: { status } });
}
export async function updateUser(id: string, data: Prisma.UserUpdateInput) {
  return db.user.update({ where: { id }, data });
}
export async function updateUserRole(id: string, role: 'ADMIN' | 'USER') {
  return db.user.update({ where: { id }, data: { role } });
}
export async function addUser(user: Omit<Prisma.UserCreateInput, 'id' | 'createdAt'>) {
  return db.user.create({ data: user });
}
export async function deleteUser(id: string) {
  return db.user.delete({ where: { id } });
}

// Projects
export async function getProjects(skip = 0, take = 50) {
  return db.project.findMany({ skip, take, orderBy: { createdAt: 'desc' } });
}
export async function getProjectById(id: string) {
  return db.project.findUnique({ where: { id } });
}
export async function getProjectsByUserId(userId: string, skip = 0, take = 50) {
  return db.project.findMany({ where: { userId }, skip, take, orderBy: { createdAt: 'desc' } });
}
export async function addProject(project: Prisma.ProjectUncheckedCreateInput) {
  return db.project.create({ data: project });
}
export async function updateProject(id: string, partial: Prisma.ProjectUpdateInput) {
  return db.project.update({ where: { id }, data: partial });
}
export async function deleteProject(id: string) {
  return db.project.delete({ where: { id } });
}

// Templates
export async function getTemplates(skip = 0, take = 50) {
  return db.template.findMany({ skip, take, orderBy: { title: 'asc' } });
}
export async function getTemplateBySlug(slug: string) {
  return db.template.findUnique({ where: { slug } });
}
export async function addTemplate(tpl: Prisma.TemplateUncheckedCreateInput) {
  return db.template.create({ data: tpl });
}
export async function updateTemplate(slug: string, partial: Prisma.TemplateUpdateInput) {
  return db.template.update({ where: { slug }, data: partial });
}
export async function deleteTemplate(slug: string) {
  return db.template.delete({ where: { slug } });
}

// Payments — user joined with safe select so passwordHash is never exposed
export async function getPayments(skip = 0, take = 50) {
  return db.payment.findMany({
    skip,
    take,
    orderBy: { createdAt: 'desc' },
    include: { user: { select: safeUserSelect } },
  });
}
export async function getPaymentsByUserId(userId: string, skip = 0, take = 50) {
  return db.payment.findMany({
    where: { userId },
    skip,
    take,
    orderBy: { createdAt: 'desc' },
    include: { user: { select: safeUserSelect } },
  });
}
export async function addPayment(pmt: Prisma.PaymentUncheckedCreateInput) {
  return db.payment.create({ data: pmt });
}
export async function updatePaymentStatus(id: string, status: 'Tugallangan' | 'Kutilmoqda' | 'Qaytarilgan') {
  return db.payment.update({ where: { id }, data: { status } });
}

// AI Logs — user joined with safe select
export async function getAiLogs(skip = 0, take = 50) {
  return db.aiLog.findMany({
    skip,
    take,
    orderBy: { createdAt: 'desc' },
    include: { user: { select: safeUserSelect } },
  });
}
export async function addAiLog(log: Prisma.AiLogUncheckedCreateInput) {
  return db.aiLog.create({ data: log });
}

// Admin Audit Logs — admin joined with safe select
export async function getAdminAuditLogs(skip = 0, take = 50) {
  return db.adminAuditLog.findMany({
    skip,
    take,
    orderBy: { createdAt: 'desc' },
    include: { admin: { select: safeUserSelect } },
  });
}
export async function addAdminAuditLog(log: Prisma.AdminAuditLogUncheckedCreateInput) {
  return db.adminAuditLog.create({ data: log });
}

// Admin Stats — all user joins use safe select
export async function getAdminStats() {
  const [totalUsers, totalRevenue, activeProjects, totalAiActions, recentUsers, recentPayments, recentAiLogs] =
    await Promise.all([
      db.user.count(),
      db.payment.aggregate({
        where: { status: 'Tugallangan' },
        _sum: { amount: true },
      }),
      db.project.count({ where: { status: { in: ['Jarayonda', 'Kutilmoqda'] } } }),
      db.aiLog.count(),
      db.user.findMany({ take: 5, orderBy: { createdAt: 'desc' }, select: safeUserSelect }),
      db.payment.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: safeUserSelect } },
      }),
      db.aiLog.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: safeUserSelect } },
      }),
    ]);

  return {
    totalUsers,
    totalRevenue: totalRevenue._sum.amount || 0,
    activeProjects,
    totalAiActions,
    recentUsers,
    recentPayments,
    recentAiLogs,
  };
}



export * from '@prisma/client';
