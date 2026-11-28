import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { ShyamJrChatMessage } from '../types/shyamJr';

interface ShyamJrDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpen: () => void;
  messages: ShyamJrChatMessage[];
  isThinking: boolean;
  productCount: number;
  onSendMessage: (text: string) => void;
  onUndoMessage: (messageId: string) => void;
  onClearChat: () => void;
}

const EMPTY_SUGGESTIONS = [
  'Load the sample catalog so we can test',
  'Add a new combo called "Family Sprouts Pack" for ₹249 (separate ₹320)',
  'Switch the catalog color theme to Classic Forest',
  'Create a new category called "Organic Honey" under NutriStaples',
];

const ACTIVE_SUGGESTIONS = [
  'Give 10% off on all Fresh Sprouts',
  'Add a new combo "Daily Wellness Kit" at ₹399 (worth ₹490)',
  'Change offer badge text to "FESTIVE OFFER"',
  'Show me only Sri Pandurangan Divine Fresh pages',
  'Switch catalog theme to Warm Espresso',
];

export const ShyamJrDrawer: React.FC<ShyamJrDrawerProps> = ({
  open,
  onClose,
  onOpen,
  messages,
  isThinking,
  productCount,
  onSendMessage,
  onUndoMessage,
  onClearChat,
}) => {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [open]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isThinking, open]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isThinking) return;
    setInput('');
    onSendMessage(trimmed);
  };

  const suggestions = productCount === 0 ? EMPTY_SUGGESTIONS : ACTIVE_SUGGESTIONS;

  if (!open) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="no-print fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 pl-3 pr-4 py-2.5 rounded-xl bg-[#0f172a] hover:bg-blue-600 text-white shadow-lg border border-slate-700/80 transition-all cursor-pointer group"
        title="Ask Shyam Jr to edit, delete, or organize your catalog"
      >
        <span className="w-7 h-7 rounded-lg bg-blue-600 group-hover:bg-white/20 flex items-center justify-center text-[11px] font-bold tracking-tight shrink-0">
          SJ
        </span>
        <div className="text-left leading-tight">
          <div className="text-[13px] font-bold flex items-center gap-1">
            <span>Shyam Jr</span>
            <Sparkles className="w-3 h-3 text-blue-300" />
          </div>
          <div className="text-[10.5px] text-slate-300 group-hover:text-blue-100">
            AI Catalog Assistant
          </div>
        </div>
      </button>
    );
  }

  return (
    <aside
      aria-label="Shyam Jr AI Assistant"
      className="no-print fixed top-15 right-0 bottom-0 z-40 w-full sm:w-[400px] bg-white border-l border-slate-200 shadow-2xl flex flex-col"
    >
      {/* Header */}
      <div className="px-4 py-3 bg-[#0f172a] text-white flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-[12px] font-bold tracking-tight shrink-0">
            SJ
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-[14px] font-bold leading-tight truncate">Shyam Jr</h2>
              <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              Edit, delete, price &amp; organize your catalog
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              title="Clear conversation"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            title="Close Shyam Jr"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-slate-50/70"
      >
        {messages.length === 0 ? (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[13px] font-bold text-slate-900">
                Hey! I&apos;m Shyam Jr.
              </div>
              <p className="text-[12.5px] text-slate-600 mt-1 leading-relaxed">
                Tell me what to change in your catalog—I can add or edit products, delete items, update prices in bulk, create combo packs with savings, switch brands, or change print themes.
              </p>
            </div>

            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 px-0.5">
                Try asking Shyam Jr
              </div>
              <div className="space-y-1.5">
                {suggestions.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSendMessage(prompt)}
                    disabled={isThinking}
                    className="w-full text-left px-3 py-2 rounded-lg bg-white border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 text-[12.5px] text-slate-700 font-medium transition-colors cursor-pointer"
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
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                    isUser
                      ? 'bg-[#0f172a] text-white'
                      : msg.isError
                      ? 'bg-red-50 border border-red-200 text-red-900'
                      : 'bg-white border border-slate-200 text-slate-800 shadow-xs'
                  }`}
                >
                  {!isUser && (
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10.5px] font-bold uppercase tracking-wider text-blue-700">
                        Shyam Jr
                      </span>
                      {msg.canUndo && !msg.undone && (
                        <button
                          type="button"
                          onClick={() => onUndoMessage(msg.id)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-semibold cursor-pointer"
                          title="Undo the changes Shyam Jr made in this step"
                        >
                          <Undo2 className="w-3 h-3" />
                          <span>Undo</span>
                        </button>
                      )}
                      {msg.undone && (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-400">
                          <RotateCcw className="w-3 h-3" />
                          <span>Undone</span>
                        </span>
                      )}
                    </div>
                  )}

                  {msg.text && (
                    <div className="whitespace-pre-wrap break-words">{msg.text}</div>
                  )}

                  {msg.isError && msg.retryPrompt && (
                    <button
                      type="button"
                      disabled={isThinking}
                      onClick={() => onSendMessage(msg.retryPrompt!)}
                      className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white hover:bg-red-100 text-red-800 border border-red-200 text-[11.5px] font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Try again</span>
                    </button>
                  )}

                  {msg.actionResults && msg.actionResults.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-100 space-y-1.5">
                      {msg.actionResults.map((res, idx) => (
                        <div
                          key={`${res.name}-${idx}`}
                          className={`flex items-start gap-1.5 text-[11.5px] font-medium px-2 py-1 rounded-md ${
                            res.ok
                              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200/70'
                              : 'bg-amber-50 text-amber-900 border border-amber-200/70'
                          }`}
                        >
                          {res.ok ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          )}
                          <span>{res.summary}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {isThinking && (
          <div className="flex items-start">
            <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-[12.5px] text-slate-600 inline-flex items-center gap-2 shadow-xs">
              <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin shrink-0" />
              <span>Shyam Jr is working on it…</span>
            </div>
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-3 bg-white border-t border-slate-200 shrink-0"
      >
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder='Ask Shyam Jr… e.g. "Delete Wheat Samba Rava" or "Give 15% off combos"'
            className="flex-1 resize-none rounded-lg border border-slate-200 bg-slate-50/60 focus:bg-white px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
          />
          <button
            type="submit"
            disabled={!input.trim() || isThinking}
            className="h-10 w-10 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            title="Send to Shyam Jr"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 px-0.5">
          <span>Enter to send · Shift+Enter for new line</span>
          <span className="tabular-nums">{productCount} items in context</span>
        </div>
      </form>
    </aside>
  );
};
