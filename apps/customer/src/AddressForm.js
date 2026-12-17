import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { getLocation, addressFor } from './location';
import MapPin from './MapPin';
import { Button, ErrorText, Input } from './ui';
import { colors } from './theme';

const LABELS = ['Home', 'Work', 'Other'];

export function Chip({ title, on, onPress, tint }) {
  const c = tint || colors.primary;
  return (
    <Pressable
      onPress={onPress}
      style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, marginRight: 8, borderWidth: 1.5, borderColor: on ? c : '#fff', backgroundColor: on ? c : '#fff' }}
    >
      <Text style={{ fontWeight: '700', color: on ? '#fff' : colors.text }}>{title}</Text>
    </Pressable>
  );
}

// Add / edit one saved address.
export default function AddressForm({ initial, onSave, onCancel, busy, error }) {
  const [label, setLabel] = useState(initial?.label || 'Home');
  const [pos, setPos] = useState(initial ? { lat: initial.location.coordinates[1], lng: initial.location.coordinates[0] } : null);
  const [line, setLine] = useState(initial?.line || '');
  const [details, setDetails] = useState(initial?.details || '');
  const [receiverName, setReceiverName] = useState(initial?.receiverName || '');
  const [receiverPhone, setReceiverPhone] = useState(initial?.receiverPhone || '');
  const [isDefault, setIsDefault] = useState(!!initial?.isDefault);
  const [edited, setEdited] = useState(!!initial);
  const [mapKey, setMapKey] = useState(0);
  const [text, setText] = useState('');
  const [results, setResults] = useState([]);
  const [finding, setFinding] = useState(false);

  // search an area by name (same as the location sheet)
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

  // move the pin (and the address line) to a searched / GPS place
  const jump = (p, label) => {
    setPos({ lat: p.lat, lng: p.lng });
    setLine(label || '');
    setEdited(false);
    setMapKey((k) => k + 1); // re-centre the map on the new spot
    setText('');
    setResults([]);
  };
  const useGps = async () => {
    setFinding(true);
    const l = await getLocation();
    if (l.denied) {
      setFinding(false);
      return Alert.alert('Location is off', 'Allow location for this app (Settings) to use your current location.');
    }
    jump(l, await addressFor(l));
    setFinding(false);
  };

  useEffect(() => {
    if (pos) return;
    (async () => {
      const l = await getLocation();
      setPos({ lat: l.lat, lng: l.lng });
      if (!l.denied) setLine(await addressFor(l));
    })();
  }, []);

  const onPick = async (p) => {
    setPos(p);
    if (!edited) setLine((await addressFor(p)) || '');
  };

  return (
    <View>
      <View style={{ flexDirection: 'row', marginBottom: 14 }}>
        {LABELS.map((l) => (
          <Chip key={l} title={l} on={label === l} onPress={() => setLabel(l)} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 14, height: 48, marginBottom: 4 }}>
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
        <Pressable key={i} onPress={() => jump(r, r.label)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <Ionicons name="location-outline" size={18} color={colors.primary} />
          <Text style={{ flex: 1, marginLeft: 10, color: colors.text }} numberOfLines={2}>{r.label}</Text>
        </Pressable>
      ))}
      <Pressable onPress={useGps} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}>
        {finding ? <ActivityIndicator color={colors.primary} /> : <Ionicons name="locate" size={20} color={colors.primary} />}
        <Text style={{ marginLeft: 10, fontWeight: '800', color: colors.primary }}>{finding ? 'Finding you…' : 'Use my current location'}</Text>
      </Pressable>
      <Text style={{ color: colors.muted, marginBottom: 8 }}>Move the map so the pin sits on your exact spot.</Text>
      {pos ? <MapPin key={mapKey} value={pos} onChange={onPick} /> : <View style={{ height: 220, backgroundColor: '#eee', borderRadius: 16 }} />}
      <View style={{ height: 14 }} />
      <Input value={line} onChangeText={(t) => { setLine(t); setEdited(true); }} placeholder="Road, area" multiline style={{ height: 70, paddingTop: 14 }} />
      <Input value={details} onChangeText={setDetails} placeholder="House / floor / landmark" />
      <Input value={receiverName} onChangeText={setReceiverName} placeholder="Receiver name (optional)" />
      <Input value={receiverPhone} onChangeText={setReceiverPhone} placeholder="Receiver phone (optional)" keyboardType="phone-pad" />
      <Pressable onPress={() => setIsDefault(!isDefault)} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
        <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: colors.primary, backgroundColor: isDefault ? colors.primary : '#fff', marginRight: 10 }} />
        <Text style={{ color: colors.text }}>Make this my default address</Text>
      </Pressable>
      <ErrorText>{error}</ErrorText>
      <View style={{ flexDirection: 'row' }}>
        {onCancel ? <Button title="Cancel" variant="outline" onPress={onCancel} style={{ flex: 1, marginRight: 10 }} /> : null}
        <Button
          title="Save address"
          style={{ flex: 1 }}
          loading={busy}
          disabled={!pos || !line.trim()}
          onPress={() => onSave({ label, line: line.trim(), details: details.trim(), receiverName: receiverName.trim(), receiverPhone: receiverPhone.trim(), lat: pos.lat, lng: pos.lng, isDefault })}
        />
      </View>
    </View>
  );
}
