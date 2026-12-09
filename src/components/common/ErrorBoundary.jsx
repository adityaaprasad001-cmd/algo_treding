import React from 'react';
import { ErrorState } from './ErrorState';

/**
 * Isolates chart and table failures so Global Kill Switch and Square-Off
 * remain 100% operational on every screen (BRD NFR-02).
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <ErrorState
          title={this.props.fallbackTitle || 'Module view unavailable'}
          message={
            this.state.error?.message ||
            'Failed to render panel. Emergency controls remain operational.'
          }
          onRetry={this.handleRetry}
        />
      );
    }
    return this.props.children;
  }
}
