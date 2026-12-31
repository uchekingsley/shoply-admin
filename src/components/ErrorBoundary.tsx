import { Component, type ErrorInfo, type ReactNode } from 'react';
import { captureError } from '../lib/sentry';
import { AppColors } from '../lib/theme';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    captureError(error, { componentStack: info.componentStack });
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught error:', error, info);
    }
  }

  private handleReload = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className={`min-h-screen bg-[${AppColors.surface}] flex items-center justify-center p-6`}>
          <div className="max-w-md w-full bg-white rounded-2xl border border-black/10 shadow-sm p-6 text-center space-y-4">
            <h1 className={`text-xl font-extrabold text-[${AppColors.obsidian}]`}>Something went wrong</h1>
            <p className="text-sm text-black/65">
              {this.state.message || 'An unexpected screen error occurred.'}
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className={`px-4 py-2 rounded-xl text-xs font-bold bg-[${AppColors.freshLime}] text-[${AppColors.obsidian}] hover:bg-[${AppColors.freshLimeHover}]`}
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className={`px-4 py-2 rounded-xl text-xs font-semibold bg-[${AppColors.obsidian}] text-white hover:bg-black/85`}
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
