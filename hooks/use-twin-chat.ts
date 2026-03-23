'use client';

import { useState, useCallback, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { TwinMessage } from '@/types';

interface UseTwinChatReturn {
  messages: TwinMessage[];
  sendMessage: (content: string) => Promise<void>;
  isStreaming: boolean;
  currentResponse: string;
  suggestions: string[];
  error: string | null;
  clearMessages: () => void;
}

const PLACEHOLDER_USER_ID = 'local';

export function useTwinChat(): UseTwinChatReturn {
  const [messages, setMessages] = useState<TwinMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentResponse, setCurrentResponse] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchSuggestions = useCallback(async (userMsg: string, twinMsg: string) => {
    try {
      const res = await fetch('/api/twin/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lastUserMessage: userMsg, lastTwinMessage: twinMsg }),
      });
      if (res.ok) {
        const data = await res.json() as { suggestions: string[] };
        setSuggestions(data.suggestions ?? []);
      }
    } catch {
      // fail silently — suggestions are non-critical
    }
  }, []);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isStreaming) return;

    setError(null);
    setSuggestions([]);

    const userMessage: TwinMessage = {
      id: uuidv4(),
      user_id: PLACEHOLDER_USER_ID,
      role: 'user',
      content: content.trim(),
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsStreaming(true);
    setCurrentResponse('');

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch('/api/twin/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content.trim(),
          history: messages.slice(-10),
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({ error: 'Unknown error' })) as { error?: string };
        throw new Error(errData.error ?? `HTTP ${response.status}`);
      }

      if (!response.body) {
        throw new Error('No response body');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;

          try {
            const parsed = JSON.parse(jsonStr) as {
              type: 'delta' | 'done' | 'error';
              text?: string;
              fullText?: string;
              message?: string;
            };

            if (parsed.type === 'delta' && parsed.text) {
              accumulatedText += parsed.text;
              setCurrentResponse(accumulatedText);
            } else if (parsed.type === 'done') {
              const finalText = parsed.fullText ?? accumulatedText;
              const assistantMessage: TwinMessage = {
                id: uuidv4(),
                user_id: PLACEHOLDER_USER_ID,
                role: 'assistant',
                content: finalText,
                created_at: new Date().toISOString(),
              };
              setMessages((prev) => [...prev, assistantMessage]);
              setCurrentResponse('');
              setIsStreaming(false);
              // Fetch suggestions after response is complete
              void fetchSuggestions(content.trim(), finalText);
            } else if (parsed.type === 'error') {
              throw new Error(parsed.message ?? 'Stream error');
            }
          } catch {
            // Skip malformed SSE lines
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      const message = err instanceof Error ? err.message : 'Failed to get response';
      setError(message);
      setCurrentResponse('');
    } finally {
      setIsStreaming(false);
    }
  }, [isStreaming, messages, fetchSuggestions]);

  const clearMessages = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setMessages([]);
    setCurrentResponse('');
    setIsStreaming(false);
    setError(null);
    setSuggestions([]);
  }, []);

  return {
    messages,
    sendMessage,
    isStreaming,
    currentResponse,
    suggestions,
    error,
    clearMessages,
  };
}
