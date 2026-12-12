export async function requestNotificationPermissionIfNeeded(): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'default') {
    try {
      await Notification.requestPermission();
    } catch {
      // Ignore permission request failure in restricted contexts
    }
  }
}

export function showOnlineRestoredNotification(onOpenApp: () => void): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    const notification = new Notification('Internet Restored', {
      body: 'GHbuilder is back online. Tap to switch anytime after your game.',
      icon: '/assets/images/gh_logo_mark.png',
      tag: 'ghbuilder-online-restored',
    });
    notification.onclick = () => {
      window.focus();
      onOpenApp();
      notification.close();
    };
  } catch {
    // Ignore notification creation errors
  }
}
