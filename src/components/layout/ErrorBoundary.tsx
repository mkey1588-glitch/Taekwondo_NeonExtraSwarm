import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error.',
    };
  }

  public componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[Dojang ErrorBoundary]', error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onReset?.();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-xl px-4 py-16">
          <div className="hud-card rounded-2xl p-6 text-center space-y-4 border-[#E63946]/40">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E63946]/15 text-[#FF7A84]">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="font-display-regal text-lg font-bold text-[#F5F2EB]">
              ARENA RESET REQUIRED
            </h2>
            <p className="text-sm text-[#A9B2C3]">{this.state.message}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1E6BFF] px-4 py-2 text-sm font-semibold text-white hover:brightness-110 transition-all cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Return to Dojang Hub
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
