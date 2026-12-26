import { ProfileActions } from '../src/ProfileTools';
import { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { useAuth } from '../src/store';
import { API_URL } from '../src/config';
import { Button, Card, Empty, ErrorText, Input, Pill, Segment, when } from '../src/ui';
import { colors } from '../src/theme';
import KycPhotos from '../src/KycPhotos';

const taka = (n) => `৳${Math.round(n || 0)}`;
const DOCS = [['nidFront', 'NID front'], ['nidBack', 'NID back'], ['selfie', 'Selfie'], ['license', 'Licence'], ['vehiclePapers', 'Vehicle papers']];
const LIVE = ['searching', 'accepted', 'arrived', 'ongoing'];

function RideList() {
  const [status, setStatus] = useState('');
  const { data, error, reload } = useLoad(`/admin/rides?status=${status}`, 15000);
  const sum = useLoad('/admin/rides/summary', 15000).data;
  const cancel = (r) => Alert.alert('Cancel this ride?', `${r.rideNo}`, [{ text: 'No', style: 'cancel' }, { text: 'Cancel ride', style: 'destructive', onPress: async () => { try { await api.post(`/admin/rides/${r._id}/cancel`, { reason: 'Cancelled by admin' }); reload(); } catch (e) { Alert.alert('Could not cancel', e.message); } } }]);
  return (
    <>
      {sum ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          {[['Searching', sum.searching], ['On road', sum.active], ['Done today', sum.completedToday], ['Fares today', taka(sum.fareToday)], ['Commission', taka(sum.commissionToday)], ['Online', `${sum.online}/${sum.drivers}`]].map(([l, v]) => (
            <View key={l} style={{ width: '31%', backgroundColor: '#fff', borderRadius: 14, padding: 10 }}><Text style={{ color: colors.muted, fontSize: 11 }}>{l}</Text><Text style={{ fontWeight: '800', fontSize: 17, color: colors.text }}>{v}</Text></View>
          ))}
        </View>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        {['', 'searching', 'accepted', 'ongoing', 'completed', 'cancelled', 'expired'].map((k) => (
          <Pressable key={k} onPress={() => setStatus(k)} style={{ paddingHorizontal: 14, height: 36, borderRadius: 999, justifyContent: 'center', marginRight: 8, backgroundColor: status === k ? colors.primary : '#fff' }}>
            <Text style={{ fontWeight: '700', color: status === k ? '#fff' : colors.text }}>{k || 'All'}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <ErrorText>{error}</ErrorText>
      {data && data.rides.length === 0 ? <Empty icon="🚖" text="No rides yet" /> : null}
      {data?.rides.map((r) => (
        <Card key={r._id}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, fontWeight: '800', color: colors.text }}>{r.rideNo} · {r.vehicleType?.name}</Text>
            <Pill text={r.status} />
          </View>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{when(r.createdAt)} · {r.distanceKm?.toFixed(1)} km</Text>
          <Text style={{ marginTop: 8, color: colors.text }}>{r.customer?.name} {r.customer?.phone ? `· ${r.customer.phone}` : ''}</Text>
          <Text style={{ color: colors.muted }}>{r.driver ? `Driver: ${r.driver.name} · ${r.driver.driver?.plate || ''}` : 'No driver yet'}</Text>
          <Text style={{ color: colors.text, fontSize: 12, marginTop: 6 }} numberOfLines={2}>{r.pickup?.address} → {r.drop?.address}</Text>
          <Text style={{ fontWeight: '800', marginTop: 6, color: colors.text }}>{taka(r.finalFare || r.offerFare)}{r.commission ? `  ·  commission ${taka(r.commission)}` : ''}</Text>
          {LIVE.includes(r.status) ? <Button small variant="danger" title="Cancel ride" onPress={() => cancel(r)} style={{ marginTop: 10 }} /> : null}
        </Card>
      ))}
    </>
  );
}

function ChangeVehicle({ d, done }) {
  const [open, setOpen] = useState(false);
  const types = useLoad(open ? '/admin/rides/types' : '/admin/rides/settings');
  const list = open ? types.data?.types || [] : [];
  const pick = (v) => Alert.alert(`Change to ${v.name}?`, 'The driver goes offline and must send documents again for the new vehicle.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Change', onPress: async () => { try { await api.post(`/admin/rides/drivers/${d._id}/vehicle`, { vehicleTypeId: v._id }); setOpen(false); done(); } catch (e) { Alert.alert('Could not change', e.message); } } },
  ]);
  return (
    <View style={{ marginTop: 8 }}>
      <Pressable onPress={() => setOpen(!open)}><Text style={{ color: colors.primary, fontWeight: '800' }}>{open ? 'Close' : 'Change vehicle (admin only)'}</Text></Pressable>
      {open ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{list.map((v) => <Pressable key={v._id} onPress={() => pick(v)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.field }}><Text style={{ fontWeight: '700', color: colors.text }}>{v.name}</Text></Pressable>)}</View> : null}
    </View>
  );
}

