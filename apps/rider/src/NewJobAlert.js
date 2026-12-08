import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, taka } from './theme';
import { Button } from './ui';
import { startRing, stopRing } from './sound';
import { activeJob, useJobs } from './jobs';

const SECONDS = 25;

// Full screen "New delivery order". Rings (loops) until Accept, Decline, or the 25 second timer ends.
export default function NewJobAlert() {
  const router = useRouter();
  const { online, available, mine, declined, decline, claim } = useJobs();
  const seen = useRef({});
  const [, tick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const order = online && !activeJob(mine) ? available.find((o) => !declined[o._id]) : null;
  if (order && !seen.current[order._id]) seen.current[order._id] = Date.now();
  const left = order ? Math.max(0, SECONDS - Math.floor((Date.now() - seen.current[order._id]) / 1000)) : 0;

  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (order && left === 0) decline(order._id); // nobody answered: it stays on the job board
  }, [order?._id, left === 0]);
  useEffect(() => {
    if (order && left > 0) startRing('new_order');
    else stopRing('new_order');
    return () => {
      stopRing('new_order');
    };
  }, [order?._id, left > 0]);

  if (!order || left === 0) return null;

  const accept = async () => {
    setBusy(true);
    setError('');
    try {
      await claim(order._id);
      stopRing('new_order');
      router.push(`/job/${order._id}`);
    } catch (e) {
      setError(e.message);
      decline(order._id);
    } finally {
      setBusy(false);
    }
  };
  const cod = order.paymentMethod === 'cod';

  return (
    <Modal visible animationType="fade" onRequestClose={() => decline(order._id)}>
      <View style={{ flex: 1, backgroundColor: '#1F1A17' }}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 56 }}>
          <View style={{ alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#3A2E25', borderColor: '#6B5238', borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, height: 32 }}>
              <Ionicons name="volume-high" size={16} color="#FFD9B3" />
              <Text style={{ color: '#FFD9B3', fontWeight: '700', fontSize: 12 }}>Ringing until you answer</Text>
            </View>
            <View style={{ width: 150, height: 150, borderRadius: 75, borderWidth: 10, borderColor: left > 8 ? colors.accent : '#E5484D', alignItems: 'center', justifyContent: 'center', marginTop: 20 }}>
              <Text style={{ color: '#fff', fontSize: 52, fontWeight: '800' }}>{left}</Text>
              <Text style={{ color: '#D9CFC6', fontSize: 12 }}>seconds left</Text>
            </View>
            <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800', marginTop: 18 }}>New delivery order</Text>
            <Text style={{ color: '#D9CFC6', marginTop: 2 }}>#{order.orderNo} · {cod ? 'Cash on delivery' : 'Paid online'}</Text>
          </View>
          <View style={{ backgroundColor: '#2D2621', borderRadius: 24, padding: 20, marginTop: 22, gap: 14 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <View><Text style={{ color: '#D9CFC6', fontSize: 13, fontWeight: '700' }}>You earn</Text><Text style={{ color: colors.accent, fontSize: 42, fontWeight: '800' }}>{taka((order.deliveryFee || 0) + (order.tip || 0))}</Text></View>
              {!!order.distanceKm && <Text style={{ color: '#D9CFC6', textAlign: 'right' }}>Trip{'\n'}<Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{order.distanceKm} km</Text></Text>}
            </View>
            <View style={{ height: 1, backgroundColor: '#4A3D33' }} />
            <View><Text style={{ color: '#fff', fontWeight: '800' }}>Pickup</Text><Text style={{ color: '#D9CFC6' }}>{order.restaurant?.name}{order.restaurant?.address ? `, ${order.restaurant.address}` : ''}</Text></View>
            <View><Text style={{ color: '#fff', fontWeight: '800' }}>Drop</Text><Text style={{ color: '#D9CFC6' }}>{order.deliveryAddress?.line}</Text></View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopColor: '#4A3D33', borderTopWidth: 1, paddingTop: 12 }}>
              <Text style={{ color: '#D9CFC6' }}>{cod ? 'Cash to collect' : 'Nothing to collect'}</Text>
              <Text style={{ color: '#fff', fontSize: 18, fontWeight: '800' }}>{cod ? taka(order.total) : taka(0)}</Text>
            </View>
          </View>
          {!!error && <Text style={{ color: '#FFB3B8', textAlign: 'center', marginTop: 10 }}>{error}</Text>}
          <View style={{ marginTop: 18, gap: 12 }}>
            <Button title="Accept order" onPress={accept} loading={busy} />
            <Pressable onPress={() => decline(order._id)} disabled={busy} style={{ height: 52, borderRadius: 16, borderWidth: 2, borderColor: '#6B5F56', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>Decline</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}
