import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from './api';
import { colors } from './theme';

const cache = {};
// Admin-managed category lists (GET /categories). scope: 'shop' | 'product', kind: 'restaurant' | 'grocery'.
export function useCats(scope, kind) {
  const key = `${scope}|${kind}`;
  const [list, setList] = useState(cache[key] || null);
  useEffect(() => {
    if (!kind || kind === 'pharmacy') return setList([]);
    let on = true;
    api.get(`/categories?scope=${scope}&kind=${kind}`).then((d) => { cache[key] = d.categories; on && setList(d.categories); }).catch(() => on && setList([]));
    return () => { on = false; };
  }, [key]);
  return list;
}

export const catLabel = (c) => `${c.icon ? c.icon + ' ' : ''}${c.nameBn || c.name}`;

// Drop-down. multi: value is an array of English names, with tick boxes. single: value is one English name.
export default function CatSelect({ label, scope, kind, value, onChange, multi = false, filter, placeholder = 'Choose', hint, items }) {
  const fetched = useCats(scope, kind);
  const all = items || fetched;
  const [open, setOpen] = useState(false);
  if (kind === 'pharmacy') return null;
  const list = (all || []).filter((c) => !filter || filter(c));
  const sel = multi ? value || [] : value ? [value] : [];
  const shown = sel.map((n) => { const c = (all || []).find((x) => x.name.toLowerCase() === String(n).toLowerCase()); return c ? catLabel(c) : n; });
  const pick = (c) => {
    if (multi) onChange(sel.includes(c.name) ? sel.filter((x) => x !== c.name) : [...sel, c.name]);
    else { onChange(c.name); setOpen(false); }
  };
  return (
    <View style={{ marginBottom: 12 }}>
      {label ? <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 5 }}>{label}</Text> : null}
      <Pressable onPress={() => setOpen(!open)} style={{ minHeight: 48, borderRadius: 12, borderWidth: open ? 2 : 1, borderColor: open ? colors.primary : colors.border, backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ flex: 1, color: shown.length ? colors.text : colors.muted, fontWeight: shown.length ? '700' : '400' }}>{shown.length ? shown.join(', ') : placeholder}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
      </Pressable>
      {open ? (
        <View style={{ marginTop: 4, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', maxHeight: 280, overflow: 'hidden' }}>
          <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {all === null ? <Text style={{ padding: 12, color: colors.muted }}>Loading…</Text> : null}
            {all && !list.length ? <Text style={{ padding: 12, color: colors.muted }}>No categories yet. The admin adds them.</Text> : null}
            {list.map((c) => {
              const on = sel.some((n) => String(n).toLowerCase() === c.name.toLowerCase());
              return (
                <Pressable key={c.id} onPress={() => pick(c)} style={{ paddingVertical: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: on ? colors.primarySoft : '#fff' }}>
                  {multi ? <Ionicons name={on ? 'checkbox' : 'square-outline'} size={20} color={on ? colors.primary : colors.muted} /> : null}
                  <Text style={{ flex: 1, color: colors.text, fontWeight: on ? '800' : '500' }}>{catLabel(c)}</Text>
                  <Text style={{ color: colors.muted, fontSize: 11 }}>{c.name}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}
      {hint ? <Text style={{ color: colors.muted, fontSize: 11, marginTop: 4 }}>{hint}</Text> : null}
    </View>
  );
}
