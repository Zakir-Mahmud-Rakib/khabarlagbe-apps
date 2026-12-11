import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import OsmMap from '../../src/OsmMap';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { getSocket } from '../../src/socket';
import { PAYMENT_RETURN } from '../../src/config';
import { STATUS_COLOR, STATUS_LABEL, STEPS, isActive } from '../../src/status';
import { Button } from '../../src/ui';
import { colors, radius, taka } from '../../src/theme';

const toLatLng = (p) => (p?.coordinates ? { lat: p.coordinates[1], lng: p.coordinates[0] } : null);

export default function OrderScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [riderPos, setRiderPos] = useState(null);
  const [busy, setBusy] = useState(false);
  const mapRef = useRef(null);
  const [rr, setRr] = useState(0);
  const [dr, setDr] = useState(0);
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);

  const submitReview = async () => {
    if (!rr) return Alert.alert('Rating', 'Please rate the restaurant first');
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
      const rp = toLatLng(order.rider?.rider?.location);
      if (rp && (rp.lat || rp.lng)) setRiderPos((p) => p || rp);
    } catch (e) {
      setError(e.message);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Live updates
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const watch = () => socket.emit('order:watch', id);
    const onStatus = (p) => p.orderId === id && load();
    const onRider = (p) => p.orderId === id && load();
    const onLoc = (p) => p.orderId === id && setRiderPos({ lat: p.lat, lng: p.lng });
    const onPaid = (p) => p.orderId === id && load();
    watch();
    socket.on('connect', watch);
    socket.on('order:status', onStatus);
    socket.on('order:rider', onRider);
    socket.on('rider:location', onLoc);
    socket.on('payment:success', onPaid);
    return () => {
      socket.off('connect', watch);
      socket.off('order:status', onStatus);
      socket.off('order:rider', onRider);
      socket.off('rider:location', onLoc);
      socket.off('payment:success', onPaid);
    };
  }, [id, load]);

  if (error) return <Text style={{ padding: 40, textAlign: 'center', color: colors.danger }}>{error}</Text>;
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
    Alert.alert('Cancel order?', 'You can only cancel before the restaurant accepts it.', [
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

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', paddingTop: 54, paddingBottom: 12, paddingHorizontal: 14 }}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/orders'))} style={{ padding: 4, marginRight: 8 }}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 17, color: colors.text }}>Order #{order.orderNo}</Text>
          <Text style={{ color: STATUS_COLOR[order.status], fontWeight: '700' }}>{STATUS_LABEL[order.status]}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {dest && (
          <View style={{ height: 240 }}>
            <OsmMap
              center={dest}
              fit
              markers={[
                ...(rest ? [{ id: 'r', ...rest, color: '#F0801A', label: 'Restaurant', line: true }] : []),
                { id: 'd', ...dest, color: '#C93A3F', label: 'You', line: true },
                ...(riderPos && active ? [{ id: 'rider', ...riderPos, color: '#2563EB', label: 'Rider' }] : []),
              ]}
            />
            {dKm ? <View style={{ position: 'absolute', left: 10, bottom: 22, backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 }}><Text style={{ fontWeight: '800', color: colors.text }}>Restaurant to you: {dKm} km</Text></View> : null}
          </View>
        )}

        {/* progress */}
        {order.status === 'cancelled' || order.status === 'rejected' ? (
          <View style={{ margin: 16, backgroundColor: '#FDECEC', padding: 14, borderRadius: radius.md }}>
            <Text style={{ color: colors.danger, fontWeight: '800' }}>{STATUS_LABEL[order.status]}</Text>
            {order.cancelReason ? <Text style={{ color: colors.danger, marginTop: 2 }}>{order.cancelReason}</Text> : null}
          </View>
        ) : (
          <View style={{ backgroundColor: '#fff', margin: 16, padding: 16, borderRadius: radius.lg }}>
            {STEPS.map((s, i) => {
              const done = i < stepIdx || order.status === 'delivered';
              const current = i === stepIdx;
              const last = i === STEPS.length - 1;
              return (
                <View key={s} style={{ flexDirection: 'row', height: last ? 24 : 44 }}>
                  <View style={{ width: 24, alignItems: 'center' }}>
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        borderWidth: 2,
                        borderColor: done || current ? colors.primary : colors.border,
                        backgroundColor: done ? colors.primary : '#fff',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {done ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
                    </View>
                    {!last && <View style={{ flex: 1, width: 2, backgroundColor: done ? colors.primary : colors.border }} />}
                  </View>
                  <Text style={{ marginLeft: 16, fontWeight: current ? '700' : '500', color: i <= stepIdx ? colors.text : colors.muted }}>{STATUS_LABEL[s]}</Text>
                </View>
              );
            })}
            {active && order.etaMinutes ? <Text style={{ color: colors.muted, marginTop: 8 }}>Estimated delivery: about {order.etaMinutes} min from order time</Text> : null}
          </View>
        )}

        {order.rider && (
          <View style={{ backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 16, padding: 16, borderRadius: radius.lg, flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>{(order.rider.name || 'R').slice(0, 1).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={{ color: colors.muted, fontSize: 12 }}>Your rider</Text>
              <Text style={{ fontWeight: '800', color: colors.text }}>{order.rider.name}</Text>
            </View>
            {order.rider.phone && active ? (
              <Pressable
                onPress={() => Linking.openURL(`tel:${order.rider.phone}`)}
                style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}
              >
                <Ionicons name="call" size={20} color="#fff" />
              </Pressable>
            ) : null}
          </View>
        )}

        <View style={{ backgroundColor: '#fff', marginHorizontal: 16, padding: 16, borderRadius: radius.md }}>
          <Text style={{ fontWeight: '800', marginBottom: 10, color: colors.text }}>{order.restaurant?.name}</Text>
          {order.items.map((i, k) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ flex: 1, color: colors.text }}>
                {i.quantity} × {i.name}
                {i.options?.length ? <Text style={{ color: colors.muted }}> ({i.options.map((o) => o.name).join(', ')})</Text> : null}
              </Text>
              <Text style={{ fontWeight: '600' }}>{taka(i.unitPrice * i.quantity)}</Text>
            </View>
          ))}
          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 8 }} />
          <Line a="Subtotal" b={taka(order.subtotal)} />
          <Line a="Delivery" b={taka(order.deliveryFee)} />
          {order.platformFee > 0 && <Line a="Platform fee" b={taka(order.platformFee)} />}
          {order.tip > 0 && <Line a="Rider tip" b={taka(order.tip)} />}
          <Line a="Total" b={taka(order.total)} bold />
          <Text style={{ color: colors.muted, marginTop: 8, fontSize: 12 }}>
            {order.paymentMethod === 'cod' ? 'Cash on delivery' : `Online payment · ${order.paymentStatus}`}
          </Text>
        </View>

        {order.status === 'delivered' && (
          <View style={{ backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 16, padding: 16, borderRadius: radius.lg }}>
            {order.review?.restaurantRating ? (
              <View>
                <Text style={{ fontWeight: '800', color: colors.text, marginBottom: 6 }}>Thanks for your review!</Text>
                <Stars value={order.review.restaurantRating} label="Restaurant" />
                {order.review.riderRating ? <Stars value={order.review.riderRating} label="Rider" /> : null}
                {order.review.comment ? <Text style={{ color: colors.muted, marginTop: 6 }}>{order.review.comment}</Text> : null}
              </View>
            ) : (
              <View>
                <Text style={{ fontWeight: '800', color: colors.text, marginBottom: 10 }}>How was your order?</Text>
                <Stars value={rr} onChange={setRr} label={order.restaurant?.name || 'Restaurant'} />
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