function DriverCard({ d, done }) {
  const token = useAuth((s) => s.token);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const k = d.driver?.kyc || {};
  const act = async (what) => {
    if (what === 'reject' && !note.trim()) return Alert.alert('Write the reason first');
    setBusy(true);
    try { await api.post(`/admin/rides/drivers/${d._id}/${what}`, { note }); done(); } catch (e) { Alert.alert('Could not update', e.message); setBusy(false); }
  };
  return (
    <Card>
      <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{d.name}</Text>
      <Text style={{ color: colors.muted, fontSize: 12 }}>{d.phone} · {d.driver?.vehicleType?.name || 'no vehicle'} · {d.driver?.plate || ''} · KYC {k.status}</Text>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{d.driver?.ratingCount ? `★ ${Number(d.driver.rating).toFixed(1)} (${d.driver.ratingCount})` : 'No ratings'} · owes {taka(d.owes)}{d.driver?.isOnline ? ' · online' : ''}</Text>
      <ProfileActions u={d} base={`/admin/rides/drivers/${d._id}`} onDone={done} />
      <ChangeVehicle d={d} done={done} />
      {k.status === 'pending' || k.status === 'rejected' ? (
        <>
          <KycPhotos files={DOCS.filter(([x]) => k[x]).map(([x, l]) => [x, l, k[x]])} />
          <TextInput value={note} onChangeText={setNote} placeholder="Reason (needed to reject)" placeholderTextColor={colors.muted} style={{ height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, marginBottom: 10, color: colors.text }} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Button title="Approve" small onPress={() => act('approve')} loading={busy} /></View>
            <View style={{ flex: 1 }}><Button title="Reject" small variant="danger" onPress={() => act('reject')} disabled={busy} /></View>
          </View>
        </>
      ) : null}
    </Card>
  );
}

