import { lazy, Suspense } from 'react';

// Small messages at the edge of the page. Their code comes in after the page itself.
const load = () => import('sonner');
const Toaster = lazy(() => load().then((s) => ({ default: s.Toaster })));

/** `undo` adds a button that takes the change back. */
export async function say(text, undo) {
  try {
    const { toast } = await load();
    toast(text, undo && { action: { label: 'Undo', onClick: undo } });
  } catch { /* no connection: the page itself already shows the change */ }
}

export const Toasts = () => (
  <Suspense><Toaster position="bottom-center" offset="1.5rem" mobileOffset={{ bottom: '5.25rem' }} toastOptions={{ className: 'toast' }} /></Suspense>
);
