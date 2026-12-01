'use client';

import React from 'react';
import { AdminErrorState } from '@/components/admin/AdminErrorState';

export interface AdminErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface AdminErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AdminErrorBoundary extends React.Component<
  AdminErrorBoundaryProps,
  AdminErrorBoundaryState
> {
  constructor(props: AdminErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): AdminErrorBoundaryState {
    return {
      hasError: true,
      errorMessage:
        error?.message || 'An unexpected error occurred while rendering this section.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('AdminErrorBoundary caught an error:', error, info);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onReset?.();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <AdminErrorState
          title={this.props.fallbackTitle ?? 'This tab encountered an error'}
          message={this.state.errorMessage}
          onRetry={this.handleReset}
          retryLabel="Try again"
        />
      );
    }

    return this.props.children;
  }
}