function AddDriver({ onDone }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [made, setMade] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const save = async () => {
    setBusy(true); setErr('');
    try { const r = await api.post('/admin/rides/drivers', { name, phone }); setMade(r); setName(''); setPhone(''); onDone(); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  if (!open) return <Button title="+ Add driver" onPress={() => { setOpen(true); setMade(null); }} small />;
  return (
    <Card>
      {made ? (
        <>
          <Text style={{ fontWeight: '800', color: colors.text }}>Driver created</Text>
          <Text selectable style={{ marginTop: 6, color: colors.text }}>Phone: {made.phone}{'\n'}Password: {made.password}</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>Copy the password now, it is shown once. After login the driver app asks for his documents; approve them in KYC review.</Text>
          <View style={{ marginTop: 10 }}><Button title="Done" onPress={() => { setOpen(false); setMade(null); }} small /></View>
        </>
      ) : (
        <>
          <Input value={name} onChangeText={setName} placeholder="Driver name" />
          <Input value={phone} onChangeText={setPhone} placeholder="Phone (empty = random test number)" keyboardType="phone-pad" />
          <ErrorText>{err}</ErrorText>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Button title="Create driver" onPress={save} loading={busy} disabled={!name.trim()} small /></View>
            <View style={{ flex: 1 }}><Button title="Cancel" onPress={() => setOpen(false)} variant="outline" small /></View>
          </View>
        </>
      )}
    </Card>
  );
}

function Drivers() {
  const [status, setStatus] = useState('pending');
  const { data, error, reload } = useLoad(`/admin/rides/drivers?status=${status}`, 20000);
  return (
    <>
      <Segment items={[{ key: 'pending', label: 'Waiting' }, { key: 'approved', label: 'Approved' }, { key: 'none', label: 'No docs' }, { key: '', label: 'All' }]} value={status} onChange={setStatus} />
      <AddDriver onDone={reload} />
      <ErrorText>{error}</ErrorText>
      {data && data.drivers.length === 0 ? <Empty icon="✅" text="No drivers here" /> : null}
      {data?.drivers.map((d) => <DriverCard key={d._id} d={d} done={reload} />)}
    </>
  );
}

function TypeEditor({ item, onDone }) {
  const [f, setF] = useState({ name: '', nameBn: '', icon: 'cng', seats: '3', baseFare: '40', perKm: '18', perMin: '1', minFare: '60', commissionPct: '10', isActive: true, ...Object.fromEntries(Object.entries(item || {}).map(([k, v]) => [k, typeof v === 'number' ? String(v) : v])) });
  const [err, setErr] = useState('');
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const save = async () => {
    const body = { ...f }; ['seats', 'baseFare', 'perKm', 'perMin', 'minFare', 'commissionPct'].forEach((k) => { body[k] = Number(f[k]) || 0; });
    try { item?._id ? await api.put(`/admin/rides/types/${item._id}`, body) : await api.post('/admin/rides/types', body); onDone(); } catch (e) { setErr(e.message); }
  };
  return (
    <Card>
      <Text style={{ fontWeight: '800', fontSize: 16, marginBottom: 10, color: colors.text }}>{item?._id ? 'Edit vehicle' : 'Add vehicle'}</Text>
      <Input label="Name" value={f.name} onChangeText={set('name')} placeholder="CNG" />
      <Input label="Bangla name" value={f.nameBn || ''} onChangeText={set('nameBn')} />
      <Input label="Icon (cng, auto, moto, car, micro, van, ambulance)" value={f.icon} onChangeText={set('icon')} autoCapitalize="none" />
      <Input label="Seats shown to customers (optional, e.g. 12-14)" value={f.seatsText || ''} onChangeText={set('seatsText')} />
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}><Text style={{ flex: 1, fontWeight: '700', color: colors.text }}>Show seat count to customers</Text><Switch value={f.showSeats !== false} onValueChange={set('showSeats')} /></View>
      {[['seats', 'Seats'], ['baseFare', 'Starting fare ৳'], ['perKm', 'Per km ৳'], ['perMin', 'Per minute ৳'], ['minFare', 'Minimum fare ৳'], ['commissionPct', 'Commission %']].map(([k, l]) => <Input key={k} label={l} value={String(f[k])} onChangeText={set(k)} keyboardType="decimal-pad" />)}
      <Text style={{ fontSize: 13, color: colors.muted, fontWeight: '600', marginBottom: 6 }}>Documents the driver must send</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        {[['', 'Automatic'], ['nid', 'NID only'], ['full', 'NID, selfie, licence, papers']].map(([k, l]) => <Pressable key={k} onPress={() => set('docs')(k)} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: (f.docs || '') === k ? colors.primary : '#fff', borderWidth: 1, borderColor: colors.border }}><Text style={{ fontWeight: '700', color: (f.docs || '') === k ? '#fff' : colors.text }}>{l}</Text></Pressable>)}
      </View>
      <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 12 }}>Automatic: auto-rickshaw and easy-bike need only NID, every other vehicle needs everything.</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}><Text style={{ flex: 1, fontWeight: '700', color: colors.text }}>Active</Text><Switch value={!!f.isActive} onValueChange={set('isActive')} /></View>
      <ErrorText>{err}</ErrorText>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button title="Save" small onPress={save} /></View>
        <View style={{ flex: 1 }}><Button title="Close" small variant="outline" onPress={onDone} /></View>
      </View>
    </Card>
  );
}

