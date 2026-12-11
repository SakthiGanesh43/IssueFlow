const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const { prisma } = require('../config/prisma');
const { authenticateJWT } = require('../middleware/auth');
const {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} = require('../utils/errors');

const router = express.Router();
router.use(authenticateJWT);

const UPLOAD_ROOT = path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(UPLOAD_ROOT)) {
  fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB per file
const MAX_FILES_PER_REQUEST = 5;

const ALLOWED_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.pdf',
  '.txt',
  '.csv',
  '.json',
  '.md',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.zip',
]);

const ALLOWED_MIME_PREFIXES = [
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'text/csv',
  'text/markdown',
  'application/json',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
  'application/x-zip-compressed',
];

function isValidUuid(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

function sanitizeOriginalName(name) {
  const base = path.basename(name || 'attachment').replace(/[\r\n\0]/g, '');
  return base.slice(0, 200) || 'attachment';
}

function resolveSafePath(storedName) {
  const safeBase = path.basename(storedName);
  const fullPath = path.resolve(UPLOAD_ROOT, safeBase);
  if (!fullPath.startsWith(UPLOAD_ROOT + path.sep) && fullPath !== UPLOAD_ROOT) {
    throw new ForbiddenError('Invalid file path');
  }
  return fullPath;
}

function cleanupUploadedFiles(files) {
  if (!Array.isArray(files)) return;
  for (const f of files) {
    if (f?.path) {
      fs.promises.unlink(f.path).catch(() => {});
    }
  }
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_ROOT),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '';
    cb(null, `${crypto.randomUUID()}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES_PER_REQUEST,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext) && !ALLOWED_MIME_PREFIXES.includes(mime)) {
      return cb(
        new BadRequestError(
          `Unsupported file type (${ext || mime}). Allowed: images, PDF, TXT, CSV, JSON, MD, Office docs, ZIP.`
        )
      );
    }
    return cb(null, true);
  },
});

function handleUpload(req, res, next) {
  upload.array('files', MAX_FILES_PER_REQUEST)(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new BadRequestError('File size exceeds the 10 MB limit.'));
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
          return next(new BadRequestError('You can upload up to 5 files at a time.'));
        }
        return next(new BadRequestError(err.message));
      }
      return next(err);
    }
    return next();
  });
}

async function ensureProjectAccess(projectId, user) {
  if (!isValidUuid(projectId)) {
    throw new BadRequestError('Invalid project ID format');
  }
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { members: true },
  });
  if (!project) throw new NotFoundError('Project not found');

  const membership = project.members.find((m) => m.userId === user.id);
  if (user.role !== 'ADMIN' && !membership) {
    throw new ForbiddenError('You do not have access to this project');
  }
  return { project, membership };
}

function serializeAttachment(att) {
  return {
    id: att.id,
    projectId: att.projectId,
    issueId: att.issueId,
    uploaderId: att.uploaderId,
    uploaderName: att.uploader?.name || 'Workspace Member',
    uploaderAvatarColor: att.uploader?.avatarColor || '#5146E5',
    originalName: att.originalName,
    mimeType: att.mimeType,
    sizeBytes: att.sizeBytes,
    createdAt: att.createdAt,
  };
}

// GET /api/v1/files/project/:projectId
router.get('/project/:projectId', async (req, res, next) => {
  try {
    await ensureProjectAccess(req.params.projectId, req.user);
    const attachments = await prisma.attachment.findMany({
      where: { projectId: req.params.projectId },
      include: { uploader: { select: { id: true, name: true, avatarColor: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({
      success: true,
      data: { files: attachments.map(serializeAttachment) },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/v1/files/project/:projectId
router.post('/project/:projectId', handleUpload, async (req, res, next) => {
  try {
    await ensureProjectAccess(req.params.projectId, req.user);
    if (!req.files || req.files.length === 0) {
      return next(new BadRequestError('Select at least one file to upload.'));
    }

    const created = await Promise.all(
      req.files.map((f) =>
        prisma.attachment.create({
          data: {
            projectId: req.params.projectId,
            issueId: null,
            uploaderId: req.user.id,
            originalName: sanitizeOriginalName(f.originalname),
            storedName: f.filename,
            mimeType: f.mimetype || 'application/octet-stream',
            sizeBytes: f.size,
          },
          include: { uploader: { select: { id: true, name: true, avatarColor: true } } },
        })
      )
    );

    return res.status(201).json({
      success: true,
      data: { files: created.map(serializeAttachment) },
    });
  } catch (err) {
    cleanupUploadedFiles(req.files);
    return next(err);
  }
});

// GET /api/v1/files/issue/:issueId
router.get('/issue/:issueId', async (req, res, next) => {
  try {
    if (!isValidUuid(req.params.issueId)) {
      return next(new BadRequestError('Invalid issue ID format'));
    }
    const issue = await prisma.issue.findUnique({ where: { id: req.params.issueId } });
    if (!issue) return next(new NotFoundError('Issue not found'));

    await ensureProjectAccess(issue.projectId, req.user);

    const attachments = await prisma.attachment.findMany({
      where: { issueId: issue.id },
      include: { uploader: { select: { id: true, name: true, avatarColor: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({
      success: true,
      data: { files: attachments.map(serializeAttachment) },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/v1/files/issue/:issueId
router.post('/issue/:issueId', handleUpload, async (req, res, next) => {
  try {
    if (!isValidUuid(req.params.issueId)) {
      cleanupUploadedFiles(req.files);
      return next(new BadRequestError('Invalid issue ID format'));
    }
    const issue = await prisma.issue.findUnique({ where: { id: req.params.issueId } });
    if (!issue) {
      cleanupUploadedFiles(req.files);
      return next(new NotFoundError('Issue not found'));
    }

    await ensureProjectAccess(issue.projectId, req.user);

    if (!req.files || req.files.length === 0) {
      return next(new BadRequestError('Select at least one file to upload.'));
    }

    const created = await Promise.all(
      req.files.map((f) =>
        prisma.attachment.create({
          data: {
            projectId: issue.projectId,
            issueId: issue.id,
            uploaderId: req.user.id,
            originalName: sanitizeOriginalName(f.originalname),
            storedName: f.filename,
            mimeType: f.mimetype || 'application/octet-stream',
            sizeBytes: f.size,
          },
          include: { uploader: { select: { id: true, name: true, avatarColor: true } } },
        })
      )
    );

    return res.status(201).json({
      success: true,
      data: { files: created.map(serializeAttachment) },
    });
  } catch (err) {
    cleanupUploadedFiles(req.files);
    return next(err);
  }
});

async function getAuthorizedAttachment(fileId, user) {
  if (!isValidUuid(fileId)) {
    throw new BadRequestError('Invalid file ID format');
  }
  const att = await prisma.attachment.findUnique({
    where: { id: fileId },
    include: {
      issue: { select: { projectId: true } },
    },
  });
  if (!att) throw new NotFoundError('File not found');

  const projectId = att.projectId || att.issue?.projectId;
  if (!projectId) throw new NotFoundError('Associated project not found');

  const { membership } = await ensureProjectAccess(projectId, user);
  return { att, membership };
}

// GET /api/v1/files/:fileId/preview
router.get('/:fileId/preview', async (req, res, next) => {
  try {
    const { att } = await getAuthorizedAttachment(req.params.fileId, req.user);
    const filePath = resolveSafePath(att.storedName);
    if (!fs.existsSync(filePath)) {
      return next(new NotFoundError('File content not found on storage'));
    }

    res.setHeader('Content-Type', att.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(att.originalName)}"`
    );
    return res.sendFile(filePath);
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/files/:fileId/download
router.get('/:fileId/download', async (req, res, next) => {
  try {
    const { att } = await getAuthorizedAttachment(req.params.fileId, req.user);
    const filePath = resolveSafePath(att.storedName);
    if (!fs.existsSync(filePath)) {
      return next(new NotFoundError('File content not found on storage'));
    }

    return res.download(filePath, att.originalName);
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/v1/files/:fileId
router.delete('/:fileId', async (req, res, next) => {
  try {
    const { att, membership } = await getAuthorizedAttachment(req.params.fileId, req.user);
    const canDelete =
      req.user.role === 'ADMIN' ||
      att.uploaderId === req.user.id ||
      membership?.projectRole === 'PROJECT_MANAGER' ||
      membership?.projectRole === 'LEAD';

    if (!canDelete) {
      return next(
        new ForbiddenError('Only the uploader, Admins, or Project Managers can delete this file')
      );
    }

    await prisma.attachment.delete({ where: { id: att.id } });
    const filePath = resolveSafePath(att.storedName);
    fs.promises.unlink(filePath).catch(() => {});

    return res.json({
      success: true,
      data: { deletedId: att.id },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
