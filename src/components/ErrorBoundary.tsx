import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'We encountered a temporary issue while loading this view.';
      try {
        const parsed = JSON.parse(this.state.errorMessage) as { error?: string; path?: string };
        if (parsed?.error) {
          friendly = `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`;
        }
      } catch {
        if (this.state.errorMessage) {
          friendly = this.state.errorMessage;
        }
      }

      return (
        <div className="min-h-screen bg-[#FAF8F5] text-[#2B211B] flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-[#E4DDD3] bg-[#F3EFE8] p-8 text-center">
            <p className="text-xs tracking-widest uppercase text-[#7D7065] mb-3">
              Maison Solène Concierge
            </p>
            <h1 className="font-serif text-3xl font-medium mb-4">
              Something needs your attention
            </h1>
            <p className="text-sm text-[#5C4F45] mb-6 leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.href = '/';
              }}
              className="px-6 py-3 bg-[#2B211B] text-[#FAF8F5] text-sm tracking-wide hover:bg-[#3F3129] transition-colors cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
