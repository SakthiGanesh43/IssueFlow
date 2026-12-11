import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Link2,
  AtSign,
  Check,
  X,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { sanitizeRichHtml, stripHtmlToText } from '../../utils/richText';

export function RichTextEditor({
  value = '',
  onChange,
  placeholder = 'Write something...',
  minHeight = 'min-h-[96px]',
  hasError = false,
  enableMentions = false,
  mentionUsers = [],
  id,
}) {
  const editorRef = useRef(null);
  const savedRangeRef = useRef(null);
  const isInternalChangeRef = useRef(false);

  const [showLinkPopover, setShowLinkPopover] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [mentionQuery, setMentionQuery] = useState(null);
  const [mentionIndex, setMentionIndex] = useState(0);

  // Keep DOM synchronized when value is reset/changed externally (e.g., form reset or AI draft applied)
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (isInternalChangeRef.current) {
      isInternalChangeRef.current = false;
      return;
    }
    const nextHtml = value || '';
    if (el.innerHTML !== nextHtml) {
      el.innerHTML = nextHtml;
    }
  }, [value]);

  const filteredMentions = useMemo(() => {
    if (!enableMentions || mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    return mentionUsers
      .filter((u) => u && u.isActive !== false)
      .filter(
        (u) =>
          !q ||
          u.name.toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [enableMentions, mentionQuery, mentionUsers]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    isInternalChangeRef.current = true;
    const raw = el.innerHTML;
    const plain = stripHtmlToText(raw);
    onChange(plain ? sanitizeRichHtml(raw) : '');
  };

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (savedRangeRef.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const execFormat = (command, arg = null) => {
    restoreSelection();
    document.execCommand(command, false, arg);
    emitChange();
  };

  const detectMentionTrigger = () => {
    if (!enableMentions) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !sel.isCollapsed) {
      setMentionQuery(null);
      return;
    }
    const range = sel.getRangeAt(0);
    const node = range.startContainer;
    if (node.nodeType !== Node.TEXT_NODE) {
      setMentionQuery(null);
      return;
    }
    const textBeforeCaret = (node.textContent || '').slice(0, range.startOffset);
    const match = textBeforeCaret.match(/(?:^|\s)@([a-zA-Z0-9._-]{0,30})$/);
    if (match) {
      savedRangeRef.current = range.cloneRange();
      setMentionQuery(match[1]);
      setMentionIndex(0);
    } else {
      setMentionQuery(null);
    }
  };

  const insertMention = (user) => {
    const el = editorRef.current;
    if (!el) return;
    restoreSelection();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    const node = range.startContainer;

    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent || '';
      const before = text.slice(0, range.startOffset);
      const match = before.match(/(?:^|\s)@([a-zA-Z0-9._-]{0,30})$/);
      if (match) {
        const atPos = before.lastIndexOf('@');
        range.setStart(node, atPos);
        range.deleteContents();
      }
    }

    const chip = document.createElement('span');
    chip.className = 'mention-chip';
    chip.setAttribute('contenteditable', 'false');
    chip.setAttribute('data-mention-id', user.id);
    chip.setAttribute('data-mention-name', user.name);
    chip.textContent = `@${user.name}`;

    const space = document.createTextNode('\u00A0');
    range.insertNode(space);
    range.insertNode(chip);

    range.setStartAfter(space);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);

    setMentionQuery(null);
    emitChange();
  };

  const handleInsertLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      setShowLinkPopover(false);
      return;
    }
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    restoreSelection();
    const sel = window.getSelection();
    if (sel && sel.isCollapsed) {
      const a = document.createElement('a');
      a.href = normalized;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = trimmed;
      const range = sel.getRangeAt(0);
      range.insertNode(a);
      range.setStartAfter(a);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } else {
      document.execCommand('createLink', false, normalized);
    }
    setLinkUrl('');
    setShowLinkPopover(false);
    emitChange();
  };

  const handleKeyDown = (e) => {
    if (mentionQuery !== null && filteredMentions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMentionIndex((i) => (i + 1) % filteredMentions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMentionIndex((i) => (i - 1 + filteredMentions.length) % filteredMentions.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        insertMention(filteredMentions[mentionIndex]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setMentionQuery(null);
        return;
      }
    }
  };

  const isEmpty = !stripHtmlToText(value);

  return (
    <div
      className={`relative rounded-lg border bg-white transition dark:bg-slate-800 ${
        hasError
          ? 'border-[#F97373] focus-within:border-[#F97373]'
          : 'border-slate-200 focus-within:border-[#5146E5] dark:border-slate-700 dark:focus-within:border-indigo-400'
      }`}
    >
      {/* Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-100 bg-[#F7F8FC]/80 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900/60">
        {[
          { icon: Bold, label: 'Bold', cmd: 'bold' },
          { icon: Italic, label: 'Italic', cmd: 'italic' },
          { icon: Underline, label: 'Underline', cmd: 'underline' },
          { icon: List, label: 'Bullet list', cmd: 'insertUnorderedList' },
          { icon: ListOrdered, label: 'Numbered list', cmd: 'insertOrderedList' },
        ].map(({ icon: Icon, label, cmd }) => (
          <button
            key={cmd}
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
              execFormat(cmd);
            }}
            title={label}
            aria-label={label}
            className="rounded-md p-1.5 text-[#72788C] transition hover:bg-slate-200/70 hover:text-[#20243A] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
          >
            <Icon className="h-3.5 w-3.5" />
          </button>
        ))}

        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            saveSelection();
            setShowLinkPopover((s) => !s);
          }}
          title="Insert link"
          aria-label="Insert link"
          className={`rounded-md p-1.5 transition ${
            showLinkPopover
              ? 'bg-indigo-100 text-[#5146E5] dark:bg-indigo-500/20 dark:text-indigo-300'
              : 'text-[#72788C] hover:bg-slate-200/70 hover:text-[#20243A] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100'
          }`}
        >
          <Link2 className="h-3.5 w-3.5" />
        </button>

        {enableMentions && (
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              restoreSelection();
              document.execCommand('insertText', false, '@');
              detectMentionTrigger();
              emitChange();
            }}
            title="Mention a teammate (@)"
            aria-label="Mention a teammate"
            className="rounded-md p-1.5 text-[#72788C] transition hover:bg-slate-200/70 hover:text-[#5146E5] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-indigo-300"
          >
            <AtSign className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Inline Link Popover */}
      {showLinkPopover && (
        <div className="animate-dropdown-in flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-900">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleInsertLink();
              }
            }}
            placeholder="https://example.com"
            className="h-7 flex-1 rounded border border-slate-200 bg-white px-2 text-xs text-[#20243A] focus:border-[#5146E5] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={handleInsertLink}
            aria-label="Apply link"
            className="inline-flex h-7 items-center gap-1 rounded bg-[#5146E5] px-2.5 text-xs font-semibold text-white hover:bg-[#4338CA]"
          >
            <Check className="h-3 w-3" />
            Add
          </button>
          <button
            type="button"
            onClick={() => {
              setShowLinkPopover(false);
              setLinkUrl('');
            }}
            aria-label="Cancel link"
            className="rounded p-1 text-[#72788C] hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Editable Content Area */}
      <div className="relative">
        {isEmpty && (
          <div className="pointer-events-none absolute left-3 top-2.5 select-none text-sm text-[#72788C]/75 dark:text-slate-400/75">
            {placeholder}
          </div>
        )}
        <div
          id={id}
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={() => {
            emitChange();
            detectMentionTrigger();
          }}
          onKeyUp={detectMentionTrigger}
          onKeyDown={handleKeyDown}
          onBlur={saveSelection}
          className={`rich-text-content ${minHeight} max-h-60 overflow-y-auto px-3 py-2.5 text-sm text-[#20243A] focus:outline-none dark:text-slate-100`}
        />
      </div>

      {/* @Mention Suggestions Dropdown */}
      {enableMentions && mentionQuery !== null && filteredMentions.length > 0 && (
        <div className="animate-dropdown-in absolute left-2 z-50 mt-1 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="border-b border-slate-100 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#72788C] dark:border-slate-800 dark:text-slate-400">
            Mention Member
          </div>
          <div className="max-h-48 overflow-y-auto p-1">
            {filteredMentions.map((u, idx) => (
              <button
                key={u.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  insertMention(u);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                  idx === mentionIndex
                    ? 'bg-indigo-50 text-[#5146E5] dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'text-[#20243A] hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <Avatar user={u} size="xs" className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{u.name}</p>
                  <p className="truncate text-[10px] text-[#72788C] dark:text-slate-400">
                    {u.role}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
