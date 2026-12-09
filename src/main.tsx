import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan saat memuat simulator 3D.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[DIPATIUKUR-DISTRICT] Uncaught render error:', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#0a0d12] text-slate-100 p-6">
        <div className="max-w-md w-full rounded-md border border-white/15 bg-[#111620]/95 p-6 shadow-2xl space-y-4">
          <div className="text-xs font-mono uppercase tracking-widest text-amber-400">
            DIPATIUKUR DISTRICT · Pemulihan Simulasi
          </div>
          <h1 className="text-lg font-bold text-white">Gagal Memuat Tampilan 3D</h1>
          <p className="text-xs font-mono text-slate-300 break-words bg-black/35 p-3 rounded border border-white/10">
            {this.state.message}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded bg-[#2563eb] hover:bg-[#1d4ed8] text-xs font-semibold text-white cursor-pointer"
            >
              Muat Ulang
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.clear();
                } catch {
                  // ignore storage errors
                }
                window.location.reload();
              }}
              className="px-4 py-2 rounded bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              Reset Cache &amp; Muat Ulang
            </button>
          </div>
        </div>
      </div>
    );
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>
);
