import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { api } from './api';
import { useAuth, useLoc } from './store';
import { addressFor } from './location';
import MapPin from './MapPin';
import { Button } from './ui';
import { colors, radius } from './theme';

function Row({ icon, title, sub, onPress, strong }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <Ionicons name={icon} size={20} color={colors.primary} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={{ fontWeight: strong ? '800' : '600', color: strong ? colors.primary : colors.text }}>{title}</Text>
        {sub ? <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={1}>{sub}</Text> : null}
      </View>
    </Pressable>
  );
}

// "Select your location" bottom sheet.
export default function LocationSheet({ visible, onClose, loc, useGpsNow }) {
  const token = useAuth((s) => s.token);
  const setLoc = useLoc((s) => s.setLoc);
  const [text, setText] = useState('');
  const [results, setResults] = useState([]);
  const [saved, setSaved] = useState([]);
  const [pin, setPin] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!visible || !token) return;
    api.get('/auth/addresses').then((d) => setSaved(d.addresses)).catch(() => {});
  }, [visible, token]);

  useEffect(() => {
    if (text.trim().length < 3) return setResults([]);
    const t = setTimeout(async () => {
      try {
        const found = await Location.geocodeAsync(`${text.trim()}, Bangladesh`);
        const withLabel = await Promise.all(
          found.slice(0, 4).map(async (f) => {
            const p = { lat: f.latitude, lng: f.longitude };
            return { ...p, label: (await addressFor(p)) || text.trim() };
          })
        );
        setResults(withLabel);
      } catch {
        setResults([]);
      }
    }, 600);
    return () => clearTimeout(t);
  }, [text]);

  const close = () => {
    setText('');
    setResults([]);
    setPin(null);
    onClose();
  };
  const choose = (l) => {
    setLoc({ lat: l.lat, lng: l.lng, label: l.label });
    close();
  };
  const movePin = async (p) => {
    setPin({ ...p, label: pin?.label || '' });
    setPin({ ...p, label: (await addressFor(p)) || 'Selected location' });
  };
  const gps = async () => {
    setBusy(true);
    await setLoc(null);
    await useGpsNow();
    setBusy(false);
    close();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={close} />
      <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '88%', padding: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>Select your location</Text>
          <Pressable onPress={close}>
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F2F2F4', borderRadius: radius.md, paddingHorizontal: 14, height: 48 }}>
            <Ionicons name="search" size={18} color={colors.muted} />
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Search area, e.g. Gulshan, Dhaka"
              placeholderTextColor={colors.muted}
              style={{ flex: 1, marginLeft: 8, fontSize: 15, color: colors.text }}
            />
          </View>
          {results.map((r, i) => (
            <Row key={i} icon="location-outline" title={r.label} onPress={() => choose(r)} />
          ))}
          <Row icon="locate" strong title={busy ? 'Finding you…' : 'Use my current location'} onPress={gps} />
          {saved.length > 0 && <Text style={{ fontWeight: '800', marginTop: 14, color: colors.muted }}>Saved addresses</Text>}
          {saved.map((a) => (
            <Row
              key={a._id}
              icon="home-outline"
              title={a.label}
              sub={a.line}
              onPress={() => choose({ lat: a.location.coordinates[1], lng: a.location.coordinates[0], label: `${a.label} · ${a.line}` })}
            />
          ))}
          <Text style={{ fontWeight: '800', marginTop: 16, marginBottom: 8, color: colors.muted }}>Or pick on the map</Text>
          {loc ? <MapPin value={pin || loc} onChange={movePin} height={220} /> : <ActivityIndicator color={colors.primary} />}
          {pin ? <Button title={`Deliver here · ${pin.label}`.slice(0, 60)} onPress={() => choose(pin)} style={{ marginTop: 12 }} /> : null}
          <View style={{ height: 20 }} />
        </ScrollView>
      </View>
    </Modal>
  );
}
