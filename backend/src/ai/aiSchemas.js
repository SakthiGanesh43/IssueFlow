const { z } = require('zod');

const chatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(4000),
});

const aiChatRequestSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  history: z.array(chatMessageSchema).max(20).optional().default([]),
  activeRoute: z.string().trim().max(120).optional(),
});

const draftIssueRequestSchema = z.object({
  projectId: z.string().uuid('Select a valid project first'),
  roughDescription: z
    .string()
    .trim()
    .min(5, 'Enter at least 5 characters describing the issue')
    .max(3000),
  typeHint: z.enum(['Bug', 'Feature', 'Improvement', 'Task']).optional(),
});

const draftIssueAIOutputSchema = z.object({
  title: z.string().trim().min(5).max(255),
  description: z.string().trim().min(10).max(4000),
  type: z.enum(['Bug', 'Feature', 'Improvement', 'Task']),
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']),
  severity: z.enum(['Blocker', 'Major', 'Minor', 'Trivial']),
  reproductionSteps: z.array(z.string().trim().min(1)).optional().default([]),
  expectedResult: z.string().trim().optional().default(''),
  actualResult: z.string().trim().optional().default(''),
  labels: z.array(z.string().trim().min(1).max(30)).optional().default([]),
});

const issueSummaryOutputSchema = z.object({
  overview: z.string().trim().min(10),
  currentStatus: z.string().trim().min(5),
  importantFindings: z.array(z.string().trim().min(1)).default([]),
  workCompleted: z.array(z.string().trim().min(1)).default([]),
  pendingActions: z.array(z.string().trim().min(1)).default([]),
  suggestedNextSteps: z.array(z.string().trim().min(1)).default([]),
});

const projectInsightsOutputSchema = z.object({
  summary: z.string().trim().min(10),
  observations: z.array(z.string().trim().min(1)).default([]),
  risks: z.array(z.string().trim().min(1)).default([]),
  recommendations: z.array(z.string().trim().min(1)).default([]),
});

const explainReportRequestSchema = z.object({
  projectId: z.string().uuid().nullable().optional(),
});

const reportExplanationOutputSchema = z.object({
  executiveSummary: z.string().trim().min(10),
  keyTrends: z.array(z.string().trim().min(1)).default([]),
  bottlenecks: z.array(z.string().trim().min(1)).default([]),
  recommendations: z.array(z.string().trim().min(1)).default([]),
});

module.exports = {
  aiChatRequestSchema,
  draftIssueRequestSchema,
  draftIssueAIOutputSchema,
  issueSummaryOutputSchema,
  projectInsightsOutputSchema,
  explainReportRequestSchema,
  reportExplanationOutputSchema,
};
