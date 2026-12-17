import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useAuth, useLoc } from '../../src/store';
import { getLocation, addressFor } from '../../src/location';
import MapPin from '../../src/MapPin';
import Guest from '../../src/Guest';
import { Button, ErrorText } from '../../src/ui';
import { colors, radius, taka } from '../../src/theme';
import { useT } from '../../src/i18n';

const ICON = { cng: 'car-sport', van: 'bus', bike: 'bicycle', car: 'car' };

// Step 1: choose where to go. Step 2: choose a vehicle and your price. Then the ride screen takes over.
export default function RideStart() {
  const t = useT();
  const router = useRouter();
  const token = useAuth((s) => s.token);
  const browse = useLoc((s) => s.loc);
  const [step, setStep] = useState(1);
  const [pickup, setPickup] = useState(null);
  const [drop, setDrop] = useState(null);
  const [cfg, setCfg] = useState(null);
  const [est, setEst] = useState(null);
  const [vt, setVt] = useState(null);
  const [offer, setOffer] = useState(0);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState('drop'); // which point the map moves

  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const a = await api.get('/rides/active');
        if (a.ride) return router.replace(`/ride/${a.ride._id}`);
        setCfg(await api.get('/rides/config'));
        const here = browse?.lat ? { lat: browse.lat, lng: browse.lng } : await getLocation();
        setPickup({ lat: here.lat, lng: here.lng, address: browse?.label || (await addressFor(here)) });
        setDrop({ lat: here.lat, lng: here.lng, address: '' });
      } catch (e) { setError(e.message); }
    })();
  }, [token]);

  if (!token) return <Guest icon="car-outline" title={t('Ride')} text={t('Log in to book a ride.')} />;

  const move = async (p) => {
    const address = await addressFor(p);
    if (editing === 'drop') setDrop({ ...p, address }); else setPickup({ ...p, address });
  };

  const goEstimate = async () => {
    setError('');
    if (!drop?.address && !drop?.lat) return;
    setBusy(true);
    try {
      const e = await api.post('/rides/estimate', { pickup, drop });
      setEst(e);
      const first = cfg.vehicleTypes.find((v) => e.fares.some((f) => String(f.vehicleType) === String(v._id)));
      if (!first) throw new Error(t('No vehicles available right now'));
      setVt(first._id);
      setOffer(e.fares.find((f) => String(f.vehicleType) === String(first._id)).fare);
      setStep(2);
    } catch (er) { setError(er.message); } finally { setBusy(false); }
  };

  const fareOf = (id) => est?.fares.find((f) => String(f.vehicleType) === String(id))?.fare || 0;
  const pick = (id) => { setVt(id); setOffer(fareOf(id)); };
  const lo = Math.round((fareOf(vt) * (cfg?.minOfferPct || 60)) / 100), hi = Math.round((fareOf(vt) * (cfg?.maxOfferPct || 300)) / 100);
  const bump = (d) => setOffer((o) => Math.min(hi, Math.max(lo, Math.round(o) + d)));

  const request = async () => {
    setBusy(true); setError('');
    try {
      const { ride } = await api.post('/rides', { vehicleTypeId: vt, pickup, drop, offerFare: offer, note });
      router.replace(`/ride/${ride._id}`);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 52, paddingHorizontal: 16, paddingBottom: 10 }}>
      <Pressable onPress={() => (step === 2 ? setStep(1) : router.canGoBack() ? router.back() : router.replace('/home'))} style={{ width: 44, height: 44, justifyContent: 'center' }}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
      </Pressable>
      <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>{step === 1 ? t('Where to?') : t('Choose your ride')}</Text>
    </View>
  );

  if (!cfg || !pickup) return <View style={{ flex: 1, backgroundColor: colors.page }}>{header}<View style={{ padding: 16 }}><ErrorText>{error}</ErrorText>{error ? null : <Text style={{ color: colors.muted }}>{t('Loading…')}</Text>}</View></View>;
  if (!cfg.enabled) return <View style={{ flex: 1, backgroundColor: colors.page }}>{header}<Text style={{ padding: 20, color: colors.muted }}>{t('Ride service is not available right now.')}</Text></View>;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      {header}
      {step === 1 ? (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <View style={{ backgroundColor: '#fff', borderRadius: radius.md, padding: 6, marginBottom: 12 }}>
            {[['pickup', pickup, 'radio-button-on', colors.success, t('Pickup')], ['drop', drop, 'location', colors.danger, t('Drop-off')]].map(([k, p, ic, c, label]) => (
              <Pressable key={k} onPress={() => setEditing(k)} style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 14, backgroundColor: editing === k ? colors.primarySoft : 'transparent' }}>
                <Ionicons name={ic} size={18} color={c} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{label}{editing === k ? ` · ${t('move the map')}` : ''}</Text>
                  <Text style={{ fontWeight: '700', color: colors.text }} numberOfLines={2}>{p?.address || t('Move the map to choose')}</Text>
                </View>
              </Pressable>
            ))}
          </View>
          <MapPin key={editing} value={editing === 'drop' ? drop : pickup} onChange={move} height={320} />
          <ErrorText>{error}</ErrorText>
          <Button title={t('Next')} onPress={goEstimate} loading={busy} disabled={!drop?.address} style={{ marginTop: 14 }} />
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <Text style={{ color: colors.muted, marginBottom: 12 }}>{est.distanceKm.toFixed(1)} km · {Math.round(est.durationMin)} {t('min')}</Text>
          {cfg.vehicleTypes.filter((v) => fareOf(v._id)).map((v) => {
            const on = vt === v._id;
            return (
              <Pressable key={v._id} onPress={() => pick(v._id)} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: radius.md, padding: 14, marginBottom: 10, borderWidth: 2, borderColor: on ? colors.primary : 'transparent' }}>
                <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={ICON[v.icon] || 'car'} size={24} color={colors.primary} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{v.name}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{v.seats} {t('seats')}</Text>
                </View>
                <Text style={{ fontWeight: '800', fontSize: 17, color: colors.text }}>{taka(fareOf(v._id))}</Text>
              </Pressable>
            );
          })}
          <Text style={{ fontWeight: '800', color: colors.text, marginTop: 8, marginBottom: 8 }}>{t('Your price')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: radius.md, padding: 10 }}>
            <Pressable onPress={() => bump(-5)} style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="remove" size={26} color={colors.text} /></Pressable>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 32, fontWeight: '800', color: colors.primary }}>{taka(offer)}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{t('Drivers can accept or counter')}</Text>
            </View>
            <Pressable onPress={() => bump(5)} style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="add" size={26} color="#fff" /></Pressable>
          </View>
          <ErrorText>{error}</ErrorText>
          <Button title={t('Find drivers')} onPress={request} loading={busy} style={{ marginTop: 14 }} />
        </ScrollView>
      )}
    </View>
  );
}
