import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, taka } from './theme';
import { Button } from './ui';
import { setStatus, useOrders } from './orders';

const PREP = [10, 15, 20, 30];
const WAIT_SECONDS = 180; // matches ORDER_AUTO_REJECT_MIN=3 on the server

// Full screen "New order" that rings until the owner answers.
export default function NewOrderAlert() {
  const orders = useOrders((s) => s.orders);
  const silenced = useOrders((s) => s.silenced);
  const setSilenced = useOrders((s) => s.setSilenced);
  const load = useOrders((s) => s.load);
  const [prep, setPrep] = useState(15);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [, tick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const order = (orders || []).filter((o) => o.status === 'pending').sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))[0];
  if (!order || silenced) return null;

  const left = Math.max(0, WAIT_SECONDS - Math.floor((Date.now() - new Date(order.createdAt)) / 1000));
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');

  const act = async (status) => {
    setBusy(true);
    setError('');
    try {
      await setStatus(order._id, status, status === 'accepted' ? { prepMinutes: prep } : { reason: 'Restaurant could not accept' });
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible animationType="fade" onRequestClose={() => setSilenced(true)}>
      <View style={{ flex: 1, backgroundColor: '#1F1A17' }}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56 }}>
          <View style={{ alignItems: 'center' }}>
            <Pressable onPress={() => setSilenced(true)} accessibilityLabel="Silence the bell" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#3A2E25', borderColor: '#6B5238', borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, height: 36 }}>
              <Ionicons name="volume-high" size={16} color="#FFD9B3" />
              <Text style={{ color: '#FFD9B3', fontWeight: '700', fontSize: 12 }}>Bell is ringing. Tap to silence</Text>
            </Pressable>
            <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 24, borderWidth: 10, borderColor: '#4A2E14' }}>
              <Ionicons name="notifications" size={44} color="#fff" />
            </View>
            <Text style={{ color: '#fff', fontSize: 30, fontWeight: '800', marginTop: 16 }}>New order</Text>
            <Text style={{ color: '#D9CFC6', marginTop: 2 }}>#{order.orderNo} · {order.customer?.name || 'Customer'}</Text>
          </View>

          <View style={{ backgroundColor: '#2D2621', borderRadius: 24, padding: 20, marginTop: 24, gap: 10 }}>
            {order.items.map((it, i) => (
              <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: '#fff', flex: 1 }}>{it.quantity} × {it.name}{it.options?.length ? ` (${it.options.map((o) => o.name).join(', ')})` : ''}</Text>
                <Text style={{ color: '#fff', fontWeight: '800' }}>{taka(it.unitPrice * it.quantity)}</Text>
              </View>
            ))}
            {!!order.note && <Text style={{ color: '#D9CFC6', backgroundColor: '#3A2E25', borderRadius: 12, padding: 10 }}>Customer note: {order.note}</Text>}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopColor: '#4A3D33', borderTopWidth: 1, paddingTop: 12 }}>
              <Text style={{ color: '#D9CFC6' }}>Food total · {order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Paid online'}</Text>
              <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800' }}>{taka(order.subtotal)}</Text>
            </View>
            <Text style={{ color: '#D9CFC6', fontWeight: '700', marginTop: 4 }}>Ready in (minutes)</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {PREP.map((m) => (
                <Pressable key={m} onPress={() => setPrep(m)} style={{ flex: 1, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: prep === m ? colors.primary : '#3A2E25', borderWidth: prep === m ? 0 : 1, borderColor: '#6B5238' }}>
                  <Text style={{ color: '#fff', fontWeight: '800' }}>{m}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <Text style={{ color: '#D9CFC6', textAlign: 'center', marginTop: 16 }}>Auto-reject in <Text style={{ color: '#fff', fontWeight: '800' }}>{mm}:{ss}</Text></Text>
          {!!error && <Text style={{ color: '#FFB3B8', textAlign: 'center', marginTop: 8 }}>{error}</Text>}
          <View style={{ marginTop: 16, gap: 12 }}>
            <Button title={`Accept order · ready in ${prep} min`} onPress={() => act('accepted')} loading={busy} />
            <Pressable onPress={() => act('rejected')} disabled={busy} style={{ height: 52, borderRadius: 16, borderWidth: 2, borderColor: '#6B5F56', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>Reject order</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}
