const { prisma } = require('../config/prisma');
const { createChatCompletion } = require('./groqClient');
const {
  buildAssistantSystemPrompt,
  buildRoughDraftSystemPrompt,
  buildIssueSummaryPrompt,
  buildProjectInsightsPrompt,
  buildReportExplanationPrompt,
} = require('./promptRegistry');
const {
  getUserSummaryStats,
  retrieveUserProjectData,
  retrieveIssueData,
} = require('./contextTools');
const { getAuthorizedGuide, NAVIGATION_GUIDES } = require('./guideRegistry');
const {
  draftIssueAIOutputSchema,
  issueSummaryOutputSchema,
  projectInsightsOutputSchema,
  reportExplanationOutputSchema,
} = require('./aiSchemas');
const { getTodayAppDate } = require('../validators/schemas');
const {
  ISSUE_PRIORITY_TO_UI,
  ISSUE_SEVERITY_TO_UI,
  ISSUE_STATUS_TO_UI,
  ISSUE_TYPE_TO_UI,
  PROJECT_STATUS_TO_UI,
} = require('../utils/mappers');
const { AppError, ForbiddenError, NotFoundError } = require('../utils/errors');

const ASSISTANT_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'get_user_summary',
      description:
        'Get summary counts for the logged-in user: accessible projects, managed projects, assigned/pending/completed/overdue issues.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'retrieve_projects',
      description:
        'Retrieve authorized projects with progress percentage, open/resolved/total/overdue issue counts, Project Manager, and team members.',
      parameters: {
        type: 'object',
        properties: {
          projectQuery: {
            type: 'string',
            description: 'Optional project name or key filter (e.g. CORE, Billing)',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'retrieve_issues',
      description:
        'Retrieve authorized issues filtered by project, status, priority, overdue flag, assignedToMe, reportedByMe, or search text.',
      parameters: {
        type: 'object',
        properties: {
          projectQuery: { type: 'string', description: 'Optional project key or name' },
          status: {
            type: 'string',
            enum: ['Open', 'In Progress', 'In Review', 'Resolved', 'Closed'],
          },
          priority: {
            type: 'string',
            enum: ['Critical', 'High', 'Medium', 'Low'],
          },
          overdueOnly: { type: 'boolean' },
          assignedToMe: { type: 'boolean' },
          reportedByMe: { type: 'boolean' },
          search: { type: 'string' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'suggest_navigation_guide',
      description:
        'Attach an opt-in interactive step-by-step visual guide prompt when the user asks how to perform a workflow in IssueFlow.',
      parameters: {
        type: 'object',
        properties: {
          guideId: {
            type: 'string',
            enum: Object.keys(NAVIGATION_GUIDES),
          },
        },
        required: ['guideId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'prepare_issue_draft',
      description:
        'Prepare a structured, reviewable issue draft for user confirmation using AI-generated or user-provided title and description.',
      parameters: {
        type: 'object',
        properties: {
          projectKeyOrName: {
            type: 'string',
            description: 'Project key (e.g. CORE, WEB, PAY) or project name',
          },
          title: { type: 'string', description: 'Concise issue summary (5+ chars)' },
          description: { type: 'string', description: 'Detailed issue description (10+ chars)' },
          type: {
            type: 'string',
            enum: ['Bug', 'Feature', 'Improvement', 'Task'],
          },
          priority: {
            type: 'string',
            enum: ['Critical', 'High', 'Medium', 'Low'],
          },
          severity: {
            type: 'string',
            enum: ['Blocker', 'Major', 'Minor', 'Trivial'],
          },
          assigneeName: { type: 'string', description: 'Optional member name to assign' },
          dueDate: { type: 'string', description: 'Optional YYYY-MM-DD (today or future)' },
          labels: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['projectKeyOrName', 'title', 'description', 'type'],
      },
    },
  },
];

async function prepareIssueDraft(user, args) {
  const query = String(args.projectKeyOrName || '').trim();
  if (!query) {
    return { ready: false, error: 'Project key or name is required.' };
  }

  const accessibleWhere =
    user.role === 'ADMIN'
      ? {}
      : { OR: [{ ownerId: user.id }, { members: { some: { userId: user.id } } }] };

  const projects = await prisma.project.findMany({
    where: {
      AND: [
        accessibleWhere,
        {
          OR: [
            { key: { equals: query, mode: 'insensitive' } },
            { name: { contains: query, mode: 'insensitive' } },
            { key: { contains: query, mode: 'insensitive' } },
          ],
        },
      ],
    },
    include: {
      members: { include: { user: { select: { id: true, name: true } } } },
    },
  });

  if (projects.length === 0) {
    return {
      ready: false,
      error: `No accessible project matched "${query}". Please ask the user to choose one of their projects.`,
    };
  }
  if (projects.length > 1) {
    return {
      ready: false,
      error: `Multiple projects matched "${query}": ${projects.map((p) => `${p.key} (${p.name})`).join(', ')}. Ask the user which one they meant.`,
    };
  }

  const project = projects[0];
  let assigneeId = null;
  if (args.assigneeName) {
    const targetName = String(args.assigneeName).trim().toLowerCase();
    const matchedMember = project.members.find((m) =>
      m.user.name.toLowerCase().includes(targetName)
    );
    if (matchedMember) assigneeId = matchedMember.user.id;
  }

  const todayStr = getTodayAppDate();
  let dueDate = null;
  if (args.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(args.dueDate) && args.dueDate >= todayStr) {
    dueDate = args.dueDate;
  }

  const draft = {
    projectId: project.id,
    projectKey: project.key,
    projectName: project.name,
    title: String(args.title || '').trim().slice(0, 255),
    description: String(args.description || '').trim(),
    type: ['Bug', 'Feature', 'Improvement', 'Task'].includes(args.type) ? args.type : 'Bug',
    priority: ['Critical', 'High', 'Medium', 'Low'].includes(args.priority)
      ? args.priority
      : 'Medium',
    severity: ['Blocker', 'Major', 'Minor', 'Trivial'].includes(args.severity)
      ? args.severity
      : 'Minor',
    assigneeId,
    dueDate,
    labels: Array.isArray(args.labels)
      ? args.labels.map((l) => String(l).trim().toLowerCase()).filter(Boolean).slice(0, 6)
      : [],
    aiGenerated: true,
  };

  return { ready: true, draft };
}

async function executeToolCall(user, toolName, rawArgs, state) {
  let args = {};
  try {
    args = rawArgs ? JSON.parse(rawArgs) : {};
  } catch {
    args = {};
  }

  switch (toolName) {
    case 'get_user_summary':
      return getUserSummaryStats(user);
    case 'retrieve_projects':
      return retrieveUserProjectData(user, args);
    case 'retrieve_issues':
      return retrieveIssueData(user, args);
    case 'suggest_navigation_guide': {
      const guide = getAuthorizedGuide(args.guideId, user.role);
      if (!guide) {
        return { available: false, reason: 'Guide not available for your role' };
      }
      state.suggestedGuide = { id: guide.id, title: guide.title };
      return { available: true, guideId: guide.id, title: guide.title };
    }
    case 'prepare_issue_draft': {
      const res = await prepareIssueDraft(user, args);
      if (res.ready) {
        state.issueDraft = res.draft;
      }
      return res;
    }
    default:
      return { error: `Unknown tool: ${toolName}` };
  }
}

async function callStructuredJson(systemPrompt, userPayload, zodSchema) {
  const completion = await createChatCompletion({
    messages: [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: typeof userPayload === 'string' ? userPayload : JSON.stringify(userPayload),
      },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.25,
    max_tokens: 1200,
  });

  const raw = completion.choices?.[0]?.message?.content || '';
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new AppError(
      'Byro returned an invalid structured format. Please try again.',
      502,
      'AI_INVALID_OUTPUT'
    );
  }

  const validated = zodSchema.safeParse(parsed);
  if (!validated.success) {
    throw new AppError(
      'Byro response failed validation. Please try again.',
      502,
      'AI_INVALID_OUTPUT'
    );
  }

  return validated.data;
}

async function answerApplicationQuestion(user, { message, history = [], activeRoute = '/' }) {
  const systemPrompt = buildAssistantSystemPrompt(user, activeRoute);

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: message },
  ];

  const state = { suggestedGuide: null, issueDraft: null };

  for (let round = 0; round < 4; round += 1) {
    const completion = await createChatCompletion({
      messages,
      tools: ASSISTANT_TOOLS,
      tool_choice: 'auto',
      temperature: 0.2,
    });

    const choice = completion.choices?.[0];
    const assistantMsg = choice?.message;
    if (!assistantMsg) break;

    if (assistantMsg.tool_calls && assistantMsg.tool_calls.length > 0) {
      messages.push({
        role: 'assistant',
        content: assistantMsg.content || '',
        tool_calls: assistantMsg.tool_calls,
      });

      for (const tc of assistantMsg.tool_calls) {
        const result = await executeToolCall(
          user,
          tc.function?.name,
          tc.function?.arguments,
          state
        );
        messages.push({
          role: 'tool',
          tool_call_id: tc.id,
          content: JSON.stringify(result),
        });
      }
      continue;
    }

    return {
      reply: (assistantMsg.content || '').trim() || 'How can I help you with IssueFlow?',
      suggestedGuide: state.suggestedGuide,
      issueDraft: state.issueDraft,
    };
  }

  const finalCompletion = await createChatCompletion({
    messages,
    temperature: 0.2,
  });

  return {
    reply:
      (finalCompletion.choices?.[0]?.message?.content || '').trim() ||
      'How can I help you with IssueFlow?',
    suggestedGuide: state.suggestedGuide,
    issueDraft: state.issueDraft,
  };
}

async function generateIssueDraftFromRoughText(user, { projectId, roughDescription, typeHint }) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { members: true },
  });
  if (!project) throw new NotFoundError('Project not found');

  const isMember = project.members.some((m) => m.userId === user.id);
  if (user.role !== 'ADMIN' && project.ownerId !== user.id && !isMember) {
    throw new ForbiddenError('You do not have access to this project');
  }

  const systemPrompt = buildRoughDraftSystemPrompt(project);
  const userPrompt = typeHint
    ? `Preferred Issue Type: ${typeHint}\nRough Notes:\n${roughDescription}`
    : `Rough Notes:\n${roughDescription}`;

  return callStructuredJson(systemPrompt, userPrompt, draftIssueAIOutputSchema);
}

