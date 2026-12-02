import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FreshnessBadge } from '@/components/chat/FreshnessBadge';
import { FreshnessWarning } from '@/components/chat/FreshnessWarning';
import { ChunkCard } from '@/components/chat/ChunkCard';
import { MessageList } from '@/components/chat/MessageList';
import type { ChatMessage, ChunkCitation } from '@/types/chat';

const sampleChunk: ChunkCitation = {
  chunk_id: 'chunk-0001-abcd',
  document_id: 'doc-0001-wxyz',
  document_title: 'Employee Handbook',
  content: 'PTO accrual policy details.',
  score: 0.91,
  metadata: {
    freshness: 'aging',
    warning_type: 'aging_source',
    age_days: 420,
    department: 'HR',
  },
};

describe('FreshnessBadge & FreshnessWarning', () => {
  it('renders nothing when FreshnessWarning receives no warnings', () => {
    const { container } = render(<FreshnessWarning warnings={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders warning messages and badges for stale/sync warnings', () => {
    render(
      <FreshnessWarning
        warnings={[
          {
            type: 'stale_source',
            message: 'Source is older than the hard freshness threshold.',
            document_id: 'doc-1',
            tier: 'stale',
            age_days: 600,
          },
          {
            type: 'index_stale',
            message: 'Index has not synced in 14 days.',
            document_id: 'doc-2',
            sync_age_days: 14,
          },
        ]}
      />
    );

    expect(
      screen.getByText('Source is older than the hard freshness threshold.')
    ).toBeInTheDocument();
    expect(screen.getByText(/Stale/)).toBeInTheDocument();
    expect(screen.getByText(/600d/)).toBeInTheDocument();
    expect(
      screen.getByText('Index has not synced in 14 days.')
    ).toBeInTheDocument();
    expect(screen.getByText(/Out of sync/)).toBeInTheDocument();
  });

  it('renders nothing for unknown FreshnessBadge tiers without warningType', () => {
    const { container } = render(<FreshnessBadge tier="unknown_tier" />);
    expect(container.firstChild).toBeNull();
  });
});

describe('ChunkCard & MessageList integration', () => {
  it('shows freshness badge on ChunkCard when metadata provides freshness info', () => {
    render(<ChunkCard chunk={sampleChunk} index={0} />);
    expect(screen.getByText(/Aging/)).toBeInTheDocument();
    expect(screen.getByText(/420d/)).toBeInTheDocument();
  });

  it('renders warnings on assistant messages only in MessageList', () => {
    const messages: ChatMessage[] = [
      {
        id: 'u-1',
        role: 'user',
        content: 'What is the PTO policy?',
        createdAt: '2026-12-02T12:00:00.000Z',
        warnings: [
          {
            type: 'stale_source',
            message: 'Should not render on user messages',
          },
        ],
      },
      {
        id: 'a-1',
        role: 'assistant',
        content: 'PTO accrues monthly [1].',
        citations: [sampleChunk],
        warnings: [
          {
            type: 'aging_source',
            message: 'Cited source is aging.',
            document_id: 'doc-0001-wxyz',
            tier: 'aging',
            age_days: 420,
          },
        ],
        createdAt: '2026-12-02T12:00:05.000Z',
      },
    ];

    render(<MessageList messages={messages} />);

    expect(screen.getByText('Cited source is aging.')).toBeInTheDocument();
    expect(
      screen.queryByText('Should not render on user messages')
    ).not.toBeInTheDocument();
  });
});
