import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Sparkles,
  X,
  Send,
  Trash2,
  Compass,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { GuidedTourOverlay } from './GuidedTourOverlay';
import { ChatMarkdown } from './ChatMarkdown';
import { IssueDraftCard } from './IssueDraftCard';

const STARTER_PROMPTS = [
  'How many projects am I assigned to?',
  'How many overdue issues do I have?',
  'How can I create an issue?',
  'Log a bug in CORE: login button freezes on Safari',
];

const AFFIRMATIVE_REGEX = /^(yes|yeah|yep|sure|ok|okay|please|guide me|start|yes please)[!.]*$/i;
const NEGATIVE_REGEX = /^(no|nope|no thanks|skip|cancel|not now)[!.]*$/i;

export function AIAssistantWidget() {
  const {
    currentUser,
    addToast,
    selectedIssueId,
    setSelectedIssueId,
    isCreateIssueOpen,
    isCreateProjectOpen,
  } = useApp();
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [restoreAfterGuide, setRestoreAfterGuide] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeGuide, setActiveGuide] = useState(null);

  const messagesEndRef = useRef(null);
  const prevPathRef = useRef(location.pathname);

  // Smooth open/close transition for chatbot panel
  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setIsClosing(false);
      return undefined;
    }
    if (shouldRender) {
      setIsClosing(true);
      const timer = setTimeout(() => {
        setShouldRender(false);
        setIsClosing(false);
      }, 170);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isOpen, shouldRender]);

  // Automatically close chatbot on route navigation (preserving conversation history)
  useEffect(() => {
    if (prevPathRef.current !== location.pathname) {
      prevPathRef.current = location.pathname;
      if (isOpen && !activeGuide) {
        setIsOpen(false);
      }
    }
  }, [location.pathname, isOpen, activeGuide]);

  // Close chatbot when major unrelated workflows open (Create Issue, Create Project, Issue Details)
  useEffect(() => {
    if ((isCreateIssueOpen || isCreateProjectOpen || selectedIssueId) && isOpen && !activeGuide) {
      setIsOpen(false);
    }
  }, [isCreateIssueOpen, isCreateProjectOpen, selectedIssueId, isOpen, activeGuide]);

  useEffect(() => {
    if (isOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  const handleStartGuide = async (msgId, guideId) => {
    try {
      const res = await api.get(`/ai/guides/${guideId}`);
      if (res.guide) {
        setMessages((prev) =>
          prev.map((m) => (m.id === msgId ? { ...m, guideDismissed: true } : m))
        );
        // Minimize chatbot so it never covers highlighted UI elements
        setRestoreAfterGuide(true);
        setIsOpen(false);
        setActiveGuide(res.guide);
      }
    } catch (err) {
      addToast(err.message || 'Could not load visual guide', 'error');
    }
  };

  const handleCloseGuide = () => {
    setActiveGuide(null);
    if (restoreAfterGuide) {
      setIsOpen(true);
      setRestoreAfterGuide(false);
    }
  };

  const handleDismissGuidePrompt = (msgId) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, guideDismissed: true } : m))
    );
  };

  const handleDraftCreated = (msgId, createdIssue) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              issueDraft: null,
              createdIssue,
            }
          : m
      )
    );
  };

  const handleDraftCancelled = (msgId) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              issueDraft: null,
              draftCancelled: true,
            }
          : m
      )
    );
  };

  const sendMessage = async (textOverride = null) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const lastAssistantWithGuide = [...messages]
      .reverse()
      .find((m) => m.role === 'assistant' && m.suggestedGuide && !m.guideDismissed);

    if (lastAssistantWithGuide && AFFIRMATIVE_REGEX.test(text)) {
      if (!textOverride) setInput('');
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: 'user', content: text },
        {
          id: `a-${Date.now() + 1}`,
          role: 'assistant',
          content: `Starting the interactive guide for **${lastAssistantWithGuide.suggestedGuide.title}** now.`,
        },
      ]);
      await handleStartGuide(
        lastAssistantWithGuide.id,
        lastAssistantWithGuide.suggestedGuide.id
      );
      return;
    }

    if (lastAssistantWithGuide && NEGATIVE_REGEX.test(text)) {
      if (!textOverride) setInput('');
      handleDismissGuidePrompt(lastAssistantWithGuide.id);
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: 'user', content: text },
        {
          id: `a-${Date.now() + 1}`,
          role: 'assistant',
          content: 'No problem! Let me know if you have any other questions.',
        },
      ]);
      return;
    }

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
    };

    const historyPayload = messages.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput('');
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/ai/chat', {
        message: text,
        history: historyPayload,
        activeRoute: location.pathname,
      });

      const assistantMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        suggestedGuide: res.suggestedGuide || null,
        issueDraft: res.issueDraft || null,
        createdIssue: null,
        draftCancelled: false,
        guideDismissed: false,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(err.message || 'Byro could not process your request right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Launcher Button (hidden while visual guide is active) */}
      {!isOpen && !activeGuide && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Byro AI Assistant"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#5146E5] px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:scale-[1.02] hover:bg-[#4338CA]"
        >
          <Sparkles className="h-4 w-4 text-teal-300" />
          <span>Ask Byro</span>
        </button>
      )}

      {/* Floating Chat Panel */}
      {shouldRender && (
        <div
          className={`fixed bottom-5 right-5 z-40 flex h-[560px] max-h-[84vh] w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:w-[415px] ${
            isClosing ? 'animate-modal-out' : 'animate-modal-in'
          }`}
          role="dialog"
          aria-label="Byro AI Assistant"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 bg-[#5146E5] px-4 py-3 text-white dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
                <Sparkles className="h-4 w-4 text-teal-300" />
              </div>
              <div>
                <h2 className="text-sm font-bold leading-tight">Byro</h2>
                <p className="text-[11px] text-indigo-100">
                  IssueFlow Assistant • {currentUser?.name} ({currentUser?.role})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setError('');
                  }}
                  title="Clear conversation"
                  aria-label="Clear conversation"
                  className="rounded-lg p-1.5 text-indigo-100 hover:bg-white/15 hover:text-white"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Byro"
                className="rounded-lg p-1.5 text-indigo-100 hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Animated Background Messages Area */}
          <div className="byro-chat-bg flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 ? (
              <div className="space-y-4 py-2 animate-byro-msg">
                <div className="rounded-xl border border-slate-200 bg-white/95 p-3.5 text-xs leading-relaxed text-[#20243A] shadow-2xs dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-200">
                  Hi <strong>{currentUser?.name.split(' ')[0]}</strong>, I&apos;m{' '}
                  <strong>Byro</strong>! Ask me about your projects, overdue or pending issues,
                  create an issue in chat from rough notes, or ask for a step-by-step visual guide.
                </div>

                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#72788C] dark:text-slate-400">
                    Try asking Byro
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1.5 text-left text-xs font-medium text-[#20243A] transition hover:border-[#5146E5] hover:text-[#5146E5] dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200 dark:hover:border-indigo-400 dark:hover:text-indigo-300"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col animate-byro-msg ${
                      isUser ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs ${
                        isUser
                          ? 'bg-[#5146E5] text-white shadow-xs'
                          : 'border border-slate-200 bg-white/95 text-[#20243A] shadow-2xs dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-200'
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                      ) : (
                        <ChatMarkdown content={msg.content} />
                      )}
                    </div>

                    {/* Interactive Issue Draft Confirmation Card (cleared once created or cancelled) */}
                    {!isUser && msg.issueDraft && !msg.createdIssue && !msg.draftCancelled && (
                      <IssueDraftCard
                        initialDraft={msg.issueDraft}
                        onCreated={(created) => handleDraftCreated(msg.id, created)}
                        onCancel={() => handleDraftCancelled(msg.id)}
                      />
                    )}

                    {/* Persistent Created Issue Card (prevents duplicate creation on reopen) */}
                    {!isUser && msg.createdIssue && (
                      <div className="mt-2 max-w-[92%] rounded-xl border border-teal-200 bg-teal-50/80 p-3 text-xs animate-byro-msg dark:border-teal-500/30 dark:bg-teal-500/10">
                        <div className="flex items-center gap-2 font-semibold text-[#0F766E] dark:text-teal-300">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span>Created {msg.createdIssue.issueKey}</span>
                        </div>
                        <p className="mt-1 font-medium text-[#20243A] dark:text-slate-100">
                          {msg.createdIssue.title}
                        </p>
                        <button
                          type="button"
                          onClick={() => setSelectedIssueId(msg.createdIssue.id)}
                          className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#14B8A6] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0D9488]"
                        >
                          Open Issue
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      </div>
                    )}

                    {!isUser && msg.draftCancelled && (
                      <div className="mt-2 max-w-[92%] rounded-xl border border-slate-200 bg-white/80 px-3 py-2 text-[11px] text-[#72788C] dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-400">
                        Issue draft cancelled.
                      </div>
                    )}

                    {/* Opt-in Visual Navigation Guide Prompt */}
                    {!isUser && msg.suggestedGuide && !msg.guideDismissed && (
                      <div className="mt-2 max-w-[90%] rounded-xl border border-indigo-200 bg-indigo-50/90 p-3 text-xs animate-byro-msg dark:border-indigo-500/30 dark:bg-indigo-500/15">
                        <div className="flex items-center gap-1.5 font-semibold text-[#5146E5] dark:text-indigo-300">
                          <Compass className="h-3.5 w-3.5" />
                          <span>Visual Guide: {msg.suggestedGuide.title}</span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#72788C] dark:text-slate-300">
                          Would you like me to guide you through it on screen?
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleStartGuide(msg.id, msg.suggestedGuide.id)}
                            className="rounded-lg bg-[#5146E5] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#4338CA]"
                          >
                            Start Visual Guide
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDismissGuidePrompt(msg.id)}
                            className="rounded-lg px-2 py-1 text-[11px] font-medium text-[#72788C] hover:text-[#20243A] dark:text-slate-400 dark:hover:text-slate-200"
                          >
                            No thanks
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {/* Engaging 3-Dot Thinking Indicator */}
            {loading && (
              <div className="flex items-start animate-byro-msg">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/95 px-3.5 py-2.5 text-xs text-[#72788C] shadow-2xs dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-400">
                  <span>Byro is thinking</span>
                  <span className="flex items-center gap-1">
                    <span className="byro-dot-1 h-1.5 w-1.5 rounded-full bg-[#5146E5] dark:bg-indigo-400" />
                    <span className="byro-dot-2 h-1.5 w-1.5 rounded-full bg-[#5146E5] dark:bg-indigo-400" />
                    <span className="byro-dot-3 h-1.5 w-1.5 rounded-full bg-[#14B8A6] dark:bg-teal-400" />
                  </span>
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 animate-byro-msg dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-end gap-2 border-t border-slate-100 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Ask Byro anything..."
              className="max-h-24 flex-1 resize-none rounded-lg border border-slate-200 bg-[#F7F8FC] px-3 py-2 text-xs text-[#20243A] placeholder-[#72788C] focus:border-[#5146E5] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-800"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message to Byro"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#5146E5] text-white transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Controlled Guided Tour Overlay */}
      <GuidedTourOverlay guide={activeGuide} onClose={handleCloseGuide} />
    </>
  );
}
