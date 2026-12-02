'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  createSessionId,
  sendChatMessage,
  streamChatMessage,
} from '@/lib/chat';
import type { ChatMessage } from '@/types/chat';

export interface UseChatOptions {
  initialTopK?: number;
  stream?: boolean;
}

export function useChat(options?: UseChatOptions) {
  const initialTopK = options?.initialTopK;
  const useStream = options?.stream ?? true;

  const [sessionId, setSessionId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSessionId((prev) => prev || createSessionId());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const sendMessage = useCallback(
    async (content: string): Promise<void> => {
      const trimmed = content.trim();
      if (trimmed.length === 0) {
        return;
      }

      const activeSessionId = sessionId || createSessionId();
      if (!sessionId) {
        setSessionId(activeSessionId);
      }

      const userMessage: ChatMessage = {
        id: createSessionId(),
        role: 'user',
        content: trimmed,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);
      setError(null);

      const requestPayload = {
        session_id: activeSessionId,
        content: trimmed,
        ...(initialTopK !== undefined ? { top_k: initialTopK } : {}),
      };

      let streamingMessageId: string | null = null;

      try {
        if (!useStream) {
          const response = await sendChatMessage(requestPayload);
          const assistantMessage: ChatMessage = {
            id: response.message_id,
            role: 'assistant',
            content: response.content,
            citations: response.citations,
            warnings: response.warnings ?? [],
            createdAt: response.created_at,
          };
          setMessages((prev) => [...prev, assistantMessage]);
          return;
        }

        const draftId = createSessionId();
        streamingMessageId = draftId;
        const draftCreatedAt = new Date().toISOString();

        setMessages((prev) => [
          ...prev,
          {
            id: draftId,
            role: 'assistant',
            content: '',
            citations: [],
            warnings: [],
            createdAt: draftCreatedAt,
          },
        ]);

        await streamChatMessage(requestPayload, (event) => {
          if (event.type === 'start') {
            const previousId = streamingMessageId ?? draftId;
            if (event.message_id) {
              streamingMessageId = event.message_id;
            }
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === previousId
                  ? {
                      ...msg,
                      id: streamingMessageId ?? msg.id,
                      warnings: [],
                    }
                  : msg
              )
            );
          } else if (event.type === 'token') {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === streamingMessageId
                  ? { ...msg, content: msg.content + event.delta }
                  : msg
              )
            );
          } else if (event.type === 'citations') {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === streamingMessageId
                  ? { ...msg, citations: event.citations }
                  : msg
              )
            );
          } else if (event.type === 'warnings') {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === streamingMessageId
                  ? { ...msg, warnings: event.warnings }
                  : msg
              )
            );
          } else if (event.type === 'done') {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === streamingMessageId
                  ? {
                      ...msg,
                      id: event.message_id ?? msg.id,
                      createdAt: event.created_at ?? msg.createdAt,
                    }
                  : msg
              )
            );
          } else if (event.type === 'error') {
            setError(event.message);
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === streamingMessageId
                  ? { ...msg, error: event.message }
                  : msg
              )
            );
          }
        });
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Unable to send chat message.';
        setError(errorMessage);

        if (streamingMessageId) {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === streamingMessageId
                ? {
                    ...msg,
                    content:
                      msg.content.trim().length > 0
                        ? msg.content
                        : 'Unable to retrieve a response for your query.',
                    error: errorMessage,
                  }
                : msg
            )
          );
        } else {
          const failedMessage: ChatMessage = {
            id: createSessionId(),
            role: 'assistant',
            content: 'Unable to retrieve a response for your query.',
            citations: [],
            warnings: [],
            createdAt: new Date().toISOString(),
            error: errorMessage,
          };

          setMessages((prev) => [...prev, failedMessage]);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [sessionId, initialTopK, useStream]
  );

  const resetSession = useCallback(() => {
    setMessages([]);
    setError(null);
    setSessionId(createSessionId());
  }, []);

  return {
    sessionId,
    messages,
    isLoading,
    error,
    sendMessage,
    resetSession,
  };
}