const express = require('express');
const rateLimit = require('express-rate-limit');
const { authenticateJWT } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');
const {
  aiChatRequestSchema,
  draftIssueRequestSchema,
  explainReportRequestSchema,
} = require('../ai/aiSchemas');
const {
  answerApplicationQuestion,
  generateNavigationGuide,
  generateIssueDraftFromRoughText,
  generateIssueSummary,
  generateProjectInsights,
  explainReportData,
} = require('../ai/aiService');
const { NotFoundError } = require('../utils/errors');

const router = express.Router();

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many AI requests. Please wait a few minutes before trying again.',
      details: [],
    },
  },
});

router.use(authenticateJWT, aiLimiter);

// POST /api/v1/ai/chat
router.post('/chat', validateRequest(aiChatRequestSchema), async (req, res, next) => {
  try {
    const result = await answerApplicationQuestion(req.user, req.validatedBody);
    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/ai/draft-issue
router.post('/draft-issue', validateRequest(draftIssueRequestSchema), async (req, res, next) => {
  try {
    const draft = await generateIssueDraftFromRoughText(req.user, req.validatedBody);
    res.json({
      success: true,
      data: { draft },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/ai/issues/:id/summary
router.post('/issues/:id/summary', async (req, res, next) => {
  try {
    const summary = await generateIssueSummary(req.user, req.params.id);
    res.json({
      success: true,
      data: { summary },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/ai/projects/:id/insights
router.post('/projects/:id/insights', async (req, res, next) => {
  try {
    const result = await generateProjectInsights(req.user, req.params.id);
    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/ai/reports/explain
router.post(
  '/reports/explain',
  validateRequest(explainReportRequestSchema),
  async (req, res, next) => {
    try {
      const result = await explainReportData(req.user, req.validatedBody);
      res.json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/ai/guides/:guideId
router.get('/guides/:guideId', (req, res, next) => {
  const guide = generateNavigationGuide(req.user, req.params.guideId);
  if (!guide) {
    return next(new NotFoundError('Navigation guide not found or not available for your role'));
  }
  return res.json({
    success: true,
    data: { guide },
  });
});

module.exports = router;
