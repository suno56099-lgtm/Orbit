import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center p-6 bg-black text-white">
          <div className="max-w-md w-full rounded-[28px] bg-[#1C1C1E] p-8 shadow-2xl text-center">
            <h1 className="text-xl font-bold tracking-tight">حدث خطأ غير متوقع</h1>
            <p className="mt-2 text-sm text-[#98989D] break-words">
              {this.state.message || 'يرجى إعادة تحميل الصفحة للمتابعة.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-5 py-2.5 rounded-full bg-[#0A84FF] text-white text-sm font-semibold hover:bg-[#0070E0] active:scale-[0.97] transition"
            >
              إعادة تحميل أوربت
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