async function generateIssueSummary(user, issueId) {
  const issue = await prisma.issue.findUnique({
    where: { id: issueId },
    include: {
      project: { include: { members: true } },
      reporter: { select: { name: true } },
      assignee: { select: { name: true } },
      comments: {
        include: { author: { select: { name: true } } },
        orderBy: { createdAt: 'asc' },
      },
      activityLogs: {
        include: { actor: { select: { name: true } } },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!issue) throw new NotFoundError('Issue not found');
  const isMember = issue.project.members.some((m) => m.userId === user.id);
  if (user.role !== 'ADMIN' && issue.project.ownerId !== user.id && !isMember) {
    throw new ForbiddenError('You do not have access to this issue');
  }

  const contextPayload = {
    issueKey: issue.issueKey,
    project: `${issue.project.key} — ${issue.project.name}`,
    title: issue.title,
    description: issue.description,
    type: ISSUE_TYPE_TO_UI[issue.type] || issue.type,
    status: ISSUE_STATUS_TO_UI[issue.status] || issue.status,
    priority: ISSUE_PRIORITY_TO_UI[issue.priority] || issue.priority,
    severity: ISSUE_SEVERITY_TO_UI[issue.severity] || issue.severity,
    reporter: issue.reporter?.name,
    assignee: issue.assignee?.name || 'Unassigned',
    dueDate: issue.dueDate ? issue.dueDate.toISOString().slice(0, 10) : null,
    comments: issue.comments.map((c) => ({
      author: c.author?.name,
      body: c.body,
      createdAt: c.createdAt,
    })),
    activityLogs: issue.activityLogs.map((a) => ({
      actor: a.actor?.name,
      action: a.action,
      fieldName: a.fieldName,
      oldValue: a.oldValue,
      newValue: a.newValue,
      createdAt: a.createdAt,
    })),
  };

  return callStructuredJson(buildIssueSummaryPrompt(), contextPayload, issueSummaryOutputSchema);
}

async function generateProjectInsights(user, projectId) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      owner: { select: { name: true } },
      members: { include: { user: { select: { id: true, name: true } } } },
      issues: {
        include: { assignee: { select: { id: true, name: true } } },
      },
    },
  });

  if (!project) throw new NotFoundError('Project not found');
  const isMember = project.members.some((m) => m.userId === user.id);
  if (user.role !== 'ADMIN' && project.ownerId !== user.id && !isMember) {
    throw new ForbiddenError('You do not have access to this project');
  }

  const todayStr = getTodayAppDate();
  const totalIssues = project.issues.length;
  const resolvedIssues = project.issues.filter((i) =>
    ['RESOLVED', 'CLOSED'].includes(i.status)
  ).length;
  const unresolvedIssues = totalIssues - resolvedIssues;
  const progressPercent =
    totalIssues > 0 ? Math.round((resolvedIssues / totalIssues) * 100) : 0;
  const criticalIssues = project.issues.filter((i) => i.priority === 'CRITICAL').length;
  const overdueIssues = project.issues.filter(
    (i) =>
      i.dueDate &&
      !['RESOLVED', 'CLOSED'].includes(i.status) &&
      i.dueDate.toISOString().slice(0, 10) < todayStr
  ).length;

  const statusBreakdown = {
    Open: project.issues.filter((i) => i.status === 'OPEN').length,
    'In Progress': project.issues.filter((i) => i.status === 'IN_PROGRESS').length,
    'In Review': project.issues.filter((i) => i.status === 'IN_REVIEW').length,
    Resolved: project.issues.filter((i) => i.status === 'RESOLVED').length,
    Closed: project.issues.filter((i) => i.status === 'CLOSED').length,
  };

  const workloadMap = {};
  project.members.forEach((m) => {
    workloadMap[m.user.name] = { open: 0, resolved: 0 };
  });
  project.issues.forEach((i) => {
    const name = i.assignee?.name || 'Unassigned';
    if (!workloadMap[name]) workloadMap[name] = { open: 0, resolved: 0 };
    if (['RESOLVED', 'CLOSED'].includes(i.status)) {
      workloadMap[name].resolved += 1;
    } else {
      workloadMap[name].open += 1;
    }
  });

  const metrics = {
    projectKey: project.key,
    projectName: project.name,
    projectStatus: PROJECT_STATUS_TO_UI[project.status] || project.status,
    projectManager: project.owner?.name || 'Unassigned',
    memberCount: project.members.length,
    totalIssues,
    unresolvedIssues,
    resolvedIssues,
    progressPercent,
    criticalIssues,
    overdueIssues,
    statusBreakdown,
    teamWorkload: workloadMap,
  };

  const insights = await callStructuredJson(
    buildProjectInsightsPrompt(),
    metrics,
    projectInsightsOutputSchema
  );

  return { metrics, insights };
}

