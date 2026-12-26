import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from './theme';
import { choosePhoto, uploadPhoto, authSource } from './upload';
import PhotoViewer from './PhotoViewer';

export const Section = ({ title }) => (
  <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 8, marginBottom: 10 }}>{title}</Text>
);

export function StatusPill({ status }) {
  const m = {
    approved: ['Approved', '#0E5A33', '#DDF5E8'],
    pending: ['Waiting for approval', '#5A4300', '#FFF3D6'],
    rejected: ['Rejected', '#C93A3F', '#FDECEC'],
    none: ['Not submitted', colors.muted, colors.field],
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
    Alert.alert('Add photo', 'Where is the photo?', [
      { text: 'Take photo', onPress: () => res(true) },
      { text: 'Gallery', onPress: () => res(false) },
      { text: 'Cancel', style: 'cancel', onPress: () => res(null) },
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

// One KYC document: preview and replace. Once uploaded it can never be removed.
// locked = submitted or approved, so it cannot even be replaced.
export function DocCard({ title, hint, value, onChange, locked }) {
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState(false);
  const pick = async () => {
    if (value) { setView(true); return; }
    await replace();
  };
  const replace = async () => {
    if (value && locked) return;
    try {
      const url = await snapAndUpload({ priv: true, onBusy: setBusy });
      if (url) onChange(url);
    } catch (e) {
      Alert.alert('Could not upload', e.message);
    }
  };
  return (
    <View style={{ backgroundColor: '#fff', borderRadius: radius.md, padding: 14, marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
        <Text style={{ flex: 1, fontSize: 15, fontWeight: '700', color: colors.text }}>{title}</Text>
        {value && locked ? <Ionicons name="lock-closed" size={14} color={colors.muted} style={{ marginRight: 4 }} /> : null}
        {hint ? <Text style={{ fontSize: 12, color: colors.muted, fontWeight: '600' }}>{hint}</Text> : null}
      </View>
      <Pressable onPress={pick} style={{ height: 130, borderRadius: 14, overflow: 'hidden', backgroundColor: '#F7F4ED', borderWidth: value ? 0 : 2, borderStyle: 'dashed', borderColor: '#D9D0BB', alignItems: 'center', justifyContent: 'center' }}>
        {value ? <Image source={authSource(value)} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : (
          <>
            <Ionicons name="camera-outline" size={26} color={colors.primary} />
            <Text style={{ color: colors.muted, fontWeight: '600', marginTop: 6 }}>Tap to add a photo</Text>
          </>
        )}
        {busy ? <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(255,255,255,0.75)', alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.primary} /></View> : null}
      </Pressable>
      <PhotoViewer uri={value} title={title} visible={view} onClose={() => setView(false)} />
      {value && !locked ? (
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
          <Pressable onPress={replace} style={{ flex: 1, height: 42, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontWeight: '700', color: colors.text }}>Replace</Text></Pressable>
        </View>
      ) : null}
      {value ? <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>{locked ? 'Submitted. Tap to view. It stays on file and cannot be removed.' : 'Tap the photo to view it full screen.'}</Text> : null}
    </View>
  );
}
