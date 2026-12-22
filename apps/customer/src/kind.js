import { useCallback, useRef } from 'react';
import { useFocusEffect } from 'expo-router';
import { create } from 'zustand';
import { applyKind } from './theme';
import { useMode } from './store';

// Screens can pin the colour family (a grocery shop page, a medicine request...). Pins are kept as a stack, so going back restores the one below.
const usePins = create((set) => ({
  pins: [],
  push: (p) => set((s) => ({ pins: [...s.pins, p] })),
  drop: (id) => set((s) => ({ pins: s.pins.filter((x) => x.id !== id) })),
}));

let n = 0;
// Call at the top of every screen. `force` pins the family while the screen is open (undefined = follow the Home tab).
export function useKind(force) {
  const mode = useMode((s) => s.mode);
  const top = usePins((s) => s.pins[s.pins.length - 1]);
  const id = useRef(0);
  if (!id.current) id.current = ++n;
  // The pin only counts while this screen is in front. A screen that stays mounted underneath must not keep its colours.
  useFocusEffect(useCallback(() => {
    if (!force) return undefined;
    usePins.getState().push({ id: id.current, kind: force });
    return () => usePins.getState().drop(id.current);
  }, [force]));
  const kind = force || (top && top.kind) || mode;
  applyKind(kind);
  return kind;
}

// Shop type -> colour family
export const shopKind = (k) => (k === 'grocery' ? 'grocery' : k === 'pharmacy' ? 'medicine' : k ? 'food' : undefined);
