import { useState } from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import { api } from './api';
import useLoad from './useLoad';
import { Button, ErrorText } from './ui';
import { colors } from './theme';

function RiderPick({ q, onPick }) {
  const { data, error } = useLoad(`/admin/orders/riders/list${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  return (
    <View style={{ maxHeight: 320 }}>
      <ErrorText>{error}</ErrorText>
      {(data?.riders || []).map((u) => (
        <Pressable key={u._id} onPress={() => onPick(u._id)} style={{ paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
          <Text style={{ fontWeight: '800', color: colors.text }}>{u.name}{u.rider?.isOnline ? '  🟢' : ''}</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{u.phone}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const FINAL = ['delivered', 'cancelled', 'rejected'];

// "Assign rider" and "Cancel order" for one order (the same two actions the web panel has).
export default function OrderActions({ order, onChanged }) {
  const [mode, setMode] = useState(null); // 'rider' | 'cancel'
  const [reason, setReason] = useState('');
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (FINAL.includes(order.status)) return null;
  const close = () => { setMode(null); setErr(''); setReason(''); setQ(''); };
  const run = async (fn) => {
    setBusy(true);
    setErr('');
    try { await fn(); close(); onChanged && onChanged(); } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const assign = (riderId) => run(() => api.patch(`/admin/orders/${order._id}/rider`, { riderId }));
  const cancel = () => run(() => api.patch(`/orders/${order._id}/status`, { status: 'cancelled', reason: reason.trim() || 'Cancelled by admin' }));
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
      <Pressable onPress={() => setMode('rider')} style={{ flex: 1, height: 42, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.primary, fontWeight: '800' }}>{order.rider ? 'Change rider' : 'Assign rider'}</Text>
      </Pressable>
      <Pressable onPress={() => setMode('cancel')} style={{ flex: 1, height: 42, borderRadius: 12, backgroundColor: '#FCEBEB', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.danger, fontWeight: '800' }}>Cancel order</Text>
      </Pressable>
      <Modal visible={!!mode} transparent animationType="slide" onRequestClose={close}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, maxHeight: '80%' }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 10 }}>{mode === 'cancel' ? `Cancel #${order.orderNo}?` : `Rider for #${order.orderNo}`}</Text>
            {mode === 'cancel' ? (
              <>
                <TextInput value={reason} onChangeText={setReason} placeholder="Reason (the customer sees it)" placeholderTextColor={colors.muted} style={{ height: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, marginBottom: 10, color: colors.text }} />
                <ErrorText>{err}</ErrorText>
                <Button variant="danger" title="Yes, cancel this order" onPress={cancel} loading={busy} />
              </>
            ) : (
              <>
                <TextInput value={q} onChangeText={setQ} placeholder="Search rider name or phone" placeholderTextColor={colors.muted} style={{ height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, marginBottom: 10, color: colors.text }} />
                <ErrorText>{err}</ErrorText>
                <RiderPick q={q} onPick={assign} />
              </>
            )}
            <Button title="Close" variant="outline" onPress={close} style={{ marginTop: 10 }} />
          </View>
        </View>
      </Modal>
    </View>
  );
}
