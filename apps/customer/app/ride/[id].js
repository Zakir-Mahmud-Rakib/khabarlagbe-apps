import { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { getSocket } from '../../src/socket';
import OsmMap from '../../src/OsmMap';
import { Button, ErrorText } from '../../src/ui';
import { colors, radius, taka } from '../../src/theme';
import { useT } from '../../src/i18n';

const ll = (p) => (p?.coordinates ? { lat: p.coordinates[1], lng: p.coordinates[0] } : null);
const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;

export default function RideScreen() {
  const t = useT();
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [ride, setRide] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [now, setNow] = useState(Date.now());
  const [driverPos, setDriverPos] = useState(null);
  const [stars, setStars] = useState(0);

  const load = useCallback(async () => {
    try { const d = await api.get(`/rides/${id}`); setRide(d.ride); setError(''); } catch (e) { setError(e.message); }
  }, [id]);

  useEffect(() => {
    load();
    const s = getSocket();
    s?.emit('ride:watch', { rideId: id });
    const on = () => load();
    const pos = (p) => p && setDriverPos({ lat: p.lat, lng: p.lng });
    s?.on('ride:update', on); s?.on('driver:location', pos);
    const poll = setInterval(load, 6000);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => { s?.off('ride:update', on); s?.off('driver:location', pos); clearInterval(poll); clearInterval(tick); };
  }, [id]);

  const run = async (key, fn) => { setBusy(key); try { await fn(); await load(); } catch (e) { Alert.alert(t('Could not complete'), e.message); } finally { setBusy(''); } };
  const skew = ride ? Date.now() - ride.serverNow : 0; // phone clock vs server clock
  const left = ride ? new Date(ride.expiresAt).getTime() - (now - skew) : 0;

  if (!ride) return <View style={{ flex: 1, backgroundColor: colors.page, padding: 20, paddingTop: 70 }}><ErrorText>{error}</ErrorText><Text style={{ color: colors.muted }}>{t('Loading…')}</Text></View>;

  const open = ride.status === 'searching';
  const live = ['accepted', 'arrived', 'ongoing'].includes(ride.status);
  const markers = [
    ll(ride.pickup?.location) && { id: 'p', ...ll(ride.pickup.location), color: '#2DB36B', label: t('Pickup') },
    ll(ride.drop?.location) && { id: 'd', ...ll(ride.drop.location), color: '#C93A3F', label: t('Drop-off') },
    live && (driverPos || ll(ride.driver?.driver?.location)) && { id: 'drv', ...(driverPos || ll(ride.driver.driver.location)), color: '#BF5600', label: ride.driver?.name?.split(' ')[0] },
  ].filter(Boolean);

  const title = { searching: t('Finding your driver…'), accepted: t('Your driver is on the way'), arrived: t('Your driver has arrived'), ongoing: t('On your trip'), completed: t('You have arrived'), cancelled: t('Ride cancelled'), expired: t('No driver found') }[ride.status];
  const cancel = () => Alert.alert(t('Cancel this ride?'), '', [{ text: t('Keep ride'), style: 'cancel' }, { text: t('Cancel ride'), style: 'destructive', onPress: () => run('cancel', () => api.post(`/rides/${id}/cancel`, {})) }]);
  const changeOffer = (d) => run('offer', () => api.patch(`/rides/${id}/offer`, { offerFare: Math.round(ride.offerFare + d) }));

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <View style={{ height: 250 }}>
        <OsmMap center={ll(ride.pickup.location)} zoom={14} markers={markers} fit />
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} style={{ position: 'absolute', top: 48, left: 14, width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', elevation: 3 }}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
      </View>
      <ScrollView style={{ flex: 1, marginTop: -18, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>{title}</Text>
        <Text style={{ color: colors.muted, marginTop: 2, marginBottom: 14 }}>{ride.vehicleType?.name} · {ride.distanceKm?.toFixed(1)} km · #{ride.rideNo}</Text>
        <ErrorText>{error}</ErrorText>

        {open ? (
          <>
            <View style={{ backgroundColor: '#fff', borderRadius: radius.md, padding: 14, marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{t('Your price')}</Text>
                  <Text style={{ fontSize: 26, fontWeight: '800', color: colors.primary }}>{taka(ride.offerFare)}</Text>
                </View>
                <Pressable onPress={() => changeOffer(-5)} disabled={!!busy} style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center', marginRight: 8 }}><Ionicons name="remove" size={22} color={colors.text} /></Pressable>
                <Pressable onPress={() => changeOffer(5)} disabled={!!busy} style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="add" size={22} color="#fff" /></Pressable>
              </View>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>{t('Raise your price to get a driver faster.')} · {t('Request closes in')} {clock(Math.max(0, left))}</Text>
            </View>
            {ride.bids.length === 0 ? <Text style={{ color: colors.muted, textAlign: 'center', marginVertical: 18 }}>{t('Waiting for driver offers…')}</Text> : null}
            {ride.bids.map((b) => {
              const valid = Math.max(0, ride.settings.bidValidSeconds - Math.floor(((now - skew) - new Date(b.at).getTime()) / 1000));
              return (
                <View key={b._id} style={{ backgroundColor: '#fff', borderRadius: radius.md, padding: 14, marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{b.driver?.name}</Text>
                      <Text style={{ color: colors.muted, fontSize: 12 }}>★ {b.driver?.driver?.ratingCount ? Number(b.driver.driver.rating).toFixed(1) : t('New')} · {b.driver?.driver?.vehicleModel || ''} {b.driver?.driver?.plate || ''} · {b.etaMin} {t('min away')}</Text>
                    </View>
                    <Text style={{ fontWeight: '800', fontSize: 20, color: colors.text }}>{taka(b.fare)}</Text>
                  </View>
                  <Button small title={`${t('Accept')} · ${valid}s`} onPress={() => run('acc' + b._id, () => api.post(`/rides/${id}/accept`, { bidId: b._id }))} loading={busy === 'acc' + b._id} style={{ marginTop: 10 }} />
                </View>
              );
            })}
            <Button variant="danger" title={t('Cancel request')} onPress={cancel} style={{ marginTop: 6 }} />
          </>
        ) : null}

        {live ? (
          <>
            <View style={{ backgroundColor: '#fff', borderRadius: radius.md, padding: 14, marginBottom: 12 }}>
              <Text style={{ fontWeight: '800', fontSize: 18, color: colors.text }}>{ride.driver?.name}</Text>
              <Text style={{ color: colors.muted, marginTop: 2 }}>★ {ride.driver?.driver?.ratingCount ? Number(ride.driver.driver.rating).toFixed(1) : t('New')} · {ride.driver?.driver?.vehicleModel || ''} {ride.driver?.driver?.plate || ''}</Text>
              <Text style={{ fontWeight: '800', fontSize: 22, color: colors.primary, marginTop: 8 }}>{taka(ride.finalFare)} <Text style={{ fontSize: 13, color: colors.muted, fontWeight: '600' }}>{t('pay the driver in cash')}</Text></Text>
            </View>
            {ride.status !== 'ongoing' ? (
              <View style={{ backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: 16, marginBottom: 12, alignItems: 'center' }}>
                <Text style={{ color: colors.muted }}>{t('Tell the driver this code to start the trip')}</Text>
                <Text style={{ fontSize: 40, fontWeight: '800', letterSpacing: 10, color: colors.primary, marginTop: 4 }}>{ride.startCode}</Text>
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {ride.driver?.phone ? <Button variant="outline" title={t('Call driver')} onPress={() => Linking.openURL(`tel:${ride.driver.phone}`)} style={{ flex: 1 }} /> : null}
              {ride.status !== 'ongoing' ? <Button variant="danger" title={t('Cancel')} onPress={cancel} style={{ flex: 1 }} /> : null}
            </View>
          </>
        ) : null}

        {ride.status === 'completed' ? (
          <View style={{ backgroundColor: '#fff', borderRadius: radius.md, padding: 16, alignItems: 'center' }}>
            <Text style={{ color: colors.muted }}>{t('Total fare')}</Text>
            <Text style={{ fontSize: 34, fontWeight: '800', color: colors.text }}>{taka(ride.finalFare)}</Text>
            {ride.rating ? <Text style={{ marginTop: 10, color: colors.muted }}>{t('Thanks for rating')}: {'★'.repeat(ride.rating)}</Text> : (
              <>
                <Text style={{ marginTop: 14, fontWeight: '700', color: colors.text }}>{t('Rate your driver')}</Text>
                <View style={{ flexDirection: 'row', marginVertical: 8 }}>
                  {[1, 2, 3, 4, 5].map((n) => <Pressable key={n} onPress={() => setStars(n)} style={{ padding: 4 }}><Ionicons name={n <= stars ? 'star' : 'star-outline'} size={34} color={colors.accent} /></Pressable>)}
                </View>
                <Button title={t('Send rating')} onPress={() => run('rate', () => api.post(`/rides/${id}/rate`, { rating: stars }))} loading={busy === 'rate'} disabled={!stars} style={{ alignSelf: 'stretch' }} />
              </>
            )}
          </View>
        ) : null}

        {ride.status === 'cancelled' || ride.status === 'expired' ? (
          <Button title={t('Request again')} onPress={() => router.replace('/ride')} />
        ) : null}
      </ScrollView>
    </View>
  );
}
