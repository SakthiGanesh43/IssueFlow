import { useRef } from 'react';
import { Paperclip, X, FileText, FileUp, FolderCheck } from 'lucide-react';
import { formatFileSize } from './AttachmentsPanel';
import { InlineTransferBanner } from '../common/InlineTransferBanner';

export function PendingFilesPicker({
  files = [],
  onChange,
  uploading = false,
  progress = 0,
  transferStatus = 'idle',
  transferError = '',
  targetLabel = 'Workspace',
  onRetry,
  label = 'Attachments (optional)',
}) {
  const inputRef = useRef(null);

  const handleSelect = (e) => {
    const picked = Array.from(e.target.files || []);
    if (e.target) e.target.value = '';
    if (picked.length === 0) return;

    const merged = [...files];
    for (const f of picked) {
      if (merged.length >= 5) break;
      const exists = merged.some(
        (existing) => existing.name === f.name && existing.size === f.size
      );
      if (!exists) merged.push(f);
    }
    onChange(merged);
  };

  const removeAt = (idx) => {
    onChange(files.filter((_, i) => i !== idx));
  };

  const transferItems = files.map((f) => ({
    name: f.name,
    status:
      transferStatus === 'success'
        ? 'done'
        : transferStatus === 'error'
          ? 'error'
          : 'uploading',
  }));

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-[#20243A] dark:text-slate-200">{label}</span>
        <input
          ref={inputRef}
          type="file"
          multiple
          onChange={handleSelect}
          className="hidden"
          aria-label="Choose attachments"
        />
        <button
          type="button"
          disabled={uploading || files.length >= 5}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#20243A] transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <Paperclip className="h-3.5 w-3.5 text-[#5146E5] dark:text-indigo-400" />
          Add Files ({files.length}/5)
        </button>
      </div>

      {transferStatus !== 'idle' && (
        <InlineTransferBanner
          status={transferStatus}
          sourceLabel="Files"
          targetLabel={targetLabel}
          SourceIcon={FileUp}
          TargetIcon={FolderCheck}
          transferringText="Uploading attachments..."
          successText="Attachments uploaded successfully!"
          errorText="Attachment upload failed!"
          errorMessage={transferError}
          progress={uploading ? progress : null}
          items={transferItems}
          onRetry={onRetry}
        />
      )}

      {files.length > 0 && (
        <div className="space-y-1.5 rounded-lg border border-slate-200 bg-[#F7F8FC] p-2.5 dark:border-slate-700 dark:bg-slate-800/60">
          {files.map((file, idx) => (
            <div
              key={`${file.name}-${file.size}`}
              className="flex items-center justify-between gap-2 rounded-md bg-white px-2.5 py-1.5 text-xs dark:bg-slate-900"
            >
              <div className="flex min-w-0 items-center gap-2">
                <FileText className="h-3.5 w-3.5 shrink-0 text-[#5146E5] dark:text-indigo-400" />
                <span className="truncate font-medium text-[#20243A] dark:text-slate-100">
                  {file.name}
                </span>
                <span className="shrink-0 text-[11px] text-[#72788C] dark:text-slate-400">
                  ({formatFileSize(file.size)})
                </span>
              </div>
              {!uploading && (
                <button
                  type="button"
                  onClick={() => removeAt(idx)}
                  aria-label={`Remove ${file.name}`}
                  className="rounded p-0.5 text-[#72788C] hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