async function explainReportData(user, { projectId } = {}) {
  const accessibleWhere =
    user.role === 'ADMIN'
      ? {}
      : { OR: [{ ownerId: user.id }, { members: { some: { userId: user.id } } }] };

  const issueWhere = {
    project: accessibleWhere,
  };

  let scopeLabel = 'All Accessible Projects';
  if (projectId) {
    const proj = await prisma.project.findUnique({
      where: { id: projectId },
      include: { members: true },
    });
    if (!proj) throw new NotFoundError('Project not found');
    const isMember = proj.members.some((m) => m.userId === user.id);
    if (user.role !== 'ADMIN' && proj.ownerId !== user.id && !isMember) {
      throw new ForbiddenError('You do not have access to this project');
    }
    issueWhere.projectId = projectId;
    scopeLabel = `${proj.key} — ${proj.name}`;
  }

  const issues = await prisma.issue.findMany({
    where: issueWhere,
    include: { assignee: { select: { name: true } } },
  });

  const totalIssues = issues.length;
  const resolvedCount = issues.filter((i) =>
    ['RESOLVED', 'CLOSED'].includes(i.status)
  ).length;
  const resolutionRatePercent =
    totalIssues > 0 ? Math.round((resolvedCount / totalIssues) * 100) : 0;

  const byPriority = {
    Critical: issues.filter((i) => i.priority === 'CRITICAL').length,
    High: issues.filter((i) => i.priority === 'HIGH').length,
    Medium: issues.filter((i) => i.priority === 'MEDIUM').length,
    Low: issues.filter((i) => i.priority === 'LOW').length,
  };

  const byType = {
    Bug: issues.filter((i) => i.type === 'BUG').length,
    Feature: issues.filter((i) => i.type === 'FEATURE').length,
    Improvement: issues.filter((i) => i.type === 'IMPROVEMENT').length,
    Task: issues.filter((i) => i.type === 'TASK').length,
  };

  const byStatus = {
    Open: issues.filter((i) => i.status === 'OPEN').length,
    'In Progress': issues.filter((i) => i.status === 'IN_PROGRESS').length,
    'In Review': issues.filter((i) => i.status === 'IN_REVIEW').length,
    Resolved: issues.filter((i) => i.status === 'RESOLVED').length,
    Closed: issues.filter((i) => i.status === 'CLOSED').length,
  };

  const workload = {};
  issues.forEach((i) => {
    const name = i.assignee?.name || 'Unassigned';
    if (!workload[name]) workload[name] = { open: 0, resolved: 0 };
    if (['RESOLVED', 'CLOSED'].includes(i.status)) workload[name].resolved += 1;
    else workload[name].open += 1;
  });

  const reportSnapshot = {
    scope: scopeLabel,
    totalIssues,
    resolvedCount,
    resolutionRatePercent,
    byPriority,
    byType,
    byStatus,
    teamWorkload: workload,
  };

  const explanation = await callStructuredJson(
    buildReportExplanationPrompt(),
    reportSnapshot,
    reportExplanationOutputSchema
  );

  return { reportSnapshot, explanation };
}

function generateNavigationGuide(user, guideId) {
  return getAuthorizedGuide(guideId, user.role);
}

module.exports = {
  answerApplicationQuestion,
  generateNavigationGuide,
  generateIssueDraftFromRoughText,
  generateIssueSummary,
  generateProjectInsights,
  explainReportData,
};
