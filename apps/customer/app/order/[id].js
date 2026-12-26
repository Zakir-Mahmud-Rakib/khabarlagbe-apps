import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { RoutedMap } from '../../src/useRoute';
import TrackingAd, { useTrackingAd } from '../../src/TrackingAd';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { getSocket } from '../../src/socket';
import { PAYMENT_RETURN } from '../../src/config';
import { STATUS_COLOR, STATUS_LABEL, STEPS, isActive } from '../../src/status';
import { Button } from '../../src/ui';
import { colors, radius, taka } from '../../src/theme';
import { useKind, shopKind } from '../../src/kind';
import { wordsOf } from '../../src/words';

const toLatLng = (p) => (p?.coordinates ? { lat: p.coordinates[1], lng: p.coordinates[0] } : null);

export default function OrderScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [order, setOrder] = useState(null);
  useKind(shopKind(order?.restaurant?.kind));
  const trackAd = useTrackingAd();
  const [error, setError] = useState('');
  const [riderPos, setRiderPos] = useState(null);
  const [busy, setBusy] = useState(false);
  const mapRef = useRef(null);
  const [rr, setRr] = useState(0);
  const [dr, setDr] = useState(0);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [unread, setUnread] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const loadUnread = useCallback(async () => {
    try {
      const d = await api.get(`/orders/${id}/messages/unread`);
      setUnread(d.unread || 0);
    } catch {}
  }, [id]);
  useFocusEffect(useCallback(() => { loadUnread(); }, [loadUnread]));

  const submitReview = async () => {
    if (!rr) return Alert.alert('Rating', 'Please rate the shop first');
    setSending(true);
    try {
      const { order: o } = await api.post(`/orders/${id}/review`, { restaurantRating: rr, riderRating: dr || undefined, comment });
      setOrder((p) => ({ ...p, review: o.review }));
    } catch (e) {
      Alert.alert('Review', e.message);
    }
    setSending(false);
  };

  const load = useCallback(async () => {
    try {
      const { order } = await api.get(`/orders/${id}`);
      setOrder(order);
      setError('');
      const rp = toLatLng(order.rider?.rider?.location);
      if (rp && (rp.lat || rp.lng)) setRiderPos((p) => p || rp);
    } catch (e) {
      setError(e.message);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // refresh now and then while the order is active, so a dropped connection recovers by itself
  useEffect(() => {
    if (!order || !isActive(order.status)) return;
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load, order?.status]);

  // Live updates
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const watch = () => socket.emit('order:watch', id);
    const onStatus = (p) => p.orderId === id && load();
    const onRider = (p) => p.orderId === id && load();
    const onLoc = (p) => p.orderId === id && setRiderPos({ lat: p.lat, lng: p.lng });
    const onPaid = (p) => p.orderId === id && load();
    const onChat = (p) => p.orderId === id && p.message?.senderRole === 'rider' && setUnread((n) => n + 1);
    watch();
    socket.on('connect', watch);
    socket.on('order:status', onStatus);
    socket.on('order:rider', onRider);
    socket.on('rider:location', onLoc);
    socket.on('payment:success', onPaid);
    socket.on('chat:message', onChat);
    return () => {
      socket.off('connect', watch);
      socket.off('order:status', onStatus);
      socket.off('order:rider', onRider);
      socket.off('rider:location', onLoc);
      socket.off('payment:success', onPaid);
      socket.off('chat:message', onChat);
    };
  }, [id, load]);

  if (error && !order) {
    return (
      <View style={{ padding: 40, alignItems: 'center', marginTop: 60 }}>
        <Text style={{ textAlign: 'center', color: colors.danger, marginBottom: 16 }}>{error}</Text>
        <Button title="Try again" onPress={() => { setError(''); load(); }} />
      </View>
    );
  }
  if (!order) return <ActivityIndicator color={colors.primary} style={{ marginTop: 100 }} />;

  const dest = toLatLng(order.deliveryAddress.location);
  const rest = toLatLng(order.restaurant?.location);
  const dKm = order.distanceKm || (dest && rest ? (6371 * 2 * Math.asin(Math.sqrt(Math.sin(((dest.lat - rest.lat) * Math.PI) / 360) ** 2 + Math.cos((rest.lat * Math.PI) / 180) * Math.cos((dest.lat * Math.PI) / 180) * Math.sin(((dest.lng - rest.lng) * Math.PI) / 360) ** 2))).toFixed(1) : null);
  const active = isActive(order.status);
  const stepIdx = STEPS.indexOf(order.status);
  const needsPayment = order.paymentMethod === 'eps' && order.paymentStatus !== 'paid' && active;

  const fit = () => {
    const pts = [dest, rest, riderPos].filter(Boolean);
    if (pts.length > 1) mapRef.current?.fitToCoordinates(pts, { edgePadding: { top: 60, bottom: 60, left: 60, right: 60 }, animated: true });
  };

  const cancel = () =>
    Alert.alert('Cancel order?', 'You can only cancel before the shop accepts it.', [
      { text: 'Keep order', style: 'cancel' },
      {
        text: 'Cancel order',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.patch(`/orders/${id}/status`, { status: 'cancelled', reason: 'Cancelled by customer' });
            load();
          } catch (e) {
            Alert.alert('Could not cancel', e.message);
          }
        },
      },
    ]);

  const payNow = async () => {
    setBusy(true);
    try {
      const { redirectUrl } = await api.post('/payments/eps/init', { orderId: id });
      await WebBrowser.openAuthSessionAsync(redirectUrl, PAYMENT_RETURN);
      await load();
    } catch (e) {
      Alert.alert('Payment failed', e.message);
    } finally {
      setBusy(false);
    }
  };


  const W = wordsOf(order.restaurant?.kind);
  const SHORT = ['Placed', 'Accepted', W.prep, 'Ready', 'On way', 'Done'];
  const STEP_ICON = ['receipt-outline', 'checkmark', W.icon, 'bag-handle-outline', 'bicycle', 'checkmark-done'];
  const HEAD = {
    pending: [W.waiting, 'We sent your order, hang tight', 'time-outline'],
    accepted: ['Order accepted', W.started, 'checkmark-circle-outline'],
    preparing: [W.doing, W.doingSub, W.icon],
    ready: ['Ready for pickup', order.rider ? W.toShop : 'Looking for a rider', 'bag-handle-outline'],
    picked_up: ['On the way', `${order.rider?.name || 'Your rider'} ${W.bring}`, 'bicycle'],
    delivered: ['Delivered', W.done, 'checkmark-done-circle-outline'],
  }[order.status];
  const elapsed = Math.floor((Date.now() - new Date(order.createdAt).getTime()) / 60000);
  const remaining = order.etaMinutes ? order.etaMinutes - elapsed : null;
  const schedAt = order.scheduledFor ? new Date(order.scheduledFor) : null;
  const schedTxt = schedAt ? `${schedAt.toDateString() === new Date().toDateString() ? 'Today' : schedAt.toLocaleDateString([], { day: 'numeric', month: 'short' })}, ${schedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : '';
  const placedAt = new Date(order.createdAt);
  const placedTxt = `Placed ${placedAt.toDateString() === new Date().toDateString() ? 'today' : placedAt.toLocaleDateString()}, ${placedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  const card = { backgroundColor: '#fff', borderWidth: 0.5, borderColor: colors.border, borderRadius: 20 };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.page, paddingTop: 54, paddingBottom: 10, paddingHorizontal: 14 }}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/orders'))} style={{ padding: 4, marginRight: 8 }}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 17, color: colors.text }}>Order #{order.orderNo}</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{placedTxt}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {dest && (
          <View style={{ height: 210, marginHorizontal: 16, borderRadius: 20, overflow: 'hidden', backgroundColor: '#EDE6DB' }}>
            <RoutedMap
              from={rest}
              to={dest}
              center={dest}
              fit
              markers={[
                ...(rest ? [{ id: 'r', ...rest, color: colors.primaryDark, label: 'Shop', line: true }] : []),
                { id: 'd', ...dest, color: '#1F1A17', label: 'You', line: true },
                ...(riderPos && active ? [{ id: 'rider', ...riderPos, color: colors.accent, label: 'Rider' }] : []),
              ]}
            />
            {dKm ? (
              <View style={{ position: 'absolute', left: 10, bottom: 34, backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="navigate-outline" size={14} color={colors.primary} />
                <Text style={{ fontWeight: '800', color: colors.text, marginLeft: 5, fontSize: 12 }}>{dKm} km</Text>
              </View>
            ) : null}
          </View>
        )}
        {dest ? <TrackingAd ad={trackAd} /> : null}

        {order.status === 'cancelled' || order.status === 'rejected' ? (
          <View style={{ margin: 16, backgroundColor: '#FDECEC', padding: 14, borderRadius: radius.md }}>
            <Text style={{ color: colors.danger, fontWeight: '800' }}>{STATUS_LABEL[order.status]}</Text>
            {order.cancelReason ? <Text style={{ color: colors.danger, marginTop: 2 }}>{order.cancelReason}</Text> : null}
          </View>
        ) : (
          <View style={[card, { marginHorizontal: 24, marginTop: dest && !trackAd ? -26 : 12, padding: 16 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={HEAD[2]} size={26} color={colors.primary} />
              </View>
              <View style={{ flex: 1, marginHorizontal: 12 }}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>{HEAD[0]}</Text>
                <Text style={{ color: colors.muted, fontSize: 13 }}>{HEAD[1]}</Text>
              </View>
              {active && schedAt && schedAt.getTime() > Date.now() ? (
                <View style={{ alignItems: 'flex-end', maxWidth: 110 }}>
                  <Text style={{ fontSize: 11, color: colors.muted }}>Scheduled for</Text>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: colors.brand, textAlign: 'right' }}>{schedTxt}</Text>
                </View>
              ) : active && remaining != null ? (
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: colors.brand }}>{remaining >= 1 ? `~${remaining}` : 'Soon'}</Text>
                  {remaining >= 1 ? <Text style={{ fontSize: 11, color: colors.muted }}>min</Text> : null}
                </View>
              ) : null}
            </View>
            <View style={{ flexDirection: 'row', marginTop: 18 }}>
              {STEPS.map((st, i) => {
                const done = i < stepIdx || order.status === 'delivered';
                const current = i === stepIdx && order.status !== 'delivered';
                const col = done || current ? colors.primary : '#D9CFC4';
                return (
                  <View key={st} style={{ flex: 1, alignItems: 'center' }}>
                    {i > 0 ? <View style={{ position: 'absolute', top: 13, right: '50%', width: '100%', height: 2, backgroundColor: i <= stepIdx || order.status === 'delivered' ? colors.primary : colors.border }} /> : null}
                    <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: col, backgroundColor: done ? colors.primary : '#fff', alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name={done ? 'checkmark' : STEP_ICON[i]} size={14} color={done ? '#fff' : col} />
                    </View>
                    <Text style={{ fontSize: 11, marginTop: 6, color: current ? colors.text : colors.muted, fontWeight: current ? '800' : '500' }}>{SHORT[i]}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {order.rider && (
          <View style={[card, { marginHorizontal: 16, marginTop: 12, padding: 14, flexDirection: 'row', alignItems: 'center' }]}>
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>{(order.rider.name || 'R').slice(0, 1).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ color: colors.muted, fontSize: 11 }}>Your rider</Text>
              <Text style={{ fontWeight: '800', fontSize: 15, color: colors.text }}>{order.rider.name}</Text>
              {order.rider.rider?.rating > 0 ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 1 }}>
                  <Ionicons name="star" size={12} color="#F5B301" />
                  <Text style={{ color: colors.muted, fontSize: 12, marginLeft: 3 }}>{Number(order.rider.rider.rating).toFixed(1)}</Text>
                </View>
              ) : null}
            </View>
            {active ? (
              <Pressable
                onPress={() => router.push({ pathname: '/chat/[id]', params: { id } })}
                accessibilityLabel="Message rider"
                style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: colors.page, borderWidth: 0.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginRight: 8 }}
              >
                <Ionicons name="chatbubble-ellipses-outline" size={21} color={colors.primary} />
                {unread > 0 ? (
                  <View style={{ position: 'absolute', top: -5, right: -5, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                    <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{unread > 9 ? '9+' : unread}</Text>
                  </View>
                ) : null}
              </Pressable>
            ) : null}
            {order.rider.phone && active ? (
              <Pressable
                onPress={() => Linking.openURL(`tel:${order.rider.phone}`)}
                accessibilityLabel="Call rider"
                style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}
              >
                <Ionicons name="call" size={20} color="#fff" />
              </Pressable>
            ) : null}
          </View>
        )}

        <View style={[card, { marginHorizontal: 16, marginTop: 12, padding: 16 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#1d2127', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              {order.restaurant?.logo ? <Image source={{ uri: order.restaurant.logo }} style={{ width: 36, height: 36 }} /> : <Ionicons name="flame" size={18} color="#EF9F27" />}
            </View>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={{ fontWeight: '800', fontSize: 15, color: colors.text }}>{order.restaurant?.name}</Text>
              <Text style={{ color: colors.muted, fontSize: 11 }}>{order.items.length} {order.items.length === 1 ? 'item' : 'items'}</Text>
            </View>
          </View>
          {order.restaurant?.kind === 'pharmacy' ? (
            <>
              {(showAll ? order.items : order.items.slice(0, 2)).map((i, k) => {
                const bits = String(i.instruction || '').split('·').map((x) => x.trim()).filter(Boolean);
                return (
                  <View key={k} style={{ flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border }}>
                    <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="medkit-outline" size={18} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1, marginHorizontal: 10 }}>
                      <Text style={{ color: colors.text, fontSize: 14, fontWeight: '800' }}>{i.name}</Text>
                      <Text style={{ color: colors.muted, fontSize: 11.5, marginTop: 1 }}>Qty {i.quantity}{i.unitLabel ? ` × ${i.unitLabel}` : ''}</Text>
                      {bits.length ? (
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 5 }}>
                          {bits.map((b, n) => (
                            <Text key={n} style={{ fontSize: 10.5, fontWeight: '700', color: n === 0 ? colors.primary : colors.muted, backgroundColor: n === 0 ? colors.primarySoft : '#F0F0F5', borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3, marginRight: 5, marginBottom: 4, overflow: 'hidden' }}>{b.replace(/^How to take:\s*/i, '')}</Text>
                          ))}
                        </View>
                      ) : null}
                    </View>
                    <Text style={{ fontWeight: '800', color: colors.text }}>{taka(i.unitPrice * i.quantity)}</Text>
                  </View>
                );
              })}
              {order.items.length > 2 ? (
                <Pressable onPress={() => setShowAll((v) => !v)} style={{ alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border }}>
                  <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12.5 }}>{showAll ? 'Show less' : `Show ${order.items.length - 2} more`}</Text>
                </Pressable>
              ) : null}
            </>
          ) : (
            <>
          {order.items.map((i, k) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
              <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: '#F5C4B3', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                {i.image ? <Image source={{ uri: i.image }} style={{ width: 52, height: 52 }} /> : <Ionicons name={wordsOf(order.restaurant?.kind).icon} size={24} color="#712B13" />}
              </View>
              <View style={{ flex: 1, marginHorizontal: 12 }}>
                <Text style={{ color: colors.text, fontSize: 15 }} numberOfLines={2}>
                  {i.name}
                  {i.options?.length ? <Text style={{ color: colors.muted }}> ({i.options.map((o) => o.name).join(', ')})</Text> : null}
                </Text>
                <Text style={{ color: colors.muted, fontSize: 11 }}>Qty {i.quantity}{i.unitLabel ? ` × ${i.unitLabel}` : ''}</Text>
                {i.instruction ? <Text style={{ color: colors.primary, fontSize: 12, marginTop: 2 }}>How to take: {i.instruction}</Text> : null}
              </View>
              <Text style={{ fontWeight: '800', color: colors.text }}>{taka(i.unitPrice * i.quantity)}</Text>
            </View>
          ))}
            </>
          )}
          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 8 }} />
          <Line a="Subtotal" b={taka(order.subtotal)} />
          <Line a="Delivery" b={taka(order.deliveryFee)} />
          {order.platformFee > 0 && <Line a="Platform fee" b={taka(order.platformFee)} />}
          {order.tip > 0 && <Line a="Rider tip" b={taka(order.tip)} />}
          {order.discount > 0 && <Line a={order.coupon?.code ? `Coupon ${order.coupon.code}` : 'Discount'} b={`-${taka(order.discount)}`} />}
          {order.walletUsed > 0 && <Line a="Wallet" b={`-${taka(order.walletUsed)}`} />}
          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 6 }} />
          <Line a="Total" b={taka(order.total)} bold />
          <View style={{ marginTop: 12, backgroundColor: colors.primarySoft, borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name={order.paymentMethod === 'cod' ? 'cash-outline' : 'card-outline'} size={20} color={colors.primary} />
            <Text style={{ color: colors.primary, marginLeft: 8, flex: 1, fontSize: 13 }}>
              {order.paymentMethod === 'cod'
                ? active ? `Cash on delivery. Keep ${taka(order.total)} ready for the rider.` : 'Paid in cash on delivery'
                : `Online payment · ${order.paymentStatus}`}
            </Text>
          </View>
        </View>

        {order.status === 'delivered' && (
          <View style={{ backgroundColor: '#fff', marginHorizontal: 16, marginTop: 12, marginBottom: 16, padding: 16, borderRadius: radius.lg }}>
            {order.review?.restaurantRating ? (
              <View>
                <Text style={{ fontWeight: '800', color: colors.text, marginBottom: 6 }}>Thanks for your review!</Text>
                <Stars value={order.review.restaurantRating} label="Shop" />
                {order.review.riderRating ? <Stars value={order.review.riderRating} label="Rider" /> : null}
                {order.review.comment ? <Text style={{ color: colors.muted, marginTop: 6 }}>{order.review.comment}</Text> : null}
              </View>
            ) : (
              <View>
                <Text style={{ fontWeight: '800', color: colors.text, marginBottom: 10 }}>How was your order?</Text>
                <Stars value={rr} onChange={setRr} label={order.restaurant?.name || 'Shop'} />
                {order.rider ? <Stars value={dr} onChange={setDr} label={`Rider · ${order.rider.name}`} /> : null}
                <TextInput
                  value={comment}
                  onChangeText={setComment}
                  placeholder="Write a comment (optional)"
                  placeholderTextColor={colors.muted}
                  multiline
                  maxLength={500}
                  style={{ borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, minHeight: 70, textAlignVertical: 'top', marginTop: 8, marginBottom: 12, color: colors.text }}
                />
                <Button title="Submit review" onPress={submitReview} loading={sending} />
              </View>
            )}
          </View>
        )}

        <View style={{ padding: 16 }}>
          {needsPayment && <Button title={`Pay ${taka(order.total)} now`} onPress={payNow} loading={busy} style={{ marginBottom: 10 }} />}
          {order.status === 'pending' && <Button title="Cancel order" variant="outline" onPress={cancel} />}
        </View>
      </ScrollView>
    </View>
  );
}

function Line({ a, b, bold }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
      <Text style={{ color: bold ? colors.text : colors.muted, fontWeight: bold ? '800' : '400' }}>{a}</Text>
      <Text style={{ fontWeight: bold ? '800' : '600', color: colors.text }}>{b}</Text>
    </View>
  );
}

function Stars({ value, onChange, label }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
      <Text style={{ color: colors.text, flex: 1, marginRight: 8 }} numberOfLines={1}>{label}</Text>
      <View style={{ flexDirection: 'row' }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} disabled={!onChange} onPress={() => onChange(n)} hitSlop={4} style={{ paddingHorizontal: 3 }}>
            <Ionicons name={n <= value ? 'star' : 'star-outline'} size={28} color={n <= value ? '#F5A623' : colors.border} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
