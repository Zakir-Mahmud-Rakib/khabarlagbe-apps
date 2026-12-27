import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from './api';
import { STATUS_COLOR, STATUS_LABEL, STEPS, isActive } from './status';
import { useAuth, useCart, useMode } from './store';
import Guest from './Guest';
import { colors, radius, shadow, taka } from './theme';

const FILTERS = [['all', 'All'], ['active', 'Active'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled']];

const niceDate = (d) => {
  const x = new Date(d);
  const now = new Date();
  const t = x.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (x.toDateString() === now.toDateString()) return `Today, ${t}`;
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (x.toDateString() === y.toDateString()) return `Yesterday, ${t}`;
  return `${x.toLocaleDateString([], { day: 'numeric', month: 'short' })}, ${t}`;
};

function Tracker({ status }) {
  const at = Math.max(0, STEPS.indexOf(status));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
      {STEPS.map((s, i) => (
        <View key={s} style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: i <= at ? colors.primary : colors.border, borderWidth: i === at ? 3 : 0, borderColor: colors.primarySoft }} />
          {i < STEPS.length - 1 ? <View style={{ flex: 1, height: 3, backgroundColor: i < at ? colors.primary : colors.border }} /> : null}
        </View>
      ))}
    </View>
  );
}

function Pill({ status }) {
  const c = STATUS_COLOR[status] || colors.muted;
  return (
    <View style={{ backgroundColor: c + '22', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={{ color: c, fontWeight: '800', fontSize: 12 }}>{STATUS_LABEL[status] || status}</Text>
    </View>
  );
}

// kind of shop an order belongs to -> which mode shows it
const modeOf = (o) => (o.restaurant?.kind === 'grocery' ? 'grocery' : o.restaurant?.kind === 'pharmacy' ? 'medicine' : 'food');
const TITLE = { food: 'Food orders', grocery: 'Grocery orders', medicine: 'Medicine orders' };

// all = every order together (opened from Profile), otherwise only the current mode's orders
export default function OrdersList({ all: showAll = false }) {
  const router = useRouter();
  const [reordering, setReordering] = useState(null);

  // Put the same items back in the cart (at today's prices), then open the cart. Items that are gone are skipped and named.
  const reorder = async (o) => {
    if (reordering) return;
    setReordering(o._id);
    try {
      const { restaurant: r, menu } = await api.get(`/restaurants/${o.restaurant._id}`);
      const foods = Object.values(menu || {}).flat();
      const missing = [];
      const lines = [];
      for (const it of o.items || []) {
        const f = foods.find((x) => String(x._id) === String(it.food)) || foods.find((x) => String(x.name || '').trim().toLowerCase() === String(it.name || '').trim().toLowerCase());
        if (!f || (f.stock != null && f.stock <= 0)) { missing.push(it.name); continue; }
        const opts = [];
        let ok = true;
        for (const op of it.options || []) {
          const g = (f.addonGroups || []).find((x) => x.title === op.group);
          const found = g && g.options.find((x) => x.name === op.name);
          if (found) opts.push({ group: g.title, name: found.name, price: found.price });
          else ok = false;
        }
        if (!ok) { missing.push(it.name); continue; }
        lines.push([f, opts, it.quantity]);
      }
      if (!lines.length) {
        // a medicine order was priced by the pharmacy for that request only, so it cannot be copied: start a new request
        if (o.restaurant?.kind === 'pharmacy' || r.kind === 'pharmacy') {
          return Alert.alert('Medicine order', 'Medicine prices and stock are set by the pharmacy for each request, so this cannot be repeated directly. Send a new request instead.', [{ text: 'Cancel', style: 'cancel' }, { text: 'New request', onPress: () => router.push('/medicine/new') }]);
        }
        return Alert.alert('Cannot reorder', `${missing.slice(0, 4).join(', ')}${missing.length > 4 ? '…' : ''} ${missing.length > 1 ? 'are' : 'is'} not available right now (removed by the shop, out of stock, or its options changed).`);
      }
      const go = () => {
        useCart.getState().clear();
        lines.forEach(([f, opts, q]) => useCart.getState().add(r, f, opts, q));
        if (missing.length) Alert.alert('Some items skipped', `Not available now: ${missing.join(', ')}`, [{ text: 'OK', onPress: () => router.push('/cart') }]);
        else router.push('/cart');
      };
      const cart = useCart.getState();
      if (cart.items.length && cart.restaurant && cart.restaurant._id !== r._id) {
        Alert.alert('Start a new cart?', 'Your cart has items from another shop. Clear it and add this order?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Clear & add', style: 'destructive', onPress: go }]);
      } else go();
    } catch (e) {
      Alert.alert('Cannot reorder', e.message);
    } finally {
      setReordering(null);
    }
  };
  const mode = useMode((s) => s.mode);
  const token = useAuth((s) => s.token);
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');

  const load = useCallback(async () => {
    try {
      setError('');
      const { orders } = await api.get('/orders/my');
      setOrders(orders);
    } catch (e) {
      setError(e.message);
      setOrders((p) => p || []);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (token) load();
    }, [load, token])
  );

  const list = useMemo(() => {
    const every = orders || [];
    const all = every.filter((o) => showAll || modeOf(o) === (mode === 'ride' ? 'food' : mode));
    if (filter === 'active') return all.filter((o) => isActive(o.status));
    if (filter === 'delivered') return all.filter((o) => o.status === 'delivered');
    if (filter === 'cancelled') return all.filter((o) => ['cancelled', 'rejected'].includes(o.status));
    return all;
  }, [orders, filter, mode, showAll]);

  if (!token) return <Guest icon="receipt-outline" title="Your orders" text="Log in to see your orders and track deliveries." />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <Text style={{ fontSize: 24, fontWeight: '800', paddingHorizontal: 18, paddingTop: 60, paddingBottom: 12, color: colors.text }}>{showAll ? 'All orders' : TITLE[mode === 'ride' ? 'food' : mode]}</Text>
      <View style={{ flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 8 }}>
        {FILTERS.map(([k, label]) => {
          const on = filter === k;
          return (
            <Pressable key={k} onPress={() => setFilter(k)} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: 'center', backgroundColor: on ? colors.primary : '#fff', borderWidth: 1, borderColor: on ? colors.primary : colors.border }}>
              <Text style={{ fontWeight: '700', fontSize: 13, color: on ? '#fff' : colors.text }}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
      {orders === null ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(o) => o._id}
          contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: 40 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={colors.primary}
              onRefresh={async () => {
                setRefreshing(true);
                await load();
                setRefreshing(false);
              }}
            />
          }
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 60 }}>
              <Ionicons name="receipt-outline" size={44} color={colors.muted} />
              <Text style={{ textAlign: 'center', marginTop: 10, color: error ? colors.danger : colors.muted }}>{error || (filter === 'all' ? 'No orders yet. Your first order will show up here.' : 'Nothing here')}</Text>
              {filter === 'all' && !error ? (
                <Pressable onPress={() => router.push('/home')} style={{ marginTop: 14, height: 44, paddingHorizontal: 22, borderRadius: radius.md, backgroundColor: colors.primary, justifyContent: 'center' }}>
                  <Text style={{ color: '#fff', fontWeight: '800' }}>{showAll || mode === 'food' || mode === 'ride' ? 'Browse restaurants' : mode === 'grocery' ? 'Browse shops' : 'Request medicine'}</Text>
                </Pressable>
              ) : null}
            </View>
          }
          renderItem={({ item: o }) => {
            const live = isActive(o.status);
            return (
              <Pressable
                onPress={() => router.push(`/order/${o._id}`)}
                style={[{ backgroundColor: '#fff', borderRadius: radius.md, padding: 16, marginBottom: 12, borderWidth: live ? 1.5 : 0, borderColor: live ? '#F0C9A0' : 'transparent' }, shadow]}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, flex: 1, marginRight: 8 }} numberOfLines={1}>
                    {o.restaurant?.name || 'Restaurant'}
                  </Text>
                  <Pill status={o.status} />
                </View>
                <Text style={{ color: colors.muted, marginTop: 4 }} numberOfLines={1}>
                  {o.items.map((i) => `${i.quantity}${i.unitLabel ? ' × ' + i.unitLabel : '×'} ${i.name}`).join(', ')}
                </Text>
                {live ? <Tracker status={o.status} /> : null}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
                  <Text style={{ color: colors.muted, fontSize: 12, flexShrink: 1, marginRight: 8 }}>#{o.orderNo} · {niceDate(o.createdAt)}</Text>

                  <Text style={{ fontWeight: '800', color: colors.text }}>{taka(o.total)}</Text>
                </View>
{o.scheduledFor ? <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '800', marginTop: 6 }}>Scheduled: {new Date(o.scheduledFor).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true })}</Text> : null}
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                  {live ? (
                    <Pressable onPress={() => router.push(`/order/${o._id}`)} style={{ flex: 1, height: 42, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}>
                      <Ionicons name="navigate" size={16} color="#fff" />
                      <Text style={{ color: '#fff', fontWeight: '800', marginLeft: 6 }}>Track order</Text>
                    </Pressable>
                  ) : (
                    <>
                      {o.status === 'delivered' ? (
                        <Pressable onPress={() => router.push(`/order/${o._id}`)} style={{ flex: 1, height: 42, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}>
                          <Ionicons name="star-outline" size={16} color={colors.primary} />
                          <Text style={{ color: colors.text, fontWeight: '700', marginLeft: 6 }}>Rate</Text>
                        </Pressable>
                      ) : null}
                      {o.restaurant?._id ? (
                        <Pressable onPress={() => reorder(o)} disabled={reordering === o._id} style={{ flex: 1, height: 42, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}>
                          <Ionicons name="repeat" size={16} color={colors.primary} />
                          <Text style={{ color: colors.primary, fontWeight: '800', marginLeft: 6 }}>{reordering === o._id ? 'Please wait…' : 'Reorder'}</Text>
                        </Pressable>
                      ) : null}
                    </>
                  )}
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}
