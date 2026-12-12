import React from 'react';
import { Globe, Wifi, X } from 'lucide-react';

interface OnlineRestoredBannerProps {
  visible: boolean;
  onOpenApp: () => void;
  onDismiss: () => void;
  className?: string;
}

export const OnlineRestoredBanner: React.FC<OnlineRestoredBannerProps> = ({
  visible,
  onOpenApp,
  onDismiss,
  className = '',
}) => {
  if (!visible) return null;

  return (
    <div
      className={`w-full px-2.5 py-1.5 flex justify-center transition-all duration-200 ${className}`}
      role="status"
      aria-live="polite"
    >
      <div
        className="w-full max-w-[600px] rounded-[18px] bg-[var(--surface)] shadow-lg flex items-center justify-between pl-3 py-2.5 pr-1.5 gap-2"
        style={{ border: '1.5px solid rgba(16, 185, 129, 0.6)' }}
      >
        <div className="flex items-center flex-1 min-w-0">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'rgba(16, 185, 129, 0.16)' }}
          >
            <Wifi className="w-5 h-5" style={{ color: '#10B981' }} />
          </div>
          <div className="ml-2.5 min-w-0">
            <p className="text-sm font-bold text-[var(--on-surface)] truncate">
              Connection Restored
            </p>
            <p className="text-[13.5px] leading-snug text-[var(--on-surface-variant)] truncate">
              GHbuilder is ready whenever you finish.
            </p>
          </div>
        </div>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenApp}
            className="h-11 px-3.5 rounded-xl bg-[var(--on-surface)] text-[var(--surface)] text-sm font-semibold flex items-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition cursor-pointer whitespace-nowrap shrink-0"
            data-testid="banner_open_app_button"
          >
            <Globe className="w-[18px] h-[18px] shrink-0" />
            <span className="whitespace-nowrap">Open App</span>
          </button>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="w-11 h-11 flex items-center justify-center rounded-full text-[var(--on-surface-variant)] hover:bg-[var(--surface-variant)] transition cursor-pointer ml-0.5 shrink-0"
            data-testid="banner_dismiss_button"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
