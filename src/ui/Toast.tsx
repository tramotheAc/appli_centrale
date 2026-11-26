import { useEffect, useState } from 'react';
import { useStore } from '../etat/store';

/** Notification brève en bas d'écran (lien copié, outil ouvert, export). */
export function Toast() {
  const toast = useStore((s) => s.toast);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!toast) return;
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 4600);
    return () => clearTimeout(t);
  }, [toast]);
  return (
    <div className={`toast${visible ? ' visible' : ''}`} role="status" aria-live="polite">
      {toast && <>{toast.texte}{toast.code && <code>{toast.code}</code>}</>}
    </div>
  );
}
