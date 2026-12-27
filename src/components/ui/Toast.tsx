import React from 'react';
import { Award, Sparkles, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  title: string;
  subtitle?: string;
  icon?: 'achievement' | 'info';
}

interface ToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastStack: React.FC<ToastStackProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="toast-stack">
      {toasts.map((t) => (
        <div key={t.id} className="toast-item">
          <div style={{ color: 'var(--accent)', display: 'flex' }}>
            {t.icon === 'achievement' ? <Award size={22} /> : <Sparkles size={20} />}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <strong style={{ fontSize: '0.9rem' }}>{t.title}</strong>
            {t.subtitle && (
              <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                {t.subtitle}
              </span>
            )}
          </div>
          <button className="btn btn-ghost btn-sm" style={{ padding: 4 }} onClick={() => onDismiss(t.id)}>
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
};
