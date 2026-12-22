import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { getFirebaseUpgradeLink } from '../lib/firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
  isQuota: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
    isQuota: false,
  };

  static getDerivedStateFromError(error: Error): State {
    const raw = error.message || 'An unexpected error occurred.';
    const isQuota = raw.toLowerCase().includes('quota exceeded');
    let friendly = raw;
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.error) {
        friendly = parsed.error;
      }
    } catch {
      // plain error string
    }
    return {
      hasError: true,
      message: friendly,
      isQuota,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('StockSense ErrorBoundary:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '', isQuota: false });
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[#090D14] text-gray-100 flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-xl border border-white/10 bg-[#0F1520] p-8">
          <div className="flex items-center gap-3 text-amber-400 mb-4">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <h1 className="font-display text-lg font-semibold text-gray-100">
              {this.state.isQuota ? 'Daily Database Quota Reached' : 'Something went wrong'}
            </h1>
          </div>
          <p className="text-sm text-gray-400 leading-relaxed mb-5 break-words">
            {this.state.isQuota
              ? 'Your free-tier Firestore daily quota has been reached. Quota resets at midnight Pacific Time.'
              : this.state.message}
          </p>
          {this.state.isQuota && (
            <p className="text-xs text-gray-400 mb-6">
              Manage usage or upgrade in the{' '}
              <a
                href={getFirebaseUpgradeLink()}
                target="_blank"
                rel="noreferrer"
                className="text-emerald-400 underline underline-offset-4 hover:text-emerald-300"
              >
                Firebase Console
              </a>
              .
            </p>
          )}
          <button
            type="button"
            onClick={this.handleReload}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Reload Application
          </button>
        </div>
      </div>
    );
  }
}
