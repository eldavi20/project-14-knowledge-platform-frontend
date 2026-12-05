import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SourcePanel } from '@/components/chat/SourcePanel';
import type { ChunkCitation } from '@/types/chat';

const citation: ChunkCitation = {
  chunk_id: '11111111-2222-3333-4444-555555555555',
  document_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
  document_title: 'Engineering Handbook',
  content: 'Code review guidance. '.repeat(20),
  score: 0.92,
  metadata: { department: 'engineering' },
};

describe('SourcePanel', () => {
  it('shows the selected citation and complete retrieved evidence', () => {
    render(
      <SourcePanel citation={citation} index={0} onClose={vi.fn()} />
    );

    expect(
      screen.getByRole('complementary', { name: 'Source details' })
    ).toBeInTheDocument();
    expect(screen.getByText('Retrieved evidence for citation [1].')).toBeInTheDocument();
    expect(screen.getByTestId('chunk-title')).toHaveTextContent(
      '[1] Engineering Handbook'
    );
    expect(screen.getByTestId('chunk-content').textContent).toBe(
      citation.content
    );
    expect(screen.getByTestId('chunk-score')).toHaveTextContent('92%');
    expect(screen.getByTestId('chunk-metadata')).toHaveTextContent(
      'department:engineering'
    );
  });

  it('calls onClose when the close button is activated', () => {
    const onClose = vi.fn();
    render(<SourcePanel citation={citation} index={1} onClose={onClose} />);

    fireEvent.click(screen.getByRole('button', { name: 'Close source panel' }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.getByText('Retrieved evidence for citation [2].')).toBeInTheDocument();
  });
});
