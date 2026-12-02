import { apiClient } from '@/lib/api';
import { createClient } from '@/lib/supabase';
import type {
  ChatMessageCreateRequest,
  ChatMessageResponse,
  ChatWarning,
  ChunkCitation,
} from '@/types/chat';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export type ChatStreamEvent =
  | { type: 'start'; message_id?: string; session_id?: string }
  | { type: 'token'; delta: string }
  | { type: 'citations'; citations: ChunkCitation[] }
  | { type: 'warnings'; warnings: ChatWarning[] }
  | { type: 'done'; message_id?: string; created_at?: string }
  | { type: 'error'; message: string };

export function createSessionId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }

  // RFC 4122 v4 fallback so backend UUID validation succeeds if crypto.randomUUID is unavailable
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const value = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

export async function sendChatMessage(
  payload: ChatMessageCreateRequest
): Promise<ChatMessageResponse> {
  return apiClient<ChatMessageResponse>('/chat/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

function parseWarningsPayload(raw: unknown): ChatWarning[] {
  if (Array.isArray(raw)) {
    return raw as ChatWarning[];
  }
  if (
    raw &&
    typeof raw === 'object' &&
    Array.isArray((raw as { items?: unknown }).items)
  ) {
    return (raw as { items: ChatWarning[] }).items;
  }
  if (
    raw &&
    typeof raw === 'object' &&
    Array.isArray((raw as { warnings?: unknown }).warnings)
  ) {
    return (raw as { warnings: ChatWarning[] }).warnings;
  }
  return [];
}

function parseSseBlock(block: string): ChatStreamEvent | null {
  let eventName = 'message';
  const dataLines: string[] = [];

  for (const line of block.split('\n')) {
    if (!line || line.startsWith(':')) {
      continue;
    }
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart());
    }
  }

  if (dataLines.length === 0) {
    return null;
  }

  const rawData = dataLines.join('\n');
  let parsed: unknown = rawData;
  try {
    parsed = JSON.parse(rawData);
  } catch {
    // Plain text token fallback
  }

  switch (eventName) {
    case 'start':
      return {
        type: 'start',
        ...(parsed && typeof parsed === 'object'
          ? {
              message_id: (parsed as { message_id?: string }).message_id,
              session_id: (parsed as { session_id?: string }).session_id,
            }
          : {}),
      };
    case 'token':
      return {
        type: 'token',
        delta:
          typeof parsed === 'string'
            ? parsed
            : typeof (parsed as { delta?: unknown })?.delta === 'string'
              ? (parsed as { delta: string }).delta
              : typeof (parsed as { content?: unknown })?.content === 'string'
                ? (parsed as { content: string }).content
                : '',
      };
    case 'citations':
      return {
        type: 'citations',
        citations: Array.isArray(parsed)
          ? (parsed as ChunkCitation[])
          : Array.isArray((parsed as { citations?: unknown })?.citations)
            ? (parsed as { citations: ChunkCitation[] }).citations
            : [],
      };
    case 'warnings':
      return {
        type: 'warnings',
        warnings: parseWarningsPayload(parsed),
      };
    case 'done':
      return {
        type: 'done',
        ...(parsed && typeof parsed === 'object'
          ? {
              message_id: (parsed as { message_id?: string }).message_id,
              created_at: (parsed as { created_at?: string }).created_at,
            }
          : {}),
      };
    case 'error':
      return {
        type: 'error',
        message:
          typeof parsed === 'string'
            ? parsed
            : typeof (parsed as { message?: unknown })?.message === 'string'
              ? (parsed as { message: string }).message
              : 'Stream error occurred.',
      };
    default:
      return null;
  }
}

export async function streamChatMessage(
  payload: ChatMessageCreateRequest,
  onEvent: (event: ChatStreamEvent) => void,
  signal?: AbortSignal
): Promise<void> {
  const supabase = createClient();
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    console.error('Session retrieval warning:', sessionError.message);
  }

  const headers = new Headers({
    'Content-Type': 'application/json',
    Accept: 'text/event-stream',
  });

  if (session?.access_token) {
    headers.set('Authorization', `Bearer ${session.access_token}`);
  }

  const response = await fetch(`${API_BASE_URL}/chat/stream`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    let errorMessage = `API error: ${response.status} ${response.statusText}`;
    try {
      const errorData = await response.json();
      if (errorData.detail) {
        errorMessage =
          typeof errorData.detail === 'string'
            ? errorData.detail
            : JSON.stringify(errorData.detail);
      }
    } catch {
      // Fallback if response body isn't parseable JSON
    }
    throw new Error(errorMessage);
  }

  if (!response.body) {
    throw new Error('Stream response body is empty.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
    const blocks = buffer.split('\n\n');
    buffer = blocks.pop() ?? '';

    for (const block of blocks) {
      const event = parseSseBlock(block);
      if (event) {
        onEvent(event);
      }
    }
  }

  if (buffer.trim()) {
    const trailingEvent = parseSseBlock(buffer);
    if (trailingEvent) {
      onEvent(trailingEvent);
    }
  }
}
