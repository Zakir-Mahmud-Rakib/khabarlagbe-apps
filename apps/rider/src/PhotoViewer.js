import { useRef, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { authSource } from './upload';

// Full-screen photo: tap to zoom in, double tap to reset, buttons for zoom and rotate. Works for private KYC photos too.
export default function PhotoViewer({ uri, title, visible, onClose }) {
  const { width, height } = useWindowDimensions();
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const last = useRef(0);
  const side = Math.min(width, height - 160);
  const set = (z) => setZoom(Math.max(1, Math.min(4, z)));
  const tap = () => {
    const now = Date.now();
    if (now - last.current < 300) set(zoom > 1 ? 1 : 2.5);
    last.current = now;
  };
  const close = () => { setZoom(1); setRot(0); onClose(); };
  const btn = (name, label, on) => (
    <Pressable onPress={on} accessibilityLabel={label} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={name} size={24} color="#fff" />
    </Pressable>
  );
  return (
    <Modal visible={!!visible} transparent animationType="fade" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: 'rgba(8,12,14,0.96)' }}>
        <View style={{ paddingTop: 48, paddingHorizontal: 16, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16, flex: 1 }} numberOfLines={1}>{title || ''}</Text>
          {btn('close', 'Close', close)}
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center' }} maximumZoomScale={4} minimumZoomScale={1} bouncesZoom centerContent>
          <ScrollView horizontal contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Pressable onPress={tap}>
              <Image source={authSource(uri)} resizeMode="contain" style={{ width: side * zoom, height: side * zoom, transform: [{ rotate: `${rot}deg` }] }} />
            </Pressable>
          </ScrollView>
        </ScrollView>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16, paddingBottom: 36, paddingTop: 10 }}>
          {btn('remove', 'Zoom out', () => set(zoom - 0.75))}
          {btn('add', 'Zoom in', () => set(zoom + 0.75))}
          {btn('refresh', 'Rotate', () => setRot((r) => (r + 90) % 360))}
        </View>
      </View>
    </Modal>
  );
}
