import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { AdminEmptyState } from '@/components/admin/AdminEmptyState';
import { AdminErrorBoundary } from '@/components/admin/AdminErrorBoundary';
import { AdminErrorState } from '@/components/admin/AdminErrorState';
import { AdminLoadingState } from '@/components/admin/AdminLoadingState';

describe('AdminLoadingState', () => {
  it('renders table, cards, and panel skeleton variants with accessible status role', () => {
    const { rerender } = render(
      <AdminLoadingState variant="table" rows={3} columns={3} label="Loading documents..." />
    );

    const status = screen.getByTestId('admin-loading-state');
    expect(status).toHaveAttribute('role', 'status');
    expect(status).toHaveAttribute('aria-busy', 'true');
    expect(status).toHaveAttribute('data-variant', 'table');
    expect(screen.getByTestId('admin-loading-table')).toBeInTheDocument();
    expect(screen.getAllByText('Loading documents...').length).toBeGreaterThan(0);

    rerender(<AdminLoadingState variant="cards" label="Loading metrics..." />);
    expect(screen.getByTestId('admin-loading-state')).toHaveAttribute('data-variant', 'cards');
    expect(screen.getByTestId('admin-loading-cards')).toBeInTheDocument();

    rerender(<AdminLoadingState variant="panel" rows={2} label="Loading panel..." />);
    expect(screen.getByTestId('admin-loading-state')).toHaveAttribute('data-variant', 'panel');
    expect(screen.getByTestId('admin-loading-panel')).toBeInTheDocument();
  });
});

describe('AdminEmptyState', () => {
  it('renders title, description, and optional action button callback', () => {
    const onAction = vi.fn();
    render(
      <AdminEmptyState
        title="No documents found"
        description="Ingested documents will appear here once synced."
        actionLabel="Refresh"
        onAction={onAction}
      />
    );

    expect(screen.getByTestId('admin-empty-state')).toBeInTheDocument();
    expect(screen.getByText('No documents found')).toBeInTheDocument();
    expect(
      screen.getByText('Ingested documents will appear here once synced.')
    ).toBeInTheDocument();

    const actionButton = screen.getByTestId('admin-empty-action');
    fireEvent.click(actionButton);
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('omits action button when actionLabel or onAction is not provided', () => {
    render(
      <AdminEmptyState
        title="No audit events"
        description="Query history will appear here."
      />
    );

    expect(screen.queryByTestId('admin-empty-action')).not.toBeInTheDocument();
  });
});

describe('AdminErrorState', () => {
  it('renders alert role, message, retry handler, and disables button while retrying', () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <AdminErrorState
        title="Unable to load audit logs"
        message="Backend service returned 503."
        onRetry={onRetry}
      />
    );

    const alert = screen.getByTestId('admin-error-state');
    expect(alert).toHaveAttribute('role', 'alert');
    expect(screen.getByText('Unable to load audit logs')).toBeInTheDocument();
    expect(screen.getByText('Backend service returned 503.')).toBeInTheDocument();

    const retryButton = screen.getByTestId('admin-retry-button');
    expect(retryButton).not.toBeDisabled();
    fireEvent.click(retryButton);
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(
      <AdminErrorState
        message="Backend service returned 503."
        onRetry={onRetry}
        isRetrying
      />
    );

    const retryingButton = screen.getByTestId('admin-retry-button');
    expect(retryingButton).toBeDisabled();
    expect(retryingButton).toHaveTextContent('Retrying…');
  });
});

describe('AdminErrorBoundary', () => {
  it('catches render errors from a child tab and recovers when retry is clicked', () => {
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    let shouldThrow = true;
    function UnstableTab() {
      if (shouldThrow) {
        throw new Error('Simulated tab crash');
      }
      return <div data-testid="recovered-tab">Tab recovered</div>;
    }

    const onReset = vi.fn();
    render(
      <AdminErrorBoundary onReset={onReset}>
        <UnstableTab />
      </AdminErrorBoundary>
    );

    expect(screen.getByTestId('admin-error-state')).toBeInTheDocument();
    expect(screen.getByText('Simulated tab crash')).toBeInTheDocument();

    shouldThrow = false;
    fireEvent.click(screen.getByTestId('admin-retry-button'));

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('recovered-tab')).toHaveTextContent('Tab recovered');
    expect(screen.queryByTestId('admin-error-state')).not.toBeInTheDocument();

    consoleErrorSpy.mockRestore();
  });
});
