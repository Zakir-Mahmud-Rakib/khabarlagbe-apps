import { qtyText } from '../src/units';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../src/api';
import { getLocation, addressFor, searchPlaces } from '../src/location';
import { useAuth, useCart, useLoc } from '../src/store';
import { PAYMENT_RETURN } from '../src/config';
import { Button, ErrorText, Input } from '../src/ui';
import MapPin from '../src/MapPin';
import { Chip } from '../src/AddressForm';
import { colors, radius, shadow, taka } from '../src/theme';
import { useT } from '../src/i18n';
import { useKind, shopKind } from '../src/kind';

const METHODS = [
  { id: 'cod', title: 'Cash on delivery', sub: 'Pay the rider when your order arrives', icon: 'cash-outline' },
  { id: 'eps', title: 'Pay online (EPS)', sub: 'Card, mobile banking, net banking', icon: 'card-outline' },
];

const TIPS = [10, 20, 30, 50, 100];

export default function Checkout() {
  const t = useT();
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const token = useAuth((s) => s.token);
  const ready = useAuth((s) => s.ready);
  const { items, restaurant, clear } = useCart();
  useKind(shopKind(restaurant?.kind));
  const subtotal = items.reduce((s, x) => s + x.unitPrice * x.quantity, 0);

  const [loc, setLoc] = useState(null);
  const [line, setLine] = useState('');
  const [phone, setPhone] = useState(user?.phone || '');
  const [note, setNote] = useState('');
  const [method, setMethod] = useState('cod');
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState([]);
  const [pickedId, setPickedId] = useState(null);
  const [details, setDetails] = useState('');
  const [saveLabel, setSaveLabel] = useState('');
  const [edited, setEdited] = useState(false);
  const [mapKey, setMapKey] = useState(0);
  const [text, setText] = useState('');
  const [results, setResults] = useState([]);
  const [finding, setFinding] = useState(false);
  const [tip, setTip] = useState(0);
  const [custom, setCustom] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponMsg, setCouponMsg] = useState('');
  const [offers, setOffers] = useState([]);
  const [useWallet, setUseWallet] = useState(false);
  const [preview, setPreview] = useState(null);
  // "deliver later": null = as soon as possible
  const closedNow = restaurant?.isOpen === false;
  const [later, setLater] = useState(restaurant?.isOpen === false);
  const [dayIdx, setDayIdx] = useState(0);
  const [slot, setSlot] = useState(null);
  const [period, setPeriod] = useState(null);

  useEffect(() => {
    if (ready && !token) router.replace({ pathname: '/login', params: { next: '/checkout' } });
  }, [ready, token]);

  const useSaved = (a) => {
    setPickedId(a._id);
    setLoc({ lat: a.location.coordinates[1], lng: a.location.coordinates[0] });
    setLine(a.line);
    setDetails(a.details || '');
    if (a.receiverPhone) setPhone(a.receiverPhone);
    setEdited(true);
    setSaveLabel('');
  };

  const useGps = async () => {
    const l = await getLocation();
    if (l.denied) {
      // do not quietly deliver to the default Dhaka point: ask the customer to choose a place
      setError(t('Location is off. Search your area above, or allow location in Settings.'));
      return;
    }
    setError('');
    setLoc({ lat: l.lat, lng: l.lng });
    setLine(await addressFor(l));
  };

  useEffect(() => {
    if (!token) return;
    api
      .get('/auth/addresses')
      .then(async ({ addresses }) => {
        setSaved(addresses);
        // the place picked on Home comes first; then the default saved address; then GPS
        const home = useLoc.getState().loc;
        const near = home && addresses.find((a) => Math.abs(a.location.coordinates[1] - home.lat) < 0.0005 && Math.abs(a.location.coordinates[0] - home.lng) < 0.0005);
        const d = near || addresses.find((a) => a.isDefault) || addresses[0];
        if (home && !near) {
          setLoc({ lat: home.lat, lng: home.lng });
          setLine(home.label || (await addressFor(home)) || '');
          setEdited(!!home.label);
        } else if (d) useSaved(d);
        else useGps();
      })
      .catch(useGps);
  }, [token]);

  useEffect(() => {
    if (text.trim().length < 3) return setResults([]);
    const t = setTimeout(async () => {
      try {
        setResults(await searchPlaces(text, loc));
      } catch {
        setResults([]);
      }
    }, 600);
    return () => clearTimeout(t);
  }, [text]);

  const jump = (p, label) => {
    setLoc({ lat: p.lat, lng: p.lng });
    setLine(label || '');
    setEdited(false);
    setPickedId(null);
    setMapKey((k) => k + 1);
    setText('');
    setResults([]);
  };
  const findMe = async () => {
    setFinding(true);
    const l = await getLocation();
    if (l.denied) {
      setFinding(false);
      return Alert.alert(t('Location is off'), t('Allow location for this app (Settings) to use your current location.'));
    }
    jump(l, await addressFor(l));
    setFinding(false);
  };

  const onPick = async (p) => {
    // the map may report its starting position once on mount; ignore tiny moves so a saved address stays selected
    if (loc && Math.abs(p.lat - loc.lat) < 0.00004 && Math.abs(p.lng - loc.lng) < 0.00004) return;
    setLoc(p);
    setPickedId(null);
    if (!edited) setLine((await addressFor(p)) || '');
  };

  useEffect(() => {
    if (!loc || !restaurant) return;
    setQuote(null);
    api
      .post('/orders/quote', { restaurantId: restaurant._id, lat: loc.lat, lng: loc.lng })
      .then(setQuote)
      .catch((e) => setError(e.message));
  }, [loc, restaurant?._id]);

  useEffect(() => {
    if (token) api.get('/coupons').then((d) => setOffers(d.coupons)).catch(() => {});
  }, [token]);

  // The server prices the order (coupon, free delivery, wallet), the app only shows it.
  const itemsKey = items.map((x) => `${x.foodId}:${x.quantity}:${x.options.map((o) => o.name).join('+')}`).join('|');
  useEffect(() => {
    if (!loc || !restaurant || !items.length) return;
    let alive = true;
    const t = setTimeout(() => {
      api
        .post('/orders/preview', {
          restaurantId: restaurant._id,
          items: items.map((x) => ({ foodId: x.foodId, quantity: x.quantity, options: x.options.map((o) => ({ group: o.group, name: o.name })) })),
          lat: loc.lat,
          lng: loc.lng,
          paymentMethod: method,
          tip,
          couponCode: couponCode || undefined,
          noAuto: true,
          useWallet,
        })
        .then((p) => { if (alive) { setPreview(p); if (couponCode) setCouponMsg(''); } })
        .catch((e) => {
          if (!alive) return;
          if (couponCode) {
            // the coupon stopped fitting (for example the payment method changed): say why and drop it
            setCouponMsg(e.message);
            setCouponCode('');
          } else setPreview(null);
        });
    }, 350);
    return () => { alive = false; clearTimeout(t); };
  }, [loc, restaurant?._id, itemsKey, method, tip, couponCode, useWallet]);

  const applyCode = () => {
    const c = codeInput.trim().toUpperCase();
    if (!c) return;
    setCouponMsg('');
    setCouponCode(c);
    setCodeInput('');
  };

  if (!items.length) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.muted }}>{t('Your cart is empty')}</Text>
        <Button title={t('Go back')} onPress={() => router.replace('/home')} style={{ marginTop: 16 }} />
      </View>
    );
  }

  const total = preview ? preview.total : subtotal + (quote?.deliveryFee || 0) + (quote?.platformFee || 0) + tip;

  // Day chips (today + 6 days) and half-hour time slots, at least 60 minutes from now.
  // true = the shop is open at that moment (or has no opening hours set)
  const shopOpenAt = (hours, d) => {
    if (!hours || !hours.length) return true;
    const mins = (x) => { const [h, m] = String(x).split(':').map(Number); return h * 60 + m; };
    const min = d.getHours() * 60 + d.getMinutes();
    const today = hours.find((h) => h.day === d.getDay());
    const yest = hours.find((h) => h.day === (d.getDay() + 6) % 7);
    if (today && today.on) { const o = mins(today.open), c = mins(today.close); if (c > o ? min >= o && min < c : min >= o) return true; }
    if (yest && yest.on) { const o = mins(yest.open), c = mins(yest.close); if (c <= o && min < c) return true; }
    return false;
  };
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); return d; });
  const dayLabel = (d, i) => (i === 0 ? t('Today') : i === 1 ? t('Tomorrow') : `${t(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()])} ${d.getDate()}`);
  const slots = [];
  for (let m = 8 * 60; m <= 23 * 60 + 30; m += 30) {
    const s = new Date(days[dayIdx]); s.setMinutes(m);
    if (s.getTime() >= Date.now() + 60 * 60000 && shopOpenAt(restaurant?.hours, s)) slots.push(s);
  }
  const PERIODS = [['Morning', 8, 12], ['Noon', 12, 16], ['Evening', 16, 19], ['Night', 19, 24]];
  const periodSlots = (p) => slots.filter((s) => s.getHours() >= p[1] && s.getHours() < p[2]);
  const activePeriods = PERIODS.filter((p) => periodSlots(p).length);
  const curPeriod = activePeriods.find((p) => p[0] === period) || activePeriods[0];
  const shownSlots = curPeriod ? periodSlots(curPeriod) : [];
  const dayName = (d) => t(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]);
  const timeLabel = (s) => { const h = s.getHours(); const mm = String(s.getMinutes()).padStart(2, '0'); return `${h % 12 || 12}:${mm} ${h < 12 ? 'AM' : 'PM'}`; };

  const place = async () => {
    setError('');
    if (later && !slot) return setError(t('Choose a delivery time'));
    if (!line.trim()) return setError(t('Enter your delivery address'));
    const ph = String(phone || '').replace(/[\s-]/g, '');
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(ph)) return setError(t('Enter a valid contact phone, like 01XXXXXXXXX'));
    if (restaurant?.minOrder > 0 && subtotal < restaurant.minOrder) return setError(t('Minimum order is {amt}', { amt: taka(restaurant.minOrder) }));
    if (!loc) return setError(t('Waiting for your location'));
    setBusy(true);
    let orderId = null;
    try {
      const { order } = await api.post('/orders', {
        restaurantId: restaurant._id,
        items: items.map((x) => ({
          foodId: x.foodId,
          quantity: x.quantity,
          options: x.options.map((o) => ({ group: o.group, name: o.name })),
        })),
        address: { line: (details.trim() ? details.trim() + ', ' : '') + line.trim(), lat: loc.lat, lng: loc.lng, phone: ph },
        paymentMethod: method,
        tip,
        couponCode: couponCode || undefined,
        noAuto: true,
        useWallet,
        note: note.trim() || undefined,
        scheduledFor: later && slot ? slot.toISOString() : undefined,
      });
      orderId = order._id;
      if (saveLabel && !pickedId) {
        api.post('/auth/addresses', { label: saveLabel, line: line.trim(), details: details.trim(), lat: loc.lat, lng: loc.lng }).catch(() => {});
      }
      clear();

      if (method === 'eps') {
        try {
          const { redirectUrl } = await api.post('/payments/eps/init', { orderId });
          await WebBrowser.openAuthSessionAsync(redirectUrl, PAYMENT_RETURN);
        } catch (e) {
          Alert.alert(t('Payment not completed'), e.message + t('\n\nYou can retry from the order screen.'));
        }
      }
      router.replace(`/order/${orderId}`);
    } catch (e) {
      setError(e.message);
      if (orderId) router.replace(`/order/${orderId}`);
    } finally {
      setBusy(false);
    }
  };

  const Row = ({ a, b, bold }) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
      <Text style={{ color: bold ? colors.text : colors.muted, fontWeight: bold ? '800' : '400', fontSize: bold ? 17 : 15 }}>{a}</Text>
      <Text style={{ fontWeight: bold ? '800' : '600', fontSize: bold ? 17 : 15, color: colors.text }}>{b}</Text>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingTop: 56, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 18 }}>
          <Pressable onPress={() => router.back()} accessibilityLabel="Back" style={[{ marginRight: 12, width: 48, height: 48, borderRadius: 24, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }, shadow]}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>
          <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>{t('Checkout')}</Text>
        </View>

        <Text style={{ fontWeight: '800', marginBottom: 8, color: colors.text }}>{t('Delivery address')}</Text>
        {saved.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {saved.map((a) => (
              <Chip key={a._id} title={a.label} on={pickedId === a._id} onPress={() => useSaved(a)} />
            ))}
          </ScrollView>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 14, height: 48, marginBottom: 4 }}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput value={text} onChangeText={setText} placeholder={t('Search area, e.g. Gulshan, Dhaka')} placeholderTextColor={colors.muted} style={{ flex: 1, marginLeft: 8, fontSize: 15, color: colors.text }} />
        </View>
        {results.map((r, i) => (
          <Pressable key={i} onPress={() => jump(r, r.label)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.border }}>
            <Ionicons name="location-outline" size={18} color={colors.primary} />
            <Text style={{ flex: 1, marginLeft: 10, color: colors.text }} numberOfLines={2}>{r.label}</Text>
          </Pressable>
        ))}
        <Pressable onPress={findMe} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}>
          {finding ? <ActivityIndicator color={colors.primary} /> : <Ionicons name="locate" size={20} color={colors.primary} />}
          <Text style={{ marginLeft: 10, fontWeight: '800', color: colors.primary }}>{finding ? t('Finding you…') : t('Use my current location')}</Text>
        </Pressable>
        {loc ? (
          <View style={{ marginBottom: 14 }}>
            <MapPin key={`${pickedId || "free"}-${mapKey}`} value={loc} onChange={onPick} height={180} />
          </View>
        ) : null}
        <Input value={line} onChangeText={(t) => { setLine(t); setEdited(true); }} placeholder={t('Road, area')} multiline style={{ height: 70, paddingTop: 14 }} />
        <Input value={details} onChangeText={setDetails} placeholder={t('House / floor / landmark (optional)')} />
        {!pickedId && (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
            <Text style={{ color: colors.muted, marginRight: 8 }}>{t('Save as:')}</Text>
            {['Home', 'Work', 'Other'].map((l) => (
              <Chip key={l} title={t(l)} on={saveLabel === l} onPress={() => setSaveLabel(saveLabel === l ? '' : l)} />
            ))}
          </View>
        )}
        <Input value={phone} onChangeText={setPhone} placeholder={t('Contact phone')} keyboardType="phone-pad" />
        <Input value={note} onChangeText={setNote} placeholder={t('Note for the shop or rider (optional)')} />

        <Text style={{ fontWeight: '800', marginVertical: 8, color: colors.text }}>{t('Delivery time')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <Chip title={closedNow ? t('As soon as possible') + ' · ' + t('Closed now') : t('As soon as possible')} on={!later} onPress={() => { if (closedNow) return; setLater(false); setSlot(null); }} />
          <Chip title={t('Schedule for later')} on={later} onPress={() => setLater(true)} />
        </View>
        {later ? (
          <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 12, marginTop: 4, marginBottom: 8 }}>
            <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 8 }}>{closedNow ? t('The shop is closed now. Choose a time when it is open. The shop will confirm your order.') : t('Choose a day and time. The shop will confirm your order.')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4, marginBottom: 12 }}>
              {days.map((d, i) => {
                const on = dayIdx === i;
                return (
                  <Pressable key={i} onPress={() => { setDayIdx(i); setSlot(null); }} style={{ minWidth: 68, minHeight: 56, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, marginRight: 8, borderRadius: 14, borderWidth: on ? 1.5 : 1, borderColor: on ? colors.primary : '#0000001a', backgroundColor: on ? '#FFF1E3' : '#fff' }}>
                    <Text style={{ fontSize: 12, color: on ? '#7A3900' : colors.muted }}>{i === 0 ? t('Today') : i === 1 ? t('Tomorrow') : dayName(d)}</Text>
                    <Text style={{ fontSize: 16, fontWeight: '800', color: on ? '#7A3900' : colors.text }}>{d.getDate()}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            {activePeriods.length ? (
              <View>
                <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#0000001a', marginBottom: 12 }}>
                  {activePeriods.map((p) => {
                    const on = curPeriod && curPeriod[0] === p[0];
                    return (
                      <Pressable key={p[0]} onPress={() => setPeriod(p[0])} style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: on ? colors.primary : 'transparent' }}>
                        <Text style={{ fontWeight: on ? '800' : '500', color: on ? colors.primary : colors.muted }}>{t(p[0])}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
                  {shownSlots.map((s) => {
                    const on = slot && slot.getTime() === s.getTime();
                    return (
                      <View key={s.getTime()} style={{ width: '33.33%', padding: 4 }}>
                        <Pressable onPress={() => setSlot(s)} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: on ? colors.primary : '#0000001a', backgroundColor: on ? colors.primary : '#fff' }}>
                          <Text style={{ fontWeight: on ? '800' : '500', color: on ? '#fff' : colors.text }}>{timeLabel(s)}</Text>
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : <Text style={{ color: colors.muted }}>{t('No time left on this day. Choose another day.')}</Text>}
            {slot ? <Text style={{ fontWeight: '800', color: '#7A3900', backgroundColor: '#FFF1E3', borderRadius: 12, padding: 12, marginTop: 12, overflow: 'hidden' }}>{t('Delivery on {when}', { when: `${dayLabel(days[dayIdx], dayIdx)}, ${timeLabel(slot)}` })}</Text> : null}
          </View>
        ) : null}

        <Text style={{ fontWeight: '800', marginVertical: 8, color: colors.text }}>{t('Payment')}</Text>
        {METHODS.map((m) => {
          const on = method === m.id;
          return (
            <Pressable
              key={m.id}
              onPress={() => setMethod(m.id)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: on ? colors.primarySoft : '#fff',
                borderRadius: radius.md,
                padding: 14,
                marginBottom: 10,
                borderWidth: 1.5,
                borderColor: on ? colors.primary : colors.border,
              }}
            >
              <Ionicons name={m.icon} size={24} color={on ? colors.primary : colors.muted} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontWeight: '700', color: colors.text }}>{t(m.title)}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>{t(m.sub)}</Text>
              </View>
              <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? colors.primary : colors.muted} />
            </Pressable>
          );
        })}

        <Text style={{ fontWeight: '800', marginTop: 8, marginBottom: 8, color: colors.text }}>{t('Coupon')}</Text>
        {preview?.coupon ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#EAF3DE', borderRadius: radius.md, padding: 12, marginBottom: 10 }}>
            <Ionicons name="pricetag" size={20} color="#3B6D11" />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={{ fontWeight: '800', color: '#27500A' }}>{preview.coupon.code}{preview.auto ? ' · applied for you' : ' applied'}</Text>
              <Text style={{ color: '#3B6D11', fontSize: 12 }}>
                {preview.discount > 0 ? `You save ${taka(preview.discount)}` : `${taka(preview.cashback)} cashback after delivery`}
                {preview.coupon.title ? ` · ${preview.coupon.title}` : ''}
              </Text>
            </View>
            {!preview.auto && (
              <Pressable onPress={() => setCouponCode('')} accessibilityLabel="Remove coupon" style={{ padding: 8 }}>
                <Ionicons name="close" size={20} color="#3B6D11" />
              </Pressable>
            )}
          </View>
        ) : (
          <View style={{ flexDirection: 'row', marginBottom: 6 }}>
            <TextInput
              value={codeInput}
              onChangeText={(t) => setCodeInput(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              placeholder={t('Have a coupon code?')}
              placeholderTextColor={colors.muted}
              autoCapitalize="characters"
              maxLength={16}
              onSubmitEditing={applyCode}
              style={{ flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, height: 48, fontSize: 15, color: colors.text }}
            />
            <Pressable onPress={applyCode} style={{ marginLeft: 8, paddingHorizontal: 20, height: 48, borderRadius: radius.md, backgroundColor: codeInput ? colors.primary : '#E3B58C', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '800' }}>{t('Apply')}</Text>
            </Pressable>
          </View>
        )}
        {couponMsg ? <Text style={{ color: colors.danger, marginBottom: 8, fontSize: 13 }}>{couponMsg}</Text> : null}
        {!preview?.coupon && offers.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            {offers.map((o) => (
              <Pressable key={o.code} onPress={() => { setCouponMsg(''); setCouponCode(o.code); }} style={{ backgroundColor: colors.primarySoft, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.accent, paddingHorizontal: 12, paddingVertical: 8, marginRight: 8, maxWidth: 220 }}>
                <Text style={{ fontWeight: '800', color: colors.primary }}>{o.code}</Text>
                <Text style={{ color: colors.muted, fontSize: 11 }} numberOfLines={2}>{o.title || (o.kind === 'percent' ? t('{v}% off', { v: o.value }) : o.kind === 'flat' ? t('{amt} off', { amt: taka(o.value) }) : o.kind === 'freedelivery' ? t('Free delivery') : t('{amt} cashback', { amt: taka(o.value) }))}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
        {preview?.walletBalance > 0 && (
          <Pressable onPress={() => setUseWallet((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: useWallet ? colors.primarySoft : '#fff', borderRadius: radius.md, padding: 14, marginBottom: 10, borderWidth: 1.5, borderColor: useWallet ? colors.primary : colors.border }}>
            <Ionicons name="wallet-outline" size={24} color={useWallet ? colors.primary : colors.muted} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontWeight: '700', color: colors.text }}>{t('Use wallet balance')}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{t('You have {amt} cashback', { amt: taka(preview.walletBalance) })}</Text>
            </View>
            <Ionicons name={useWallet ? 'checkbox' : 'square-outline'} size={24} color={useWallet ? colors.primary : colors.muted} />
          </Pressable>
        )}

        <Text style={{ fontWeight: '800', marginTop: 8, color: colors.text }}>{t('Tip your rider')}</Text>
        <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 10 }}>{t('Optional. 100% goes to your rider.')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
          {[0, ...TIPS].map((v) => (
            <Chip key={v} title={v ? `৳${v}` : t('No tip')} on={!custom && tip === v} onPress={() => { setCustom(false); setTip(v); }} />
          ))}
          <Chip title={t('Other')} on={custom} onPress={() => { setCustom(true); setTip(0); }} />
        </View>
        {custom && (
          <TextInput
            value={tip ? String(tip) : ''}
            onChangeText={(t) => setTip(Math.min(1000, parseInt(t.replace(/[^0-9]/g, ''), 10) || 0))}
            placeholder={t('Enter tip amount (৳)')}
            placeholderTextColor={colors.muted}
            keyboardType="number-pad"
            maxLength={4}
            style={{ backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 14, fontSize: 16, color: colors.text, marginBottom: 6 }}
          />
        )}

        <View style={[{ backgroundColor: '#fff', borderRadius: radius.md, padding: 16, marginTop: 10 }, shadow]}>
          <Text style={{ fontWeight: '800', marginBottom: 10, color: colors.text }}>{restaurant?.name}</Text>
          {items.map((x) => (
            <Row key={x.key} a={x.unitType ? `${qtyText(x, x.quantity)} · ${x.name}` : `${x.quantity} × ${x.name}`} b={taka(x.unitPrice * x.quantity)} />
          ))}
          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 8 }} />
          <Row a={t('Subtotal')} b={taka(subtotal)} />
          <Row a={quote ? t('Delivery ({km} km)', { km: quote.distanceKm }) : t('Delivery')} b={quote ? taka(quote.deliveryFee) : '…'} />
          {quote ? <Row a={t('Estimated time')} b={t('{n} min', { n: quote.etaMinutes })} /> : null}
          {quote?.platformFee > 0 && <Row a={t('Platform fee')} b={taka(quote.platformFee)} />}
          {tip > 0 && <Row a={t('Rider tip')} b={taka(tip)} />}
          {preview?.discount > 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ color: '#3B6D11', fontSize: 15 }}>{preview.coupon?.kind === 'freedelivery' ? t('Free delivery') : t('Coupon {code}', { code: preview.coupon?.code || '' })}</Text>
              <Text style={{ color: '#3B6D11', fontWeight: '700', fontSize: 15 }}>-{taka(preview.discount)}</Text>
            </View>
          )}
          {preview?.walletUsed > 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ color: '#3B6D11', fontSize: 15 }}>{t('Wallet')}</Text>
              <Text style={{ color: '#3B6D11', fontWeight: '700', fontSize: 15 }}>-{taka(preview.walletUsed)}</Text>
            </View>
          )}
          <Row a={t('Total')} b={taka(total)} bold />
          {preview?.cashback > 0 && <Text style={{ color: '#3B6D11', fontSize: 12, marginTop: 2 }}>{t('You will get {amt} cashback in your wallet after delivery', { amt: taka(preview.cashback) })}</Text>}
        </View>

        <View style={{ marginTop: 16 }}>
          <ErrorText>{error}</ErrorText>
          <Button title={t('Place order · {amt}', { amt: taka(total) })} onPress={place} loading={busy} disabled={!quote} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
