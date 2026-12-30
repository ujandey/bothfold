import {useEffect, useRef} from 'react';

// Runs a DOM/WebGL initialiser once against the element behind the returned ref.
// Those engines manage their own DOM from then on, so the owning component must not re-render it.
export function useInit(init) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || el.dataset.init) return;
    el.dataset.init = '1';
    init(el);
  }, []);
  return ref;
}
