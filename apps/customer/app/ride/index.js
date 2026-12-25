import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useAuth, useLoc } from '../../src/store';
import { getLocation, addressFor, searchPlaces } from '../../src/location';
import MapPin from '../../src/MapPin';
import Guest from '../../src/Guest';
import RideIcon, { DEFAULT_TYPES, seatLabel } from '../../src/RideIcon';
import { ErrorText } from '../../src/ui';
import { colors, modes, radius, shadow, taka } from '../../src/theme';
import { useT, useLang } from '../../src/i18n';
import { useKind } from '../../src/kind';

const M = modes.ride;

// The passenger only says where from and where to. No fare here: every driver quotes his own.
export default function RideStart() {
  useKind('ride');
  const t = useT();
  const lang = useLang((s) => s.lang);
  const router = useRouter();
  const params = useLocalSearchParams();
  const token = useAuth((s) => s.token);
  const browse = useLoc((s) => s.loc);
  const [pickup, setPickup] = useState(null);
  const [drop, setDrop] = useState(null);
  const [fromText, setFromText] = useState('');
  const [toText, setToText] = useState(typeof params.to === 'string' ? params.to : '');
  const [cfg, setCfg] = useState(null);
  const [vt, setVt] = useState(typeof params.vt === 'string' ? params.vt : null);
  const [editing, setEditing] = useState('drop'); // which point the map moves
  const [mapKey, setMapKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fares, setFares] = useState(null); // { [vehicleTypeId]: { min, max } } for this route
  const [fare, setFare] = useState(0);
  const [distance, setDistance] = useState(0);
  const first = useRef(true);

  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const a = await api.get('/rides/active');
        if (a.ride) return router.replace(`/ride/${a.ride._id}`);
        const c = await api.get('/rides/config');
        setCfg(c);
        setVt((v) => (v && c.vehicleTypes.some((x) => String(x._id) === v) ? v : c.vehicleTypes[0]?._id || null));
        // Pickup is always where the phone is right now (not an old saved address); the passenger can edit it.
        let here = await getLocation().catch(() => null);
        if ((!here || here.denied) && browse?.lat) here = { lat: browse.lat, lng: browse.lng };
        if (!here) throw new Error(t('Turn on location to find drivers near you.'));
        const address = await addressFor(here);
        setPickup({ lat: here.lat, lng: here.lng, address });
        setFromText(address);
        setDrop({ lat: here.lat, lng: here.lng, address: '' });
        if (typeof params.to === 'string' && params.to) find(params.to, here);
      } catch (e) { setError(e.message); }
    })();
  }, [token]);

  // The distance fare for every vehicle, whenever the route changes. The customer may offer less, never more.
  const dk = drop && pickup ? `${drop.lat},${drop.lng},${pickup.lat},${pickup.lng}` : '';
  useEffect(() => {
    if (!token || !drop || !pickup || (drop.lat === pickup.lat && drop.lng === pickup.lng)) { setFares(null); return; }
    let live = true;
    const tm = setTimeout(async () => {
      try {
        const d = await api.post('/rides/estimate', { pickup: { lat: pickup.lat, lng: pickup.lng }, drop: { lat: drop.lat, lng: drop.lng } });
        if (live) { setFares(d.fares); setDistance(d.distanceKm); }
      } catch { if (live) setFares(null); }
    }, 700);
    return () => { live = false; clearTimeout(tm); };
  }, [dk, token]);
  const lim = fares && vt ? fares[String(vt)] : null;
  useEffect(() => { if (lim) setFare(lim.est || lim.max); }, [lim?.max, lim?.min, vt]);

  if (!token) return <Guest icon="car-outline" title={t('Ride')} text={t('Log in to book a ride.')} />;

  // Typed place name -> a point on the map (the passenger can still drag the map to fine-tune it).
  const find = async (text, near) => {
    const q = (text || '').trim();
    if (q.length < 3) return;
    try {
      const found = await searchPlaces(q, near || pickup);
      if (!found.length) return setError(t('We could not find that place. Move the map to choose it.'));
      setError('');
      const p = { lat: found[0].lat, lng: found[0].lng };
      setDrop({ ...p, address: found[0].label || q });
      if (found[0].label) setToText(found[0].label);
      setMapKey((k) => k + 1);
    } catch { setError(t('We could not find that place. Move the map to choose it.')); }
  };

  const move = async (p) => {
    if (first.current) { first.current = false; if (!drop?.address) return; }
    const address = await addressFor(p);
    if (editing === 'drop') { setDrop({ ...p, address: address || toText }); if (address) setToText(address); }
    else { setPickup({ ...p, address }); setFromText(address); }
  };

  const remember = async (addr) => {
    try {
      const v = await SecureStore.getItemAsync('ride_recent');
      const list = [addr, ...(v ? JSON.parse(v) : []).filter((x) => x !== addr)].slice(0, 6);
      await SecureStore.setItemAsync('ride_recent', JSON.stringify(list));
    } catch {}
  };

  const request = async () => {
    setBusy(true); setError('');
    try {
      const dropPt = { ...drop, address: toText.trim() || drop.address };
      const pickPt = { ...pickup, address: fromText.trim() || pickup.address };
      const { ride } = await api.post('/rides', { vehicleTypeId: vt, pickup: pickPt, drop: dropPt, offerFare: fare });
      remember(dropPt.address);
      router.replace(`/ride/${ride._id}`);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 52, paddingHorizontal: 12, paddingBottom: 10 }}>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} style={{ width: 44, height: 44, justifyContent: 'center', alignItems: 'center' }}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </Pressable>
      <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text, marginLeft: 4 }}>{t('From where to where')}</Text>
    </View>
  );

  if (!cfg || !pickup) return <View style={{ flex: 1, backgroundColor: colors.page }}>{header}<View style={{ padding: 16 }}><ErrorText>{error}</ErrorText>{error ? null : <Text style={{ color: colors.muted }}>{t('Loading…')}</Text>}</View></View>;
  if (!cfg.enabled) return <View style={{ flex: 1, backgroundColor: colors.page }}>{header}<Text style={{ padding: 20, color: colors.muted }}>{t('Ride service is not available right now.')}</Text></View>;

  const ready = !!vt && !!toText.trim() && !!drop && (drop.lat !== pickup.lat || drop.lng !== pickup.lng) && !!lim && fare >= lim.min && fare <= lim.max;
  const nameOf = (v) => (lang === 'bn' && v.nameBn ? v.nameBn : v.name);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.page }}>
      {header}
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
        <View style={[{ backgroundColor: '#fff', borderRadius: radius.md, padding: 6, marginBottom: 12 }, shadow]}>
          {[['pickup', 'radio-button-on', colors.success, t('From'), fromText, setFromText, null], ['drop', 'location', colors.danger, t('To'), toText, setToText, find]].map(([k, ic, c, label, val, set, submit]) => (
            <Pressable key={k} onPress={() => setEditing(k)} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: editing === k ? M.soft : 'transparent' }}>
              <Ionicons name={ic} size={18} color={c} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ color: colors.muted, fontSize: 12 }}>{label}</Text>
                <TextInput
                  value={val}
                  onChangeText={set}
                  onFocus={() => setEditing(k)}
                  onSubmitEditing={submit ? () => submit(val) : undefined}
                  returnKeyType={submit ? 'search' : 'done'}
                  placeholder={k === 'drop' ? t('Where do you want to go?') : t('Pickup place')}
                  placeholderTextColor={colors.muted}
                  style={{ fontWeight: '700', fontSize: 15, color: colors.text, paddingVertical: 4 }}
                />
              </View>
              {submit ? (
                <Pressable onPress={() => submit(val)} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: M.soft, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="search" size={18} color={M.accent} />
                </Pressable>
              ) : null}
            </Pressable>
          ))}
        </View>
        <MapPin key={`${editing}-${mapKey}`} value={editing === 'drop' ? drop : pickup} onChange={move} height={230} />

        <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, marginTop: 16, marginBottom: 8 }}>{t('Choose a vehicle')}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {cfg.vehicleTypes.map((v) => {
            const on = String(vt) === String(v._id);
            return (
              <Pressable key={v._id} onPress={() => setVt(v._id)} style={{ width: 104, marginRight: 10, alignItems: 'center', paddingVertical: 12, borderRadius: radius.md, backgroundColor: on ? M.soft : '#fff', borderWidth: 2, borderColor: on ? M.accent : '#fff' }}>
                <RideIcon name={v.icon} size={32} color={M.accent} />
                <Text style={{ marginTop: 6, fontWeight: '800', fontSize: 13, color: colors.text }} numberOfLines={1}>{nameOf(v)}</Text>
                {v.showSeats === false ? null : <Text style={{ fontSize: 11, color: colors.muted }}>{seatLabel(v, t)}</Text>}
              </Pressable>
            );
          })}
        </ScrollView>

        {lim ? (
          <View style={[{ backgroundColor: '#fff', borderRadius: radius.md, padding: 14, marginTop: 14 }, shadow]}>
            <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{t('Your fare')}{distance ? <Text style={{ color: colors.muted, fontWeight: '600', fontSize: 13 }}>{`  ·  ${distance.toFixed(1)} km`}</Text> : null}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
              <Pressable accessibilityLabel={t('Less')} onPress={() => setFare((f) => Math.max(lim.min, f - 5))} style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="remove" size={26} color={colors.text} /></Pressable>
              <Text style={{ flex: 1, textAlign: 'center', fontSize: 32, fontWeight: '800', color: M.accent }}>{taka(fare)}</Text>
              <Pressable accessibilityLabel={t('More')} onPress={() => setFare((f) => Math.min(lim.max, f + 5))} style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: fare >= lim.max ? colors.disabled : M.accent, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="add" size={26} color="#fff" /></Pressable>
            </View>
            <Text style={{ color: colors.muted, textAlign: 'center', fontSize: 12, marginTop: 8, lineHeight: 17 }}>{t('Fare for this distance')}: {taka(lim.est || lim.max)}. {t('You can offer less or more.')} {t('Lowest')} {taka(lim.min)} · {t('Highest')} {taka(lim.max)}.</Text>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: M.soft, borderRadius: radius.md, padding: 14, marginTop: 14 }}>
            <Ionicons name="information-circle" size={22} color={M.accent} />
            <Text style={{ flex: 1, marginLeft: 10, color: '#124A5E', fontWeight: '600', lineHeight: 19 }}>{t('Choose where you want to go. Then you can set your fare.')}</Text>
          </View>
        )}

        <ErrorText>{error}</ErrorText>
        <Pressable onPress={ready && !busy ? request : undefined} style={{ marginTop: 14, height: 54, borderRadius: 27, backgroundColor: ready ? M.accent : '#9DB9C4', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{busy ? t('Loading…') : lim ? `${t('Find drivers')} · ${taka(fare)}` : t('Find drivers')}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
