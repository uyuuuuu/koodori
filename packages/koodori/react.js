'use client';
import { useEffect } from 'react';
import { setupMotion } from './core/index.js';

/** The imports stay inside this condition. Outside it, a bundler writes Studio's files into the production build even if nothing calls them. */
const openStudio = process.env.NODE_ENV === 'development'
  ? async options => {
    const [studio] = await Promise.all([import('./studio/index.js'), import('./studio/studio.css')]);
    return studio.mountStudio(options);
  }
  : null;

function useStudio(options) {
  useEffect(() => {
    let closeStudio, disposed = false;
    openStudio?.(options).then(close => { if (disposed) close(); else closeStudio = close; });
    return () => { disposed = true; closeStudio?.(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Studio is opened once.
  }, []);
}

/** Runs the motions, and adds Studio while developing. Renders nothing. */
export function Koodori() {
  useEffect(() => setupMotion(), []);
  useStudio();
  return null;
}

function Studio() {
  useStudio({ cssOnly: true });
  return null;
}
/** Only Studio, with the motions that are plain CSS. In production it is an empty component, and no motion code is in the bundle. */
export const KoodoriStudio = process.env.NODE_ENV === 'development' ? Studio : () => null;