function Types() {
  const { data, error, reload } = useLoad('/admin/rides/types');
  const [edit, setEdit] = useState(null);
  const del = (t) => Alert.alert(`Delete ${t.name}?`, '', [{ text: 'No', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => { try { await api.del(`/admin/rides/types/${t._id}`); reload(); } catch (e) { Alert.alert('Could not delete', e.message); } } }]);
  if (edit) return <TypeEditor item={edit._id ? edit : null} onDone={() => { setEdit(null); reload(); }} />;
  return (
    <>
      <Button title="Add vehicle" small onPress={() => setEdit({})} style={{ marginBottom: 12 }} />
      <ErrorText>{error}</ErrorText>
      {data?.types.map((t) => (
        <Card key={t._id}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ flex: 1, fontWeight: '800', fontSize: 16, color: colors.text }}>{t.name} <Text style={{ color: colors.muted, fontWeight: '500' }}>{t.nameBn}</Text></Text><Pill text={t.isActive ? 'Active' : 'Off'} /></View>
          <Text style={{ color: colors.muted, marginTop: 4 }}>{taka(t.baseFare)} start + {taka(t.perKm)}/km + {taka(t.perMin)}/min · min {taka(t.minFare)} · {t.seats} seats · commission {t.commissionPct}%</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            <View style={{ flex: 1 }}><Button title="Edit" small variant="outline" onPress={() => setEdit(t)} /></View>
            <View style={{ flex: 1 }}><Button title="Delete" small variant="danger" onPress={() => del(t)} /></View>
          </View>
        </Card>
      ))}
    </>
  );
}

function RiderRules() {
  const { data, error } = useLoad('/admin/rider-rules');
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState('');
  const cur = s || data?.rules;
  if (!cur) return <ErrorText>{error}</ErrorText>;
  const save = async () => { try { const d = await api.put('/admin/rider-rules', cur); setS(d.rules); setMsg('Saved'); } catch (e) { setMsg(e.message); } };
  return (
    <Card>
      <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, marginBottom: 4 }}>Food delivery riders</Text>
      <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 10 }}>Cycle riders see only short orders. A rider may carry more than one order when drop-offs or shops are close.</Text>
      {[['cycleKm', 'Cycle rider limit (km, both legs)'], ['maxOrders', 'Most orders a rider carries at once'], ['nearKm', 'Orders count as near when within (km)']].map(([k, l]) => <Input key={k} label={l} value={String(cur[k])} onChangeText={(v) => setS({ ...cur, [k]: v.replace(/[^0-9.]/g, '') })} keyboardType="decimal-pad" />)}
      {msg ? <Text style={{ color: colors.muted, marginBottom: 8 }}>{msg}</Text> : null}
      <Button title="Save rider rules" onPress={save} />
    </Card>
  );
}

function Rules() {
  const { data, error } = useLoad('/admin/rides/settings');
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState('');
  const cur = s || data?.settings;
  if (!cur) return <ErrorText>{error}</ErrorText>;
  const set = (k, v) => setS({ ...cur, [k]: v });
  const rows = [['requestOpenMinutes', 'Keep request open (minutes)'], ['driverResponseSeconds', 'Driver answer time (seconds)'], ['bidValidSeconds', 'Driver offer valid (seconds)'], ['searchRadiusKm', 'Search radius (km)']];
  const save = async () => { try { const d = await api.put('/admin/rides/settings', cur); setS(d.settings); setMsg('Saved'); } catch (e) { setMsg(e.message); } };
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}><Text style={{ flex: 1, fontWeight: '700', color: colors.text }}>Ride service is on</Text><Switch value={!!cur.enabled} onValueChange={(v) => set('enabled', v)} /></View>
      {rows.map(([k, l]) => <Input key={k} label={l} value={String(cur[k])} onChangeText={(v) => set(k, Number(v.replace(/[^0-9.]/g, '')) || 0)} keyboardType="decimal-pad" />)}
      {msg ? <Text style={{ color: colors.muted, marginBottom: 8 }}>{msg}</Text> : null}
      <Button title="Save" onPress={save} />
    </Card>
  );
}

export default function Rides() {
  const [tab, setTab] = useState('rides');
  return (
    <SubScreen title="Rides">
      <Segment items={[{ key: 'rides', label: 'Rides' }, { key: 'drivers', label: 'Drivers' }, { key: 'types', label: 'Fares' }, { key: 'rules', label: 'Rules' }]} value={tab} onChange={setTab} />
      {tab === 'rides' && <RideList />}
      {tab === 'drivers' && <Drivers />}
      {tab === 'types' && <Types />}
      {tab === 'rules' && <Rules />}
      {tab === 'rules' && <RiderRules />}
    </SubScreen>
  );
}
