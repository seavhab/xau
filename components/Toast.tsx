
import React, { useEffect } from 'react';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  onRetry?: () => void;
  onDismiss: () => void;
  duration?: number;
}

const Toast: React.FC<ToastProps> = ({ message, type = 'info', onRetry, onDismiss, duration = 6000 }) => {
  useEffect(() => {
    // Auto-dismiss logic
    if (duration > 0) {
      const timer = setTimeout(onDismiss, duration);
      return () => clearTimeout(timer);
    }
  }, [duration, onDismiss]);

  const styles = {
    error: 'bg-red-600 border-red-500',
    success: 'bg-emerald-600 border-emerald-500',
    info: 'bg-blue-600 border-blue-500'
  };

  return (
    <div className={`fixed bottom-8 left-1/2 transform -translate-x-1/2 z-[100] flex items-center gap-4 px-6 py-3 rounded-full shadow-2xl border ${styles[type]} text-white animate-fade-in`}>
      <span className="text-sm font-medium">{message}</span>
      
      <div className="flex items-center gap-2 border-l border-white/20 pl-4">
        {onRetry && (
          <button 
            onClick={onRetry}
            className="text-xs font-bold uppercase tracking-wider hover:text-yellow-300 transition-colors"
          >
            Retry
          </button>
        )}
        <button 
          onClick={onDismiss}
          className="hover:text-white/80 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default Toast;
