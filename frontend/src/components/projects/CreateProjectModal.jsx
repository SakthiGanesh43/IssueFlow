import { useMemo, useState } from 'react';
import { Modal } from '../common/Modal';
import { SearchableSelect } from '../common/SearchableSelect';
import { Avatar } from '../common/Avatar';
import { PendingFilesPicker } from '../files/PendingFilesPicker';
import { RichTextEditor } from '../common/RichTextEditor';
import { stripHtmlToText } from '../../utils/richText';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';

export function CreateProjectModal() {
  const { isCreateProjectOpen, setIsCreateProjectOpen, createProject, projects, users, addToast } =
    useApp();

  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('Active');
  const [managerId, setManagerId] = useState('');
  const [pendingFiles, setPendingFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [transferStatus, setTransferStatus] = useState('idle');
  const [transferError, setTransferError] = useState('');
  const [createdProjectId, setCreatedProjectId] = useState(null);
  const [errors, setErrors] = useState({});

  const managerOptions = useMemo(
    () =>
      users
        .filter((u) => u.isActive && (u.role === 'Project Manager' || u.role === 'Admin'))
        .map((u) => ({
          value: u.id,
          label: u.name,
          sublabel: `${u.role} • ${u.email}`,
          keywords: `${u.name} ${u.email} ${u.role}`,
          user: u,
        })),
    [users]
  );

  const resetAndClose = () => {
    if (submitting || uploadingFiles) return;
    setName('');
    setKey('');
    setDescription('');
    setStatus('Active');
    setManagerId('');
    setPendingFiles([]);
    setCreatedProjectId(null);
    setUploadProgress(0);
    setTransferStatus('idle');
    setTransferError('');
    setErrors({});
    setIsCreateProjectOpen(false);
  };

  const handleNameChange = (val) => {
    setName(val);
    if (!key) {
      const auto = val
        .replace(/[^a-zA-Z\s]/g, '')
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 4);
      if (auto.length >= 2) setKey(auto);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || uploadingFiles) return;

    const nextErrors = {};
    if (name.trim().length < 3) {
      nextErrors.name = 'Project name must be at least 3 characters.';
    }
    const cleanKey = key.trim().toUpperCase();
    if (!/^[A-Z0-9]{2,8}$/.test(cleanKey)) {
      nextErrors.key = 'Key must be 2–8 uppercase letters or numbers (e.g. CORE).';
    } else if (!createdProjectId && projects.some((p) => p.key === cleanKey)) {
      nextErrors.key = `Project key "${cleanKey}" is already in use.`;
    }
    if (!managerId) {
      nextErrors.managerId = 'Please assign a Project Manager.';
    }
    if (stripHtmlToText(description).length < 10) {
      nextErrors.description = 'Please provide a brief project description (10+ characters).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      let targetProjectId = createdProjectId;
      if (!targetProjectId) {
        const created = await createProject({
          name,
          key: cleanKey,
          description,
          status,
          managerId,
        });
        targetProjectId = created.id;
        setCreatedProjectId(targetProjectId);
      }

      if (pendingFiles.length > 0 && targetProjectId) {
        setUploadingFiles(true);
        setUploadProgress(15);
        setTransferStatus('transferring');
        setTransferError('');
        const startedAt = Date.now();
        const formData = new FormData();
        pendingFiles.forEach((f) => formData.append('files', f));
        await api.post(`/files/project/${targetProjectId}`, formData, {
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
        setTransferStatus('success');
        addToast(`Uploaded ${pendingFiles.length} project file(s)`);
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }

      setSubmitting(false);
      setUploadingFiles(false);
      setCreatedProjectId(null);
      setPendingFiles([]);
      setTransferStatus('idle');
      setTransferError('');
      setName('');
      setKey('');
      setDescription('');
      setStatus('Active');
      setManagerId('');
      setErrors({});
      setIsCreateProjectOpen(false);
    } catch (err) {
      if (createdProjectId) {
        const msg =
          err?.message ||
          'Project created, but file upload failed. Remove or retry files without recreating the project.';
        setTransferStatus('error');
        setTransferError(msg);
        addToast(msg, 'error');
      }
    } finally {
      setSubmitting(false);
      setUploadingFiles(false);
    }
  };

  return (
    <Modal
      isOpen={isCreateProjectOpen}
      onClose={resetAndClose}
      title="Create New Project"
      subtitle="Set up a workspace project and assign it to a Project Manager."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
              Project Name <span className="text-[#F97373]">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Website Redesign"
              className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#20243A] focus:outline-none dark:bg-slate-800 dark:text-slate-100 ${
                errors.name
                  ? 'border-[#F97373]'
                  : 'border-slate-200 focus:border-[#5146E5] dark:border-slate-700 dark:focus:border-indigo-400'
              }`}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">{errors.name}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#20243A] dark:text-slate-200">
              Key <span className="text-[#F97373]">*</span>
            </label>
            <input
              type="text"
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              placeholder="SDK"
              maxLength={8}
              className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 font-mono text-sm uppercase text-[#20243A] focus:outline-none dark:bg-slate-800 dark:text-slate-100 ${
                errors.key
                  ? 'border-[#F97373]'
                  : 'border-slate-200 focus:border-[#5146E5] dark:border-slate-700 dark:focus:border-indigo-400'
              }`}
            />
            {errors.key && (
              <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">{errors.key}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#20243A] dark:text-slate-200">
              Assign Project Manager <span className="text-[#F97373]">*</span>
            </label>
            <SearchableSelect
              options={managerOptions}
              value={managerId}
              onChange={setManagerId}
              placeholder="Select a Project Manager..."
              searchPlaceholder="Search Project Managers..."
              emptyMessage="No matching Project Manager found."
              clearable
              renderOption={(opt) => (
                <div className="flex items-center gap-2.5">
                  <Avatar user={opt.user} size="xs" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{opt.label}</p>
                    <p className="truncate text-[11px] text-[#72788C] dark:text-slate-400">
                      {opt.sublabel}
                    </p>
                  </div>
                </div>
              )}
            />
            {errors.managerId && (
              <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">{errors.managerId}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#20243A] dark:text-slate-200">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-[40px] w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="Active">Active</option>
              <option value="On Hold">On Hold</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#20243A] dark:text-slate-200">
            Description <span className="text-[#F97373]">*</span>
          </label>
          <RichTextEditor
            value={description}
            onChange={(val) => {
              setDescription(val);
              if (errors.description) setErrors((prev) => ({ ...prev, description: undefined }));
            }}
            placeholder="Describe the issue or requirement..."
            minHeight="min-h-[96px]"
            hasError={Boolean(errors.description)}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-[#E11D48] dark:text-rose-400">{errors.description}</p>
          )}
        </div>

        <PendingFilesPicker
          files={pendingFiles}
          onChange={setPendingFiles}
          uploading={uploadingFiles}
          progress={uploadProgress}
          transferStatus={transferStatus}
          transferError={transferError}
          targetLabel="Project"
          onRetry={handleSubmit}
          label="Project Files (optional)"
        />

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            disabled={submitting || uploadingFiles}
            onClick={resetAndClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-[#72788C] hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || uploadingFiles}
            className="rounded-lg bg-[#5146E5] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#4338CA] disabled:opacity-60"
          >
            {uploadingFiles
              ? 'Uploading Files...'
              : submitting
                ? 'Creating...'
                : createdProjectId
                  ? 'Retry File Upload'
                  : 'Create Project'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
