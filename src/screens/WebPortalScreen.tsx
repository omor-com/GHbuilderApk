import React, { useEffect, useState } from 'react';
import { Gamepad2, WifiOff } from 'lucide-react';
import { ALLOWED_HOST, MAIN_WEBSITE_URL } from '../data/constants';
import {
  downloadWithPersistentFolder,
  isAllowedDownloadUrl,
} from '../data/downloadManager';

interface WebPortalScreenProps {
  isOnline: boolean;
  onOpenOfflineArcade: () => void;
}

interface DownloadToast {
  message: string;
  isError?: boolean;
}

export const WebPortalScreen: React.FC<WebPortalScreenProps> = ({
  isOnline,
  onOpenOfflineArcade,
}) => {
  const [hasConnectionError, setHasConnectionError] = useState<boolean>(!isOnline);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [downloadToast, setDownloadToast] = useState<DownloadToast | null>(null);

  useEffect(() => {
    if (!isOnline) {
      setHasConnectionError(true);
    } else {
      setHasConnectionError(false);
    }
  }, [isOnline]);

  useEffect(() => {
    if (!downloadToast) return;
    const timer = window.setTimeout(() => setDownloadToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [downloadToast]);

  // Listen for download requests from ghbuilder.web.app (APK, AAB, media, GitHub Classic API)
  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      try {
        const originHost = new URL(event.origin).hostname.toLowerCase();
        if (originHost !== ALLOWED_HOST) return;
      } catch {
        return;
      }

      const payload = event.data as
        | { type?: string; action?: string; url?: string; filename?: string }
        | null
        | undefined;
      if (!payload || typeof payload !== 'object') return;

      const isDownloadMsg =
        payload.type === 'GHBUILDER_DOWNLOAD' || payload.action === 'download';
      if (!isDownloadMsg || typeof payload.url !== 'string') return;
      if (!isAllowedDownloadUrl(payload.url)) return;

      try {
        setDownloadToast({ message: 'Downloading…' });
        const result = await downloadWithPersistentFolder(
          payload.url,
          payload.filename
        );
        setDownloadToast({
          message: result.folderName
            ? `Saved ${result.filename} to ${result.folderName}`
            : `Downloaded ${result.filename}`,
        });
      } catch {
        setDownloadToast({
          message: 'Download cancelled or failed',
          isError: true,
        });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleRetry = () => {
    if (isOnline) {
      setHasConnectionError(false);
      setReloadNonce((n) => n + 1);
    }
  };

  return (
    <div className="relative w-full h-full bg-[var(--bg)] overflow-hidden">
      {/* 100% pure full-bleed portal matching Android WebView */}
      <iframe
        key={reloadNonce}
        src={MAIN_WEBSITE_URL}
        title="GHbuilder"
        className="w-full h-full border-0 block bg-[var(--bg)]"
        allow="clipboard-read; clipboard-write; fullscreen; autoplay"
        onError={() => setHasConnectionError(true)}
      />

      {/* Non-intrusive download toast when saving APK/AAB/media to chosen folder */}
      {downloadToast && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-30 px-4 py-2.5 rounded-xl bg-[var(--on-surface)] text-[var(--surface)] text-sm font-medium shadow-lg whitespace-nowrap">
          {downloadToast.message}
        </div>
      )}

      {/* Crisp Play Store Black & White Fallback Overlay ONLY on offline / connection error */}
      {hasConnectionError && (
        <div className="absolute inset-0 bg-[var(--bg)] flex items-center justify-center p-6 z-20">
          <div className="w-full max-w-[400px] rounded-3xl bg-[var(--surface)] border border-[var(--outline)] p-7 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-full bg-[var(--surface-variant)] flex items-center justify-center">
              <WifiOff className="w-[30px] h-[30px] text-[var(--on-surface)]" />
            </div>

            <h2 className="font-display text-[22px] leading-[28px] font-bold text-[var(--on-surface)] mt-[18px]">
              {isOnline ? 'Connection Interrupted' : 'You Are Offline'}
            </h2>

            <p className="text-[13.5px] leading-[19px] text-[var(--on-surface-variant)] mt-2">
              {isOnline
                ? 'Unable to load GHbuilder right now. Please try again.'
                : 'No internet connection detected. Play four built-in games while waiting.'}
            </p>

            <div className="w-full mt-[22px] flex flex-col gap-2.5">
              {!isOnline && (
                <button
                  type="button"
                  onClick={onOpenOfflineArcade}
                  className="w-full h-[50px] rounded-[14px] bg-[var(--on-surface)] text-[var(--surface)] font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition cursor-pointer"
                  data-testid="error_open_arcade_button"
                >
                  <Gamepad2 className="w-5 h-5" />
                  <span>Play Offline Games</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleRetry}
                className="w-full h-12 rounded-[14px] border border-[var(--outline)] bg-transparent text-[var(--on-surface)] font-semibold text-sm flex items-center justify-center hover:bg-[var(--surface-variant)] active:scale-[0.98] transition cursor-pointer"
                data-testid="error_retry_button"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
