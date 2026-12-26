import { createContext, useContext, useState } from 'react';
import { AnimatePresence, LazyMotion, MotionConfig } from 'motion/react';
import * as m from 'motion/react-m';

export { AnimatePresence, m };

/** For things that move from one place to another, such as the mark under the current page. */
export const GLIDE = { type: 'spring', visualDuration: 0.3, bounce: 0.15 };
/** For things that appear. Leaving is always quicker than arriving. */
export const APPEAR = { duration: 0.24, ease: [0.2, 0.8, 0.2, 1] };
export const LEAVE = { duration: 0.12, ease: 'easeIn' };

const Ready = createContext(false);
/** Hides something before it appears, but only when the effects have loaded. Without them everything is simply there. */
export const useStart = (hidden) => useContext(Ready) && hidden;

/** The effects come in after the first page, so they never keep a learner waiting. People who ask for less motion only get fades. */
export function Motion({ children }) {
  const [ready, setReady] = useState(false);
  const [load] = useState(() => () => import('./motionFeatures.js').then(
    (f) => { setReady(true); return f.default; },
    () => new Promise(() => {}), // no connection: the page works without effects
  ));
  return (
    <LazyMotion features={load} strict>
      <MotionConfig reducedMotion="user" transition={APPEAR}><Ready value={ready}>{children}</Ready></MotionConfig>
    </LazyMotion>
  );
}

/** A number that rolls to its next value. */
export function Roll({ value }) {
  const from = useStart({ y: '70%', opacity: 0 });
  return (
    <span className="roll">
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span key={value} initial={from} animate={{ y: 0, opacity: 1 }} exit={{ y: '-70%', opacity: 0, transition: LEAVE }}>{value}</m.span>
      </AnimatePresence>
    </span>
  );
}
