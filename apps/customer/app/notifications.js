import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../src/api';
import { getSocket } from '../src/socket';
import { useAuth } from '../src/store';
import { colors } from '../src/theme';
import { useT } from '../src/i18n';
import { useKind } from '../src/kind';

const KIND = {
  order: ['receipt-outline', '#FFF0E1', '#BF5600'], // order and promo take the current colour family, see kindOf
  delivered: ['checkmark-circle-outline', '#EAF3DE', '#3B6D11'],
  rider: ['bicycle', '#E1F5EE', '#0F6E56'],
  promo: ['pricetag-outline', '#FFF0E1', '#BF5600'],
  birthday: ['gift-outline', '#FBEAF0', '#993556'],
  update: ['notifications-outline', '#EFEFEF', '#444444'],
};
const kindOf = (n) => {
  if (n.type === 'order') {
    const t = `${n.title} ${n.body}`.toLowerCase();
    if (t.includes('deliver')) return KIND.delivered;
    if (t.includes('way') || t.includes('rider') || t.includes('picked')) return KIND.rider;
  }
  const k = KIND[n.type] || KIND.order;
  return n.type === 'order' || n.type === 'promo' || !KIND[n.type] ? [k[0], colors.primarySoft, colors.primary] : k;
};
const ago = (d, t) => {
  const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 1) return t('now');
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const day = Math.floor(h / 24);
  return day === 1 ? t('Yesterday') : `${day}d`;
};
const isToday = (d) => new Date(d).toDateString() === new Date().toDateString();

export default function Notifications() {
  useKind();
  const tr = useT();
  const router = useRouter();
  const token = useAuth((s) => s.token);
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!token) return setList([]);
    setError('');
    try {
      const d = await api.get('/notifications');
      setList(d.notifications);
    } catch (e) {
      setError(e.message);
      setList((l) => l || []);
    }
  }, [token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => {
    const socket = token ? getSocket() : null;
    if (!socket) return;
    socket.on('notification:new', load);
    return () => socket.off('notification:new', load);
  }, [token, load]);

  const open = async (n) => {
    if (!n.read) {
      setList((l) => l.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
      api.post(`/notifications/${n._id}/read`, {}).catch(() => {});
    }
    if (n.orderId) router.push({ pathname: '/order/[id]', params: { id: n.orderId } });
    else if (n.restaurantId) router.push({ pathname: '/restaurant/[id]', params: { id: n.restaurantId } });
  };
  const readAll = async () => {
    setList((l) => l.map((x) => ({ ...x, read: true })));
    api.post('/notifications/read-all', {}).catch(() => {});
  };

  const rows = [];
  (list || []).forEach((n, i, a) => {
    const t = isToday(n.createdAt);
    if (i === 0 || t !== isToday(a[i - 1].createdAt)) rows.push({ head: t ? 'TODAY' : 'EARLIER', key: `h${i}` });
    rows.push({ ...n, key: n._id });
  });
  const anyUnread = (list || []).some((n) => !n.read);

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 54, paddingBottom: 10, paddingHorizontal: 14 }}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityLabel="Back" style={{ padding: 6, marginRight: 4 }}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <Text style={{ flex: 1, fontSize: 22, fontWeight: '800', color: colors.text }}>{tr('Notifications')}</Text>
        {anyUnread ? (
          <Pressable onPress={readAll} style={{ paddingVertical: 10, paddingHorizontal: 6 }}>
            <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 13 }}>{tr('Mark all read')}</Text>
          </Pressable>
        ) : null}
      </View>

      {list === null ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 50 }} />
      ) : !token ? (
        <View style={{ alignItems: 'center', marginTop: 70, paddingHorizontal: 30 }}>
          <Ionicons name="notifications-outline" size={48} color={colors.muted} />
          <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 12 }}>{tr('Log in to see notifications')}</Text>
          <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 4 }}>{tr('Order updates and offers will show up here.')}</Text>
          <Pressable onPress={() => router.push('/login')} style={{ marginTop: 18, height: 46, paddingHorizontal: 28, borderRadius: 20, backgroundColor: colors.primary, justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '800' }}>{tr('Log in')}</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => r.key}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.primary} />}
          contentContainerStyle={{ paddingBottom: 40 }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 70, paddingHorizontal: 30 }}>
              <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="notifications-outline" size={34} color={colors.primary} />
              </View>
              <Text style={{ fontSize: 17, fontWeight: '800', color: error ? colors.danger : colors.text, marginTop: 14 }}>{error ? tr('Could not load') : tr("You're all caught up")}</Text>
              <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 4 }}>{error || tr('Order updates and offers will show up here.')}</Text>
            </View>
          }
          renderItem={({ item: r }) => {
            if (r.head) return <Text style={{ fontSize: 11, fontWeight: '800', color: colors.muted, letterSpacing: 1, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 }}>{tr(r.head)}</Text>;
            const k = kindOf(r);
            return (
              <Pressable onPress={() => open(r)} style={{ flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 16, backgroundColor: r.read ? 'transparent' : '#FFF7EE', borderBottomWidth: 0.5, borderBottomColor: colors.border }}>
                <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: k[1], alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={k[0]} size={23} color={k[2]} />
                </View>
                <View style={{ flex: 1, marginHorizontal: 12 }}>
                  <Text style={{ fontWeight: r.read ? '600' : '800', fontSize: 14, color: colors.text }}>{r.title}</Text>
                  {r.body ? <Text style={{ color: colors.muted, fontSize: 13, marginTop: 2, lineHeight: 18 }} numberOfLines={3}>{r.body}</Text> : null}
                  {r.code ? (
                    <View style={{ alignSelf: 'flex-start', marginTop: 6, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.accent, backgroundColor: colors.primarySoft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3 }}>
                      <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 12, letterSpacing: 1 }}>{tr('Code {code}', { code: r.code })}</Text>
                    </View>
                  ) : null}
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ color: colors.muted, fontSize: 11 }}>{ago(r.createdAt, tr)}</Text>
                  {!r.read ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.brand, marginTop: 8 }} /> : null}
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}
