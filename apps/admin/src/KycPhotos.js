import { useRef, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from './Icon';
import { useAuth } from './store';
import { API_URL } from './config';
import { colors } from './theme';

const src = (u, token) => ({ uri: u.startsWith('http') ? u : API_URL + u, headers: { Authorization: `Bearer ${token}` } });

// Thumbnails of KYC photos; tap one to see it big with zoom, rotate and next/previous.
export default function KycPhotos({ files, thumb = 130 }) {
  const token = useAuth((s) => s.token);
  const { width, height } = useWindowDimensions();
  const [at, setAt] = useState(-1);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const last = useRef(0);
  const side = Math.min(width, height - 220);
  const set = (z) => setZoom(Math.max(1, Math.min(4, z)));
  const go = (n) => { setAt((a) => (a + n + files.length) % files.length); setZoom(1); setRot(0); };
  const close = () => { setAt(-1); setZoom(1); setRot(0); };
  const tap = () => { const now = Date.now(); if (now - last.current < 300) set(zoom > 1 ? 1 : 2.5); last.current = now; };
  const btn = (name, label, on) => <Pressable onPress={on} accessibilityLabel={label} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}><Ionicons name={name} size={24} color="#fff" /></Pressable>;
  const cur = files[at];
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12 }}>
        {files.map(([k, l, u], i) => (
          <Pressable key={k} onPress={() => setAt(i)} style={{ marginRight: 10, width: thumb }}>
            <Image source={src(u, token)} style={{ width: thumb, height: thumb * 0.78, borderRadius: 12, backgroundColor: colors.field }} resizeMode="cover" />
            <Text style={{ fontSize: 11, color: colors.muted, marginTop: 4 }}>{l} · tap to open</Text>
          </Pressable>
        ))}
      </ScrollView>
      <Modal visible={at >= 0} transparent animationType="fade" onRequestClose={close}>
        <View style={{ flex: 1, backgroundColor: 'rgba(8,12,14,0.97)' }}>
          <View style={{ paddingTop: 48, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, color: '#fff', fontWeight: '800', fontSize: 16 }}>{cur ? `${cur[1]}  (${at + 1}/${files.length})` : ''}</Text>
            {btn('close', 'Close', close)}
          </View>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center' }} maximumZoomScale={4} bouncesZoom centerContent>
            <ScrollView horizontal contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center' }}>
              {cur ? <Pressable onPress={tap}><Image source={src(cur[2], token)} resizeMode="contain" style={{ width: side * zoom, height: side * zoom, transform: [{ rotate: `${rot}deg` }] }} /></Pressable> : null}
            </ScrollView>
          </ScrollView>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 14, paddingBottom: 36, paddingTop: 10 }}>
            {btn('chevron-back', 'Previous', () => go(-1))}
            {btn('remove', 'Zoom out', () => set(zoom - 0.75))}
            {btn('add', 'Zoom in', () => set(zoom + 0.75))}
            {btn('refresh', 'Rotate', () => setRot((r) => (r + 90) % 360))}
            {btn('chevron-forward', 'Next', () => go(1))}
          </View>
        </View>
      </Modal>
    </>
  );
}
