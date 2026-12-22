import React from 'react';
import { Text, TextInput, StyleSheet } from 'react-native';

// Noto Sans Bengali reads clearly at small sizes. Android can't pick a weight from one family name,
// so every Text/TextInput maps its fontWeight to the matching font file.
const FAMILY = { 400: 'NotoSansBengali_400Regular', 500: 'NotoSansBengali_500Medium', 600: 'NotoSansBengali_600SemiBold', 700: 'NotoSansBengali_700Bold' };
const pick = (w) => {
  const n = w === 'bold' ? 700 : w === 'normal' || !w ? 400 : Number(w) || 400;
  if (n >= 800) return FAMILY[700];
  if (n >= 700) return FAMILY[700];
  if (n >= 600) return FAMILY[600];
  if (n >= 500) return FAMILY[500];
  return FAMILY[400];
};

let done = false;
export function applyFont() {
  if (done) return;
  done = true;
  for (const C of [Text, TextInput]) {
    const orig = C.render;
    if (!orig) continue;
    C.render = function render(...args) {
      const el = orig.apply(this, args);
      // Never let the font tweak crash a screen: on anything unexpected, return the plain element.
      try {
        if (!el || !el.props || !React.isValidElement(el)) return el;
        const flat = StyleSheet.flatten(el.props.style) || {};
        if (typeof flat.fontFamily === 'string' && !flat.fontFamily.startsWith('System')) return el;
        const { fontWeight, ...rest } = flat;
        return React.cloneElement(el, { style: { ...rest, fontFamily: pick(fontWeight) } });
      } catch {
        return el;
      }
    };
  }
}
