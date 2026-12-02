import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConflictNotice } from '@/components/chat/ConflictNotice';
import type { ConflictMetadata } from '@/types/chat';

const baseConflict: ConflictMetadata = {
  type: 'CONFLICT',
  subject: 'employee vacation allowance',
  unit: 'days',
  left_document_id: 'aaaaaaaa-1111-2222-3333-bbbbbbbbbbbb',
  right_document_id: 'cccccccc-4444-5555-6666-dddddddddddd',
  left_value: 20,
  right_value: 25,
  left_claim: '20 vacation days',
  right_claim: '25 vacation days',
  supersession_status: 'not_applicable',
  reason: 'same subject: 20 days != 25 days.',
};

describe('ConflictNotice', () => {
  it('renders the conflict heading, both sources, and the reason', () => {
    render(<ConflictNotice conflict={baseConflict} />);

    expect(screen.getByTestId('conflict-notice')).toBeInTheDocument();
    expect(
      screen.getByText('Conflicting information found')
    ).toBeInTheDocument();
    expect(screen.getByText(/20 days/)).toBeInTheDocument();
    expect(screen.getByText(/25 vacation days/)).toBeInTheDocument();
    expect(screen.getByText(/same subject/)).toBeInTheDocument();
  });

  it('renders a scope-difference heading for scope mismatches', () => {
    render(
      <ConflictNotice
        conflict={{ ...baseConflict, type: 'SCOPE_DIFFERENCE' }}
      />
    );

    expect(
      screen.getByText('Same subject, different scope')
    ).toBeInTheDocument();
  });

  it('renders a supersession warning for possible supersession', () => {
    render(
      <ConflictNotice
        conflict={{
          ...baseConflict,
          type: 'POSSIBLE_SUPERSESSION',
          supersession_status: 'unresolved',
        }}
      />
    );

    expect(
      screen.getByText(/may supersede the older one/)
    ).toBeInTheDocument();
  });
});
