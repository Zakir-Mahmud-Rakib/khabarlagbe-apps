import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from './theme';
import { choosePhoto, uploadPhoto, authSource } from './upload';
import { tr } from './i18n';
import PhotoViewer from './PhotoViewer';

export const Section = ({ title }) => (
  <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 8, marginBottom: 10 }}>{title}</Text>
);

export function StatusPill({ status }) {
  const m = {
    approved: [tr('approved'), '#0E5A33', '#DDF5E8'],
    pending: [tr('pendingS'), '#0E2F38', '#E3F1F6'],
    rejected: [tr('rejectedS'), '#C93A3F', '#FDECEC'],
    none: [tr('notSubmitted'), '#6B4B00', '#FFF1D6'],
  }[status || 'none'];
  return (
    <View style={{ backgroundColor: m[2], borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' }}>
      <Text style={{ color: m[1], fontWeight: '700', fontSize: 12 }}>{m[0]}</Text>
    </View>
  );
}

export function Chips({ items, value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
      {items.map(([k, label]) => (
        <Pressable
          key={k}
          onPress={() => onChange(k)}
          style={{ flex: 1, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: value === k ? colors.primary : '#fff', borderWidth: 1, borderColor: value === k ? colors.primary : colors.border }}
        >
          <Text style={{ fontWeight: '700', color: value === k ? '#fff' : colors.text }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// Asks camera or gallery, uploads, returns the new url (or null).
export async function snapAndUpload({ priv = false, square = false, width = 1200, onBusy }) {
  const camera = await new Promise((res) =>
    Alert.alert(tr('addPhoto'), tr('whereIsPhoto'), [
      { text: tr('takePhoto'), onPress: () => res(true) },
      { text: tr('gallery'), onPress: () => res(false) },
      { text: tr('cancel'), style: 'cancel', onPress: () => res(null) },
    ], { cancelable: true, onDismiss: () => res(null) })
  );
  if (camera === null) return null;
  const uri = await choosePhoto({ camera, square });
  if (!uri) return null;
  onBusy && onBusy(true);
  try {
    return await uploadPhoto(uri, { priv, width });
  } finally {
    onBusy && onBusy(false);
  }
}

// One KYC document as a coloured tile. Once uploaded it can never be removed; locked = submitted or approved.
export function DocTile({ title, value, onChange, locked, bg, fg, border }) {
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState(false);
  const done = !!value;
  const pick = async () => {
    if (done) { setView(true); return; } // tap a sent photo to see it full screen
    await replace();
  };
  const replace = async () => {
    if (done && locked) return;
    try {
      const url = await snapAndUpload({ priv: true, onBusy: setBusy });
      if (url) onChange(url);
    } catch (e) {
      Alert.alert(tr('uploadFail'), e.message);
    }
  };
  return (
    <Pressable onPress={pick} onLongPress={done && !locked ? replace : undefined} accessibilityLabel={title} style={{ width: '48%', height: 112, borderRadius: 20, backgroundColor: done ? '#DDF5E8' : bg, borderWidth: 1.5, borderStyle: done ? 'solid' : 'dashed', borderColor: done ? '#DDF5E8' : border, alignItems: 'center', justifyContent: 'center', padding: 8 }}>
      {busy ? <ActivityIndicator color={fg} /> : <Ionicons name={done ? (locked ? 'lock-closed' : 'checkmark-circle') : 'camera-outline'} size={30} color={done ? '#0E5A33' : fg} />}
      <Text style={{ color: done ? '#0E5A33' : fg, fontWeight: '700', fontSize: 13, marginTop: 6, textAlign: 'center' }}>{title}</Text>
      <Text style={{ color: done ? '#0E5A33' : fg, fontSize: 12, marginTop: 2 }}>{done ? tr('submittedTile') : tr('snapTile')}</Text>
      <PhotoViewer uri={value} title={title} visible={view} onClose={() => setView(false)} />
    </Pressable>
  );
}
