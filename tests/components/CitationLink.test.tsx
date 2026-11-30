import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CitationLink } from '@/components/chat/CitationLink';
import { MessageList } from '@/components/chat/MessageList';
import type { ChatMessage, ChunkCitation } from '@/types/chat';

const citation: ChunkCitation = {
  chunk_id: 'chunk-1',
  document_id: 'document-1',
  document_title: 'Engineering Handbook',
  content: 'Code review guidelines.',
  score: 0.92,
};

describe('CitationLink', () => {
  it('renders an accessible link to the corresponding source', () => {
    render(
      <CitationLink citation={citation} index={0} href="#citation-message-1-1" />
    );

    const link = screen.getByRole('link', {
      name: 'View citation 1: Engineering Handbook',
    });
    expect(link).toHaveAttribute('href', '#citation-message-1-1');
    expect(link).toHaveTextContent('[1]');
  });

  it('links answer references to their retrieved chunk and leaves unsupported references unlinked', () => {
    const message: ChatMessage = {
      id: 'message-1',
      role: 'assistant',
      content: 'Use the review process [1]. Unsupported source [2].',
      citations: [citation],
      createdAt: '2026-11-13T18:00:00Z',
    };

    render(<MessageList messages={[message]} />);

    const link = screen.getByRole('link', {
      name: 'View citation 1: Engineering Handbook',
    });
    expect(link).toHaveAttribute('href', '#citation-message-1-1');
    expect(document.getElementById('citation-message-1-1')).toBeInTheDocument();
    expect(screen.getByTestId('message-item')).toHaveTextContent(
      'Use the review process [1]. Unsupported source [2].'
    );
    expect(screen.getByTestId('message-item').querySelectorAll('a')).toHaveLength(1);
  });
});
