require('dotenv').config();
const bcrypt = require('bcryptjs');
const { prisma, pool } = require('../src/config/prisma');

async function main() {
  console.log('Running non-destructive idempotent IssueFlow seed...');

  const passwordHash = await bcrypt.hash('Password123!', 10);

  // 1. Seed Users safely (never delete or overwrite existing users)
  const usersSpec = [
    {
      name: 'Sakthi Ganesh',
      email: 'sakthiganesh@gmail.com',
      passwordHash,
      role: 'ADMIN',
      jobTitle: 'VP of Engineering',
      department: 'Engineering',
      timezone: 'India',
      avatarColor: '#6366F1',
    },
    {
      name: 'Nivas',
      email: 'nivas@gmail.com',
      passwordHash,
      role: 'PROJECT_MANAGER',
      jobTitle: 'Technical Program Manager',
      department: 'Product & Delivery',
      timezone: 'Asia/Kolkata',
      avatarColor: '#14B8A6',
    },
    {
      name: 'Venkatesh',
      email: 'venkatesh@gmail.com',
      passwordHash,
      role: 'DEVELOPER',
      jobTitle: 'Staff Backend Engineer',
      department: 'Platform Core',
      timezone: 'India',
      avatarColor: '#6366F1',
    },
    {
      name: 'Gayatri',
      email: 'gayatri@gmail.com',
      passwordHash,
      role: 'DEVELOPER',
      jobTitle: 'Senior Frontend Engineer',
      department: 'Web Experience',
      timezone: 'India',
      avatarColor: '#0D9488',
    },
  ];

  const users = {};
  for (const u of usersSpec) {
    const existing = await prisma.user.findUnique({ where: { email: u.email } });
    users[u.email] = existing || (await prisma.user.create({ data: u }));
  }

  const sakthi = users['sakthiganesh@gmail.com'];
  const nivas = users['nivas@gmail.com'];
  const venkatesh = users['venkatesh@gmail.com'];
  const gayatri = users['gayatri@gmail.com'];

  // 2. Ensure default WorkspaceSetting exists
  await prisma.workspaceSetting.upsert({
    where: { id: 'default' },
    update: {},
    create: { id: 'default', workspaceName: 'IssueFlow Engineering' },
  });

  // 3. Seed Projects safely
  async function ensureProject(spec) {
    const existing = await prisma.project.findUnique({ where: { key: spec.key } });
    if (existing) return existing;
    return prisma.project.create({
      data: {
        key: spec.key,
        name: spec.name,
        description: spec.description,
        status: spec.status,
        ownerId: spec.ownerId,
        members: { create: spec.members },
      },
    });
  }

  const projCore = await ensureProject({
    key: 'CORE',
    name: 'Core API & Auth Gateway',
    description:
      'Authentication service, rate-limiting middleware, RBAC policy engine, and public REST endpoints.',
    status: 'ACTIVE',
    ownerId: nivas.id,
    members: [
      { userId: sakthi.id, projectRole: 'LEAD' },
      { userId: nivas.id, projectRole: 'PROJECT_MANAGER' },
      { userId: venkatesh.id, projectRole: 'DEVELOPER' },
    ],
  });

  const projWeb = await ensureProject({
    key: 'WEB',
    name: 'Customer Dashboard v3',
    description:
      'Next-generation React workspace with real-time reporting, saved views, and accessibility upgrades.',
    status: 'ACTIVE',
    ownerId: nivas.id,
    members: [
      { userId: nivas.id, projectRole: 'PROJECT_MANAGER' },
      { userId: gayatri.id, projectRole: 'DEVELOPER' },
    ],
  });

  const projPay = await ensureProject({
    key: 'PAY',
    name: 'Billing & Webhook Engine',
    description:
      'Subscription invoicing, Stripe webhook ingestion, idempotent retry queues, and dunning workflows.',
    status: 'ACTIVE',
    ownerId: sakthi.id,
    members: [
      { userId: sakthi.id, projectRole: 'PROJECT_MANAGER' },
      { userId: venkatesh.id, projectRole: 'LEAD' },
      { userId: gayatri.id, projectRole: 'DEVELOPER' },
    ],
  });

  // 4. Seed Labels safely
  const labelNames = [
    'auth',
    'security',
    'race-condition',
    'api',
    'dx',
    'rbac',
    'ui',
    'accessibility',
    'ux',
    'productivity',
    'frontend',
    'state',
    'webhooks',
    'reliability',
    'billing',
    'payments',
    'reports',
    'export',
    'validation',
  ];

  const labels = {};
  for (const name of labelNames) {
    labels[name] = await prisma.label.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  // 5. Seed Issues safely (only if issueKey does not exist)
  const issuesSpec = [
    {
      issueKey: 'CORE-101',
      projectId: projCore.id,
      title: 'JWT refresh rotation fails under concurrent tab requests',
      description:
        'When two browser tabs trigger /auth/refresh within 50ms of each other, the second request receives a 401 token-revoked response instead of reusing the grace-window token.',
      type: 'BUG',
      status: 'IN_PROGRESS',
      priority: 'CRITICAL',
      severity: 'BLOCKER',
      reporterId: sakthi.id,
      assigneeId: venkatesh.id,
      dueDate: new Date('2026-12-10'),
      labels: ['auth', 'security', 'race-condition'],
    },
    {
      issueKey: 'CORE-102',
      projectId: projCore.id,
      title: 'Add per-tenant rate limit headers to public API responses',
      description:
        'Expose X-RateLimit-Limit, X-RateLimit-Remaining, and Retry-After headers across all v1 endpoints so SDK consumers can back off cleanly.',
      type: 'FEATURE',
      status: 'IN_REVIEW',
      priority: 'HIGH',
      severity: 'MINOR',
      reporterId: nivas.id,
      assigneeId: venkatesh.id,
      dueDate: new Date('2026-12-12'),
      labels: ['api', 'dx'],
    },
    {
      issueKey: 'CORE-103',
      projectId: projCore.id,
      title: 'Audit RBAC middleware coverage on project archive endpoint',
      description:
        'Ensure Developer role receives 403 Forbidden on PATCH /projects/:id/archive even when passing a valid project membership token.',
      type: 'TASK',
      status: 'OPEN',
      priority: 'HIGH',
      severity: 'MAJOR',
      reporterId: sakthi.id,
      assigneeId: venkatesh.id,
      dueDate: new Date('2026-12-14'),
      labels: ['security', 'rbac'],
    },
    {
      issueKey: 'CORE-104',
      projectId: projCore.id,
      title: 'Standardize Zod validation error payload format',
      description:
        'Ensure nested body validation failures return uniform { field, message } entries across auth, project, and issue routes.',
      type: 'IMPROVEMENT',
      status: 'RESOLVED',
      priority: 'MEDIUM',
      severity: 'MINOR',
      reporterId: venkatesh.id,
      assigneeId: venkatesh.id,
      dueDate: new Date('2026-12-05'),
      labels: ['api', 'validation'],
    },
    {
      issueKey: 'WEB-201',
      projectId: projWeb.id,
      title: 'Kanban column horizontal scroll clips card focus ring on Safari',
      description:
        'Keyboard focus outline on the rightmost Kanban card is clipped by overflow-x-auto container padding in Safari 18.',
      type: 'BUG',
      status: 'OPEN',
      priority: 'MEDIUM',
      severity: 'MINOR',
      reporterId: gayatri.id,
      assigneeId: gayatri.id,
      dueDate: new Date('2026-12-16'),
      labels: ['ui', 'accessibility'],
    },
    {
      issueKey: 'WEB-202',
      projectId: projWeb.id,
      title: 'Implement keyboard shortcuts for quick issue creation (C) and search (/)',
      description:
        'Allow power users to press C to open the Create Issue modal and / to focus the global search bar when not typing in an input.',
      type: 'IMPROVEMENT',
      status: 'RESOLVED',
      priority: 'LOW',
      severity: 'TRIVIAL',
      reporterId: nivas.id,
      assigneeId: gayatri.id,
      dueDate: new Date('2026-12-06'),
      labels: ['ux', 'productivity'],
    },
    {
      issueKey: 'WEB-203',
      projectId: projWeb.id,
      title: 'Filter bar resets active priority pill when switching tabs',
      description:
        'Navigating from List View to Board View drops selected priority filters instead of preserving query state.',
      type: 'BUG',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      severity: 'MAJOR',
      reporterId: nivas.id,
      assigneeId: gayatri.id,
      dueDate: new Date('2026-12-07'),
      labels: ['frontend', 'state'],
    },
    {
      issueKey: 'WEB-204',
      projectId: projWeb.id,
      title: 'Export filtered issue table to CSV from Reports page',
      description:
        'Provide a one-click CSV export respecting active project and date-range filters for leadership reviews.',
      type: 'FEATURE',
      status: 'OPEN',
      priority: 'MEDIUM',
      severity: 'MINOR',
      reporterId: nivas.id,
      assigneeId: gayatri.id,
      dueDate: new Date('2026-12-22'),
      labels: ['reports', 'export'],
    },
    {
      issueKey: 'PAY-301',
      projectId: projPay.id,
      title: 'Webhook retry queue stalls on upstream 502 Bad Gateway',
      description:
        'Exponential backoff worker catches NetworkError but treats HTTP 502 responses as permanent failures, moving valid invoice events to dead-letter.',
      type: 'BUG',
      status: 'OPEN',
      priority: 'CRITICAL',
      severity: 'BLOCKER',
      reporterId: sakthi.id,
      assigneeId: venkatesh.id,
      dueDate: new Date('2026-12-09'),
      labels: ['webhooks', 'reliability'],
    },
    {
      issueKey: 'PAY-302',
      projectId: projPay.id,
      title: 'Support proration preview on annual-to-monthly plan downgrades',
      description:
        'Display credit balance and next billing cycle date in the billing modal before confirming subscription downgrade.',
      type: 'FEATURE',
      status: 'IN_REVIEW',
      priority: 'MEDIUM',
      severity: 'MINOR',
      reporterId: sakthi.id,
      assigneeId: gayatri.id,
      dueDate: new Date('2026-12-19'),
      labels: ['billing', 'ui'],
    },
    {
      issueKey: 'PAY-303',
      projectId: projPay.id,
      title: 'Add idempotency key validation to manual refund endpoint',
      description:
        'Require Idempotency-Key header on POST /billing/refunds and persist 24-hour response cache in PostgreSQL.',
      type: 'TASK',
      status: 'CLOSED',
      priority: 'HIGH',
      severity: 'MAJOR',
      reporterId: venkatesh.id,
      assigneeId: venkatesh.id,
      dueDate: new Date('2026-12-03'),
      labels: ['api', 'payments'],
    },
  ];

  for (const item of issuesSpec) {
    const existing = await prisma.issue.findUnique({ where: { issueKey: item.issueKey } });
    if (existing) continue;
    const { labels: labelKeys, ...issueData } = item;
    await prisma.issue.create({
      data: {
        ...issueData,
        issueLabels: {
          create: labelKeys.map((name) => ({ labelId: labels[name].id })),
        },
        activityLogs: {
          create: {
            actorId: issueData.reporterId,
            action: 'CREATED',
            newValue: issueData.issueKey,
          },
        },
      },
    });
  }

  console.log('Idempotent seed completed (existing user-created data preserved).');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
