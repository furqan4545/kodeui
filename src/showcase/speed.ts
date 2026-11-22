import { createContext, useContext, useEffect, useState } from 'react';

/**
 * Showcase playback speed. 1 = real time, 0.25 = slow motion for recording.
 * CSS animations are slowed by the shell (playbackRate). Anything driven by
 * requestAnimationFrame must read useSpeed() and pass it on as `timeScale`.
 */
export const SpeedContext = createContext(1);
export const useSpeed = () => useContext(SpeedContext);

/** Query params of the current demo route: `#/bloom-wall?active=1` -> get('active') === '1'. */
export function readDemoParams(): URLSearchParams {
  const hash = typeof location === 'undefined' ? '' : location.hash;
  const q = hash.indexOf('?');
  return new URLSearchParams(q >= 0 ? hash.slice(q + 1) : '');
}
export function useDemoParams(): URLSearchParams {
  const [params, setParams] = useState(readDemoParams);
  useEffect(() => {
    const on = () => setParams(readDemoParams());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return params;
}
