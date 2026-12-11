import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload,
  FileText,
  Image as ImageIcon,
  File as FileIcon,
  Download,
  Eye,
  Trash2,
  Search,
  X,
  AlertCircle,
  FileUp,
  FolderCheck,
} from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { InlineTransferBanner } from '../common/InlineTransferBanner';
import { Modal } from '../common/Modal';
import { formatRelativeTime } from '../../utils/formatters';

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileIcon(mimeType = '') {
  if (mimeType.startsWith('image/')) return ImageIcon;
  if (mimeType.includes('pdf') || mimeType.startsWith('text/')) return FileText;
  return FileIcon;
}

function isPreviewable(mimeType = '', name = '') {
  const lower = (mimeType || '').toLowerCase();
  const ext = (name || '').split('.').pop()?.toLowerCase() || '';
  return (
    lower.startsWith('image/') ||
    lower === 'application/pdf' ||
    lower.startsWith('text/') ||
    lower === 'application/json' ||
    ['txt', 'csv', 'json', 'md', 'pdf', 'png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)
  );
}

export function AttachmentsPanel({
  entityType, // 'project' | 'issue'
  entityId,
  projectMembershipRole = null,
  compact = false,
}) {
  const { currentUser, addToast } = useApp();
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [transferStatus, setTransferStatus] = useState('idle'); // 'idle' | 'transferring' | 'success' | 'error'
  const [transferError, setTransferError] = useState('');
  const [transferItems, setTransferItems] = useState([]);
  const [lastFailedFiles, setLastFailedFiles] = useState([]);
  const [search, setSearch] = useState('');

  const [previewTarget, setPreviewTarget] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewText, setPreviewText] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const inputRef = useRef(null);

  const fetchFiles = useCallback(async () => {
    if (!entityId) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/files/${entityType}/${entityId}`);
      setFiles(Array.isArray(res?.files) ? res.files : []);
    } catch (err) {
      setError(err?.message || 'Failed to load files.');
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId]);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Auto-dismiss successful upload banner after 2 seconds; keep errors visible until manually closed
  useEffect(() => {
    if (transferStatus !== 'success') return undefined;
    const timer = setTimeout(() => {
      setTransferStatus('idle');
      setTransferItems([]);
    }, 2000);
    return () => clearTimeout(timer);
  }, [transferStatus]);

  const runUpload = async (selected) => {
    if (uploading || selected.length === 0) return;

    const formData = new FormData();
    selected.forEach((f) => formData.append('files', f));

    setUploading(true);
    setUploadProgress(10);
    setError('');
    setTransferError('');
    setTransferStatus('transferring');
    setTransferItems(selected.map((f) => ({ name: f.name, status: 'uploading' })));
    const startedAt = Date.now();

    try {
      const res = await api.post(`/files/${entityType}/${entityId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
          }
        },
      });
      const elapsed = Date.now() - startedAt;
      if (elapsed < 1200) {
        await new Promise((resolve) => setTimeout(resolve, 1200 - elapsed));
      }
      const uploaded = Array.isArray(res?.files) ? res.files : [];
      setFiles((prev) => [...uploaded, ...prev]);
      setTransferItems(selected.map((f) => ({ name: f.name, status: 'done' })));
      setLastFailedFiles([]);
      setTransferStatus('success');
      addToast(
        uploaded.length === 1
          ? `Uploaded ${uploaded[0].originalName}`
          : `Uploaded ${uploaded.length} files`
      );
    } catch (err) {
      const elapsed = Date.now() - startedAt;
      if (elapsed < 1200) {
        await new Promise((resolve) => setTimeout(resolve, 1200 - elapsed));
      }
      const msg = err?.message || 'File upload failed.';
      setError(msg);
      setTransferError(msg);
      setTransferItems(selected.map((f) => ({ name: f.name, status: 'error' })));
      setLastFailedFiles(selected);
      setTransferStatus('error');
      addToast(msg, 'error');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    if (e.target) e.target.value = '';
    if (selected.length === 0) return;
    runUpload(selected);
  };

  const handleDownload = async (file) => {
    try {
      const blob = await api.get(`/files/${file.id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.originalName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      addToast(err?.message || 'Failed to download file', 'error');
    }
  };

  const handlePreview = async (file) => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl('');
    }
    setPreviewText('');
    setPreviewTarget(file);
    setPreviewLoading(true);
    try {
      const blob = await api.get(`/files/${file.id}/preview`, { responseType: 'blob' });
      const mime = (file.mimeType || '').toLowerCase();
      if (mime.startsWith('text/') || mime === 'application/json') {
        const text = await blob.text();
        setPreviewText(text);
      } else {
        setPreviewUrl(URL.createObjectURL(blob));
      }
    } catch (err) {
      addToast(err?.message || 'Preview failed', 'error');
      setPreviewTarget(null);
    } finally {
      setPreviewLoading(false);
    }
  };

  const closePreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setPreviewText('');
    setPreviewTarget(null);
  };

  const canDeleteFile = (file) =>
    currentUser?.role === 'Admin' ||
    file.uploaderId === currentUser?.id ||
    projectMembershipRole === 'Project Manager' ||
    projectMembershipRole === 'Lead';

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return files;
    return files.filter(
      (f) =>
        f.originalName.toLowerCase().includes(q) ||
        (f.uploaderName || '').toLowerCase().includes(q)
    );
  }, [files, search]);

  return (
    <div
      className={
        compact
          ? 'space-y-3'
          : 'space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900'
      }
    >
      {/* Header & Upload Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#20243A] dark:text-slate-100">
            {entityType === 'project' ? 'Project Files' : 'Attachments'} ({files.length})
          </h3>
          <p className="text-xs text-[#72788C] dark:text-slate-400">
            Supports images, PDF, text, CSV, Office docs, and ZIP up to 10 MB per file.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            multiple
            onChange={handleFileSelect}
            className="hidden"
            aria-label="Select files to upload"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#5146E5] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#4338CA] disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" />
            {uploading ? `Uploading ${uploadProgress}%` : 'Upload Files'}
          </button>
        </div>
      </div>

      <InlineTransferBanner
        status={transferStatus}
        sourceLabel="Files"
        targetLabel={entityType === 'project' ? 'Project' : 'Issue'}
        SourceIcon={FileUp}
        TargetIcon={FolderCheck}
        transferringText="Transferring attachments..."
        successText="Files uploaded successfully!"
        errorText="File upload failed!"
        errorMessage={transferError}
        progress={uploading ? uploadProgress : null}
        items={transferItems}
        onRetry={lastFailedFiles.length > 0 ? () => runUpload(lastFailedFiles) : undefined}
        onDismiss={() => setTransferStatus('idle')}
      />

      {error && transferStatus === 'idle' && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!compact && files.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#72788C] dark:text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search files by name or uploader..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-[#F7F8FC] pl-8 pr-8 text-xs text-[#20243A] placeholder-[#72788C] focus:border-[#5146E5] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear file search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#72788C] hover:text-[#20243A] dark:text-slate-400 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70"
            />
          ))}
        </div>
      ) : filteredFiles.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-[#F7F8FC]/60 px-4 py-8 text-center dark:border-slate-700 dark:bg-slate-800/30">
          <FileText className="mx-auto h-6 w-6 text-slate-400 dark:text-slate-500" />
          <p className="mt-2 text-xs font-medium text-[#20243A] dark:text-slate-200">
            {files.length === 0 ? 'No files uploaded yet' : 'No matching files found'}
          </p>
          <p className="mt-0.5 text-[11px] text-[#72788C] dark:text-slate-400">
            Upload documents, screenshots, or logs to share with your team.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {filteredFiles.map((file) => {
            const Icon = getFileIcon(file.mimeType);
            const canPreview = isPreviewable(file.mimeType, file.originalName);
            return (
              <div
                key={file.id}
                className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[#5146E5] dark:bg-indigo-500/15 dark:text-indigo-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      title={file.originalName}
                      className="truncate text-xs font-semibold text-[#20243A] dark:text-slate-100"
                    >
                      {file.originalName}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[#72788C] dark:text-slate-400">
                      {formatFileSize(file.sizeBytes)} • {file.mimeType.split('/').pop()} •{' '}
                      {file.uploaderName} • {formatRelativeTime(file.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {canPreview && (
                    <button
                      type="button"
                      onClick={() => handlePreview(file)}
                      title="Preview file"
                      aria-label={`Preview ${file.originalName}`}
                      className="rounded-lg p-1.5 text-[#72788C] transition hover:bg-indigo-50 hover:text-[#5146E5] dark:text-slate-400 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDownload(file)}
                    title="Download file"
                    aria-label={`Download ${file.originalName}`}
                    className="rounded-lg p-1.5 text-[#72788C] transition hover:bg-slate-100 hover:text-[#20243A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  {canDeleteFile(file) && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(file)}
                      title="Delete file"
                      aria-label={`Delete ${file.originalName}`}
                      className="rounded-lg p-1.5 text-[#72788C] transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      <Modal
        isOpen={Boolean(previewTarget)}
        onClose={closePreview}
        title={previewTarget?.originalName || 'File Preview'}
        subtitle={previewTarget ? `${formatFileSize(previewTarget.sizeBytes)} • ${previewTarget.mimeType}` : ''}
        maxWidth="max-w-3xl"
      >
        {previewLoading ? (
          <div className="flex h-64 items-center justify-center text-xs text-[#72788C] dark:text-slate-400">
            Loading preview...
          </div>
        ) : previewText ? (
          <pre className="max-h-[60vh] overflow-auto rounded-lg border border-slate-200 bg-[#F7F8FC] p-4 text-xs text-[#20243A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
            {previewText}
          </pre>
        ) : previewUrl && previewTarget?.mimeType?.startsWith('image/') ? (
          <div className="flex max-h-[65vh] items-center justify-center overflow-auto rounded-lg bg-slate-100 p-2 dark:bg-slate-800">
            <img
              src={previewUrl}
              alt={previewTarget.originalName}
              className="max-h-[60vh] rounded object-contain"
            />
          </div>
        ) : previewUrl && previewTarget?.mimeType === 'application/pdf' ? (
          <iframe
            src={previewUrl}
            title={previewTarget.originalName}
            className="h-[65vh] w-full rounded-lg border border-slate-200 dark:border-slate-700"
          />
        ) : (
          <p className="py-8 text-center text-xs text-[#72788C] dark:text-slate-400">
            Preview is not available for this file type. Use Download to open it locally.
          </p>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await api.delete(`/files/${deleteTarget.id}`);
            setFiles((prev) => prev.filter((f) => f.id !== deleteTarget.id));
            addToast(`Deleted ${deleteTarget.originalName}`, 'info');
          } catch (err) {
            addToast(err?.message || 'Failed to delete file', 'error');
          } finally {
            setDeleteTarget(null);
          }
        }}
        title="Delete File"
        message={`Are you sure you want to delete "${deleteTarget?.originalName}"? This cannot be undone.`}
        confirmLabel="Delete File"
        variant="danger"
      />
    </div>
  );
}
