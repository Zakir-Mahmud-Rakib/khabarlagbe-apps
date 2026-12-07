import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { getLocation, addressFor } from './location';
import MapPin from './MapPin';
import { Button, ErrorText, Input } from './ui';
import { colors } from './theme';

const LABELS = ['Home', 'Work', 'Other'];

export function Chip({ title, on, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, marginRight: 8, borderWidth: 1.5, borderColor: on ? colors.primary : '#fff', backgroundColor: on ? colors.primary : '#fff' }}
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
      <Text style={{ color: colors.muted, marginBottom: 8 }}>Move the map so the pin sits on your exact spot.</Text>
      {pos ? <MapPin value={pos} onChange={onPick} /> : <View style={{ height: 220, backgroundColor: '#eee', borderRadius: 16 }} />}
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
