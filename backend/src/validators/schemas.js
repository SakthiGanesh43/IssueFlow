const { z } = require('zod');

function getTodayAppDate() {
  const tz = process.env.APP_TIMEZONE || 'Asia/Kolkata';
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date());
}

const startDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be in YYYY-MM-DD format');

const dueDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be in YYYY-MM-DD format')
  .refine((val) => val >= getTodayAppDate(), {
    message: 'Due date cannot be in the past. Select today or a future date.',
  });

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120).optional(),
  jobTitle: z.string().trim().max(100).optional(),
  department: z.string().trim().max(100).optional(),
  timezone: z.string().trim().max(60).optional(),
});

const adminCreateUserSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email is required').max(255),
  password: z.string().min(8, 'Initial password must be at least 8 characters'),
  role: z.enum(['Admin', 'Project Manager', 'Developer']).default('Developer'),
  jobTitle: z.string().trim().max(100).optional(),
  department: z.string().trim().max(100).optional(),
  timezone: z.string().trim().max(60).optional().default('Asia/Kolkata'),
});

const adminUpdateUserSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120).optional(),
  firstName: z.string().trim().min(1).max(60).optional(),
  lastName: z.string().trim().max(60).optional(),
  email: z.string().trim().email('Valid email is required').max(255).optional(),
  role: z.enum(['Admin', 'Project Manager', 'Developer']).optional(),
  jobTitle: z.string().trim().max(100).optional(),
  department: z.string().trim().max(100).optional(),
  timezone: z.string().trim().max(60).optional(),
  isActive: z.boolean().optional(),
});

const updateSettingsSchema = z.object({
  workspaceName: z.string().trim().min(2, 'Workspace name must be at least 2 characters').max(120).optional(),
  emailMentions: z.boolean().optional(),
  emailAssignments: z.boolean().optional(),
  dueDateReminders: z.boolean().optional(),
  weeklyDigest: z.boolean().optional(),
  theme: z.enum(['light', 'dark']).optional(),
});

const createProjectSchema = z.object({
  name: z.string().trim().min(3, 'Project name must be at least 3 characters').max(150),
  key: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,8}$/, 'Key must be 2-8 uppercase alphanumeric characters'),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
  status: z.enum(['Active', 'On Hold', 'Archived']).optional().default('Active'),
  managerId: z.string().uuid('Please assign a valid Project Manager'),
});

const updateProjectSchema = z.object({
  name: z.string().trim().min(3).max(150).optional(),
  description: z.string().trim().min(5).optional(),
  status: z.enum(['Active', 'On Hold', 'Archived']).optional(),
});

const addProjectMemberSchema = z.object({
  userId: z.string().uuid('Valid userId UUID is required'),
  projectRole: z
    .enum(['Project Manager', 'Lead', 'Developer'])
    .optional()
    .default('Developer'),
});

const updateProjectMemberSchema = z.object({
  projectRole: z.enum(['Project Manager', 'Lead', 'Developer']),
});

const createIssueSchema = z
  .object({
    projectId: z.string().uuid('Valid projectId is required'),
    title: z.string().trim().min(5, 'Title must be at least 5 characters').max(255),
    description: z.string().trim().min(10, 'Description must be at least 10 characters'),
    type: z.enum(['Bug', 'Feature', 'Improvement', 'Task']).default('Bug'),
    priority: z.enum(['Critical', 'High', 'Medium', 'Low']).default('Medium'),
    severity: z.enum(['Blocker', 'Major', 'Minor', 'Trivial']).default('Minor'),
    assigneeId: z.string().uuid().nullable().optional(),
    labels: z.array(z.string().trim().min(1).max(40)).optional().default([]),
    startDate: startDateSchema.nullable().optional(),
    dueDate: dueDateSchema.nullable().optional(),
  })
  .refine((data) => !(data.startDate && data.dueDate && data.startDate > data.dueDate), {
    message: 'Start date cannot be after due date.',
    path: ['startDate'],
  });

const updateIssueSchema = z
  .object({
    title: z.string().trim().min(5).max(255).optional(),
    description: z.string().trim().min(10).optional(),
    type: z.enum(['Bug', 'Feature', 'Improvement', 'Task']).optional(),
    status: z.enum(['Open', 'In Progress', 'In Review', 'Resolved', 'Closed']).optional(),
    priority: z.enum(['Critical', 'High', 'Medium', 'Low']).optional(),
    severity: z.enum(['Blocker', 'Major', 'Minor', 'Trivial']).optional(),
    assigneeId: z.string().uuid().nullable().optional(),
    startDate: startDateSchema.nullable().optional(),
    dueDate: dueDateSchema.nullable().optional(),
  })
  .refine((data) => !(data.startDate && data.dueDate && data.startDate > data.dueDate), {
    message: 'Start date cannot be after due date.',
    path: ['startDate'],
  });

const createCommentSchema = z.object({
  body: z.string().trim().min(1, 'Comment cannot be empty').max(4000),
});

const updateCommentSchema = z.object({
  body: z.string().trim().min(1, 'Comment cannot be empty').max(4000),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(128, 'New password cannot exceed 128 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New password and confirmation do not match',
    path: ['confirmPassword'],
  });

module.exports = {
  getTodayAppDate,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  adminCreateUserSchema,
  adminUpdateUserSchema,
  updateSettingsSchema,
  createProjectSchema,
  updateProjectSchema,
  addProjectMemberSchema,
  updateProjectMemberSchema,
  createIssueSchema,
  updateIssueSchema,
  createCommentSchema,
  updateCommentSchema,
};
