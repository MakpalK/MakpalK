
import React, { useState, useEffect, useCallback } from 'react';

type ToastMessage = {
  id: number;
  message: string;
  type: 'success' | 'error';
};

let toastId = 0;
const toastListeners = new Set<(toast: ToastMessage) => void>();

export const toast = (message: string, type: 'success' | 'error' = 'success') => {
  const newToast: ToastMessage = { id: toastId++, message, type };
  toastListeners.forEach(listener => listener(newToast));
};

export const Toaster: React.FC = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const listener = (newToast: ToastMessage) => {
      setToasts(currentToasts => [...currentToasts, newToast]);
      setTimeout(() => {
        setToasts(currentToasts => currentToasts.filter(t => t.id !== newToast.id));
      }, 3000);
    };

    toastListeners.add(listener);
    return () => {
      toastListeners.delete(listener);
    };
  }, []);

  const getBgColor = (type: 'success' | 'error') => {
    switch (type) {
      case 'success':
        return 'bg-green-500';
      case 'error':
        return 'bg-red-500';
    }
  };

  return (
    <div className="fixed top-5 right-5 z-50 space-y-2">
      {toasts.map(t => (
        <div
          key={t.id}
          className={`px-6 py-3 rounded-md text-white shadow-lg text-sm ${getBgColor(t.type)}`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
};
