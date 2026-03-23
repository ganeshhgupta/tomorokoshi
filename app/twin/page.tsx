'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Send } from 'lucide-react';
import { StreamingResponse, StaticTwinResponse } from '@/components/twin/streaming-response';
import { BottomNav } from '@/components/layout/bottom-nav';
import { Sidebar } from '@/components/layout/sidebar';
import { useTwinChat } from '@/hooks/use-twin-chat';

export default function TwinPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const {
    messages,
    sendMessage,
    isStreaming,
    currentResponse,
    suggestions,
    error,
  } = useTwinChat();

  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth');
    }
  }, [status, router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentResponse, messages, suggestions]);

  useEffect(() => {
    const ta = inputRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 120)}px`;
  }, [input]);

  const handleSend = useCallback(async (text?: string) => {
    const trimmed = (text ?? input).trim();
    if (!trimmed || isStreaming) return;
    setInput('');
    await sendMessage(trimmed);
  }, [input, isStreaming, sendMessage]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        void handleSend();
      }
    },
    [handleSend]
  );

  if (status === 'loading') return null;

  const displayName = (session?.user?.name as string | undefined) ?? undefined;
  const email = session?.user?.email ?? undefined;
  const hasMessages = messages.length > 0 || isStreaming;

  // Pair messages for rendering
  const messageList = [...messages];
  const showStreaming = isStreaming && currentResponse;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar displayName={displayName} email={email} />

      <div className="flex-1 flex flex-col min-w-0 relative">
        {/* Header */}
        <div
          className="flex-shrink-0 flex items-center gap-3 px-5 py-4 border-b border-primary-teal/8"
          style={{ background: 'rgba(13,31,31,0.95)', backdropFilter: 'blur(12px)' }}
        >
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgba(45,155,155,0.12)', border: '1px solid rgba(45,155,155,0.2)' }}
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1], opacity: [0.6, 1, 0.6] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 3C12 3 5 7 5 13a7 7 0 0014 0C19 7 12 3 12 3z" stroke="#2D9B9B" strokeWidth="1.5" />
                <circle cx="12" cy="13" r="2.5" fill="#2D9B9B" opacity="0.8" />
              </svg>
            </motion.div>
          </div>
          <div>
            <p className="text-sm font-medium text-text-primary leading-none">Your Twin</p>
            <p className="text-xs text-text-muted mt-0.5">
              {isStreaming ? (
                <span className="text-primary-teal">thinking...</span>
              ) : (
                'always here'
              )}
            </p>
          </div>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto no-scrollbar px-4 md:px-8 py-6 pb-4">
          <div className="max-w-2xl mx-auto space-y-4">

            {/* Empty state */}
            {!hasMessages && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-center justify-center min-h-[45vh] text-center"
              >
                <motion.div
                  animate={{ scale: [1, 1.06, 1], opacity: [0.5, 0.9, 0.5] }}
                  transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-14 h-14 rounded-full mb-7 flex items-center justify-center"
                  style={{ background: 'rgba(45,155,155,0.08)', border: '1px solid rgba(45,155,155,0.15)' }}
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 3C12 3 5 7 5 13a7 7 0 0014 0C19 7 12 3 12 3z" stroke="#2D9B9B" strokeWidth="1.2" />
                    <circle cx="12" cy="13" r="2" fill="#2D9B9B" opacity="0.7" />
                  </svg>
                </motion.div>
                <p className="font-serif text-lg md:text-xl font-light text-text-primary italic mb-2 leading-relaxed">
                  &ldquo;There&apos;s a part of you that already knows.&rdquo;
                </p>
                <p className="text-sm text-text-muted mb-8">Ask it anything.</p>

                {/* Starter prompts */}
                <div className="flex flex-wrap gap-2 justify-center max-w-sm">
                  {['How am I changing?', 'What am I avoiding?', 'What do I really want?', "Why do I feel stuck?"].map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => void handleSend(prompt)}
                      className="px-4 py-2 rounded-full text-sm text-text-muted border border-primary-teal/12 hover:border-primary-teal/28 hover:text-text-secondary transition-all duration-200"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Message list */}
            {messageList.map((msg, i) => {
              const isUser = msg.role === 'user';
              const isLastAssistant = !isUser && i === messageList.length - 1 && !isStreaming;

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className={`flex items-end gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {/* Twin avatar */}
                  {!isUser && (
                    <div
                      className="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center mb-0.5"
                      style={{ background: 'rgba(45,155,155,0.1)', border: '1px solid rgba(45,155,155,0.18)' }}
                    >
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M12 3C12 3 5 7 5 13a7 7 0 0014 0C19 7 12 3 12 3z" stroke="#2D9B9B" strokeWidth="1.8" />
                        <circle cx="12" cy="13" r="2.5" fill="#2D9B9B" opacity="0.8" />
                      </svg>
                    </div>
                  )}

                  {/* Bubble */}
                  <div
                    className={`max-w-[75%] md:max-w-[65%] px-4 py-3 rounded-2xl ${
                      isUser
                        ? 'rounded-tr-sm'
                        : 'rounded-tl-sm'
                    }`}
                    style={
                      isUser
                        ? {
                            background: 'rgba(45,155,155,0.12)',
                            border: '1px solid rgba(45,155,155,0.2)',
                          }
                        : {
                            background: 'rgba(18,40,40,0.7)',
                            border: '1px solid rgba(45,155,155,0.1)',
                          }
                    }
                  >
                    {isUser ? (
                      <p className="text-sm md:text-base text-text-primary leading-relaxed">
                        {msg.content}
                      </p>
                    ) : (
                      <StaticTwinResponse
                        text={msg.content}
                        highlighted={isLastAssistant}
                      />
                    )}
                  </div>
                </motion.div>
              );
            })}

            {/* Streaming bubble */}
            {showStreaming && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="flex items-end gap-2.5 justify-start"
              >
                <div
                  className="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center mb-0.5"
                  style={{ background: 'rgba(45,155,155,0.1)', border: '1px solid rgba(45,155,155,0.18)' }}
                >
                  <motion.div
                    animate={{ scale: [1, 1.15, 1] }}
                    transition={{ duration: 1.2, repeat: Infinity }}
                  >
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M12 3C12 3 5 7 5 13a7 7 0 0014 0C19 7 12 3 12 3z" stroke="#2D9B9B" strokeWidth="1.8" />
                      <circle cx="12" cy="13" r="2.5" fill="#2D9B9B" opacity="0.8" />
                    </svg>
                  </motion.div>
                </div>
                <div
                  className="max-w-[75%] md:max-w-[65%] px-4 py-3 rounded-2xl rounded-tl-sm"
                  style={{
                    background: 'rgba(18,40,40,0.7)',
                    border: '1px solid rgba(45,155,155,0.1)',
                  }}
                >
                  <StreamingResponse text={currentResponse} isStreaming={isStreaming} />
                </div>
              </motion.div>
            )}

            {/* Typing indicator (before first token) */}
            {isStreaming && !currentResponse && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-end gap-2.5 justify-start"
              >
                <div
                  className="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center"
                  style={{ background: 'rgba(45,155,155,0.1)', border: '1px solid rgba(45,155,155,0.18)' }}
                >
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 3C12 3 5 7 5 13a7 7 0 0014 0C19 7 12 3 12 3z" stroke="#2D9B9B" strokeWidth="1.8" />
                    <circle cx="12" cy="13" r="2.5" fill="#2D9B9B" opacity="0.8" />
                  </svg>
                </div>
                <div
                  className="px-4 py-3 rounded-2xl rounded-tl-sm"
                  style={{ background: 'rgba(18,40,40,0.7)', border: '1px solid rgba(45,155,155,0.1)' }}
                >
                  <div className="flex gap-1 items-center h-5">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        className="w-1.5 h-1.5 rounded-full bg-primary-teal"
                        animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
                        transition={{ duration: 1, repeat: Infinity, delay: i * 0.18 }}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Error */}
            {error && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex justify-center"
              >
                <p className="text-xs text-text-muted px-4 py-2 rounded-xl border border-primary-teal/10 bg-primary-teal/5">
                  {error}
                </p>
              </motion.div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Suggestions + Input area */}
        <div
          className="flex-shrink-0 border-t border-primary-teal/8 pb-[72px] md:pb-0"
          style={{ background: 'rgba(13,31,31,0.97)', backdropFilter: 'blur(16px)' }}
        >
          <div className="max-w-2xl mx-auto px-4 md:px-8 py-3">
            {/* Suggested replies */}
            <AnimatePresence>
              {suggestions.length > 0 && !isStreaming && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.3 }}
                  className="flex flex-wrap gap-2 mb-3"
                >
                  {suggestions.map((s, i) => (
                    <motion.button
                      key={i}
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.25, delay: i * 0.06 }}
                      onClick={() => void handleSend(s)}
                      className="px-3.5 py-2 rounded-xl text-sm text-text-secondary border border-primary-teal/14 hover:border-primary-teal/30 hover:text-text-primary hover:bg-primary-teal/6 transition-all duration-200 text-left"
                    >
                      {s}
                    </motion.button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Input */}
            <div
              className="flex items-end gap-3 rounded-2xl px-4 py-3"
              style={{
                background: 'rgba(18,40,40,0.8)',
                border: '1px solid rgba(45,155,155,0.14)',
              }}
            >
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Say something..."
                disabled={isStreaming}
                rows={1}
                className="flex-1 bg-transparent text-sm md:text-base text-text-primary placeholder:text-text-muted/50 resize-none outline-none leading-relaxed no-scrollbar disabled:opacity-50"
                style={{ caretColor: '#2D9B9B', maxHeight: '120px' }}
                aria-label="Message to your twin"
              />
              <motion.button
                onClick={() => void handleSend()}
                disabled={!input.trim() || isStreaming}
                whileTap={{ scale: 0.88 }}
                className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 disabled:opacity-30 disabled:pointer-events-none"
                style={{ background: input.trim() ? '#2D9B9B' : 'rgba(45,155,155,0.15)' }}
                aria-label="Send message"
              >
                <Send size={13} className="text-background ml-0.5" />
              </motion.button>
            </div>

            <p className="text-xs text-text-muted mt-2 ml-1 opacity-50">
              Enter to send · Shift+Enter for new line
            </p>
          </div>
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
