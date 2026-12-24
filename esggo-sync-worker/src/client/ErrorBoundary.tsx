import { Component, type ErrorInfo, type ReactNode } from 'react';
import { exportClientErrorLogsJson, recordClientError } from './errorLogger';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    recordClientError('react-boundary', error.message || 'React render error', {
      level: 'error',
      stack: `${error.stack ?? ''}\n${errorInfo.componentStack ?? ''}`.trim(),
    });
  }

  handleDownloadLogs = (): void => {
    try {
      const blob = new Blob([exportClientErrorLogsJson()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `omnicitadel-error-logs-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
  };

  handleReset = (): void => {
    // 清除可能的舊快取與 Service Worker，再完整重新載入
    try {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
      }
      if (typeof caches !== 'undefined') {
        caches.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
      }
    } catch {}
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-4">
          <div className="max-w-md w-full space-y-4 text-center">
            <h1 className="text-xl font-semibold text-red-400">發生未預期錯誤</h1>
            <p className="text-sm text-slate-400">
              {this.state.error?.message ?? 'Unknown error'}
            </p>
            {this.state.error?.stack && (
              <pre className="mt-3 text-[10px] text-slate-500 whitespace-pre-wrap break-all max-h-40 overflow-auto">
                {this.state.error.stack}
              </pre>
            )}
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={this.handleReset}
                className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-sm font-medium transition"
              >
                重新載入
              </button>
              <button
                onClick={this.handleDownloadLogs}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-sm font-medium transition"
              >
                下載錯誤日誌
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}