import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import MapPin from './MapPin';
import { api } from './api';
import { useAuth } from './store';
import { colors, radius } from './theme';

const DEFAULT = { lat: 23.7461, lng: 90.3742 };

// Google (through our server) first, the phone's own geocoder if that is not available.
async function addressFor({ lat, lng }) {
  try {
    if (useAuth.getState().token) {
      const r = await api.get(`/geo/reverse?lat=${lat}&lng=${lng}`);
      if (r && r.address) return r.address;
    }
  } catch {}
  try {
    const [a] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
    if (!a) return '';
    return [a.name, a.street, a.district || a.subregion, a.city].filter(Boolean).join(', ');
  } catch { return ''; }
}

async function searchPlaces(text, near) {
  const q = (text || '').trim();
  if (q.length < 3) return [];
  try {
    const r = await api.get(`/geo/search?q=${encodeURIComponent(q)}${near && near.lat != null ? `&lat=${near.lat}&lng=${near.lng}` : ''}`);
    if (r && r.places && r.places.length) return r.places;
  } catch {}
  try {
    const found = await Location.geocodeAsync(`${q}, Bangladesh`);
    return await Promise.all(found.slice(0, 4).map(async (f) => {
      const p = { lat: f.latitude, lng: f.longitude };
      return { ...p, label: (await addressFor(p)) || q };
    }));
  } catch { return []; }
}

// Shop location: search an address, use GPS, or move the map so the pin sits on the shop.
// onPick({lat,lng,label}) when the owner confirms.
export default function LocationPick({ visible, start, onClose, onPick }) {
  const [text, setText] = useState('');
  const [results, setResults] = useState([]);
  const [pin, setPin] = useState(null); // {lat,lng,label}
  const [center, setCenter] = useState(start || DEFAULT);
  const [busy, setBusy] = useState(false);
  const [mapKey, setMapKey] = useState(0);

  useEffect(() => { if (visible) { setCenter(start || DEFAULT); setPin(null); setText(''); setResults([]); setMapKey((k) => k + 1); } }, [visible]);

  useEffect(() => {
    if (text.trim().length < 3) return setResults([]);
    const t = setTimeout(async () => {
      try {
        setResults(await searchPlaces(text, center));
      } catch { setResults([]); }
    }, 600);
    return () => clearTimeout(t);
  }, [text]);

  const jump = (r) => { setCenter({ lat: r.lat, lng: r.lng }); setPin(r); setResults([]); setText(r.label); setMapKey((k) => k + 1); };
  const gps = async () => {
    setBusy(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const q = { lat: p.coords.latitude, lng: p.coords.longitude };
        jump({ ...q, label: (await addressFor(q)) || 'My location' });
      }
    } catch {} finally { setBusy(false); }
  };
  const moved = async (p) => {
    setPin({ ...p, label: pin?.label || '' });
    setPin({ ...p, label: (await addressFor(p)) || 'Selected location' });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={onClose} />
      <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90%', padding: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>Shop location</Text>
          <Pressable onPress={onClose}><Ionicons name="close" size={24} color={colors.text} /></Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F6F1EC', borderRadius: radius.md, paddingHorizontal: 14, height: 48 }}>
            <Ionicons name="search" size={18} color={colors.muted} />
            <TextInput value={text} onChangeText={setText} placeholder="Search address, e.g. Mohammadpur, Dhaka" placeholderTextColor={colors.muted} style={{ flex: 1, marginLeft: 8, fontSize: 15, color: colors.text }} />
          </View>
          {results.map((r, i) => (
            <Pressable key={i} onPress={() => jump(r)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
              <Ionicons name="location-outline" size={20} color={colors.primary} />
              <Text style={{ flex: 1, marginLeft: 10, color: colors.text, fontWeight: '600' }} numberOfLines={2}>{r.label}</Text>
            </Pressable>
          ))}
          <Pressable onPress={gps} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}>
            <Ionicons name="locate" size={20} color={colors.primary} />
            <Text style={{ marginLeft: 10, color: colors.primary, fontWeight: '800' }}>{busy ? 'Finding you…' : 'Use my current location'}</Text>
          </Pressable>
          <Text style={{ fontWeight: '800', marginTop: 4, marginBottom: 8, color: colors.muted }}>Or move the map so the pin is on your shop</Text>
          <MapPin key={mapKey} value={center} onChange={moved} height={240} />
          {pin ? <Text style={{ marginTop: 10, color: colors.text }} numberOfLines={3}>{pin.label || '…'}</Text> : null}
          <Pressable disabled={!pin} onPress={() => onPick(pin)} style={{ marginTop: 12, height: 50, borderRadius: radius.md, backgroundColor: pin ? colors.primary : '#D9C9BA', alignItems: 'center', justifyContent: 'center' }}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>Use this location</Text>}
          </Pressable>
          <View style={{ height: 20 }} />
        </ScrollView>
      </View>
    </Modal>
  );
}
