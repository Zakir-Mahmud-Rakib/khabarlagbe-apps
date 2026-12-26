import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { useAuth } from '../src/store';
import { API_URL } from '../src/config';
import { Alert } from 'react-native';
import { lvl, usePerms } from '../src/perms';
import { Button, Card, Empty, ErrorText } from '../src/ui';
import { colors } from '../src/theme';
import KycPhotos from '../src/KycPhotos';

const RIDER_DOCS = [['nidFront', 'NID front'], ['nidBack', 'NID back'], ['guarantorNidFront', 'Guarantor NID front'], ['guarantorNidBack', 'Guarantor NID back'], ['selfie', 'Selfie'], ['license', 'Licence front'], ['licenseBack', 'Licence back'], ['bikePapers', 'Bike papers front'], ['bikePapersBack', 'Bike papers back']];
const DRIVER_DOCS = [['nidFront', 'NID front'], ['nidBack', 'NID back'], ['selfie', 'Selfie'], ['license', 'Licence'], ['vehiclePapers', 'Vehicle papers']];
const REST_DOCS = [['tradeLicense', 'Trade license'], ['nid', 'Owner NID'], ['tin', 'TIN']];

function Entry({ type, id, name, phone, kyc, docs, extra, vt, done }) {
  const canAct = lvl(usePerms(), 'kyc', 'full');
  const token = useAuth((s) => s.token);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const act = async (status) => {
    if (status === 'rejected' && !note.trim()) return setErr('Write the reason first');
    setBusy(true);
    setErr('');
    try {
      await api.patch('/admin/kyc', { type, id, status, note });
      done();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  };
  return (
    <Card>
      <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{name}</Text>
      <Text style={{ color: colors.muted, fontSize: 12 }}>{phone} · {type} · {kyc?.status}</Text>
      {extra ? <Text style={{ color: colors.text, marginTop: 6, fontWeight: '600' }}>{extra}</Text> : null}
      {type === 'rider' ? (
        <Text onPress={() => Alert.alert('Change delivery type', `Make ${name} a ${vt === 'bicycle' ? 'Bike' : 'Cycle'} rider? They go offline and must send documents again.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Change', onPress: async () => { try { await api.post(`/admin/riders/${id}/vehicle`, { vehicleType: vt === 'bicycle' ? 'motorbike' : 'bicycle' }); done(); } catch (e) { Alert.alert('Could not change', e.message); } } }])} style={{ color: colors.primary, fontWeight: '800', marginTop: 6 }}>Change to {vt === 'bicycle' ? 'Bike' : 'Cycle'} (admin only)</Text>
      ) : null}
      <KycPhotos files={docs.filter(([k]) => kyc?.[k]).map(([k, l]) => [k, l, kyc[k]])} />
      <TextInput value={note} onChangeText={setNote} placeholder="Reason (needed to reject)" placeholderTextColor={colors.muted} style={{ height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, marginBottom: 10, color: colors.text }} />
      <ErrorText>{err}</ErrorText>
      {canAct ? <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button title="Approve" onPress={() => act('approved')} loading={busy} small /></View>
        <View style={{ flex: 1 }}><Button title="Reject" onPress={() => act('rejected')} variant="danger" small disabled={busy} /></View>
      </View> : <Text style={{ color: colors.muted, fontSize: 12 }}>You can view this, but not approve or reject.</Text>}
    </Card>
  );
}

export default function Kyc() {
  const { data, error, refreshing, refresh, reload } = useLoad('/admin/kyc');
  const none = data && !data.riders.length && !data.restaurants.length && !(data.drivers || []).length;
  return (
    <SubScreen title="KYC review" refreshing={refreshing} onRefresh={refresh}>
      <ErrorText>{error}</ErrorText>
      {!data && !error && <Empty icon="⏳" text="Loading…" />}
      {none && <Empty icon="✅" text="Nothing waiting for review" />}
      {data?.restaurants.map((r) => <Entry key={r._id} type="restaurant" id={r._id} name={r.name} phone={r.phone} kyc={r.kyc} docs={REST_DOCS} done={reload} />)}
      {data?.drivers?.map((u) => <Entry key={u._id} type="driver" id={u._id} name={u.name} phone={u.phone} kyc={u.driver?.kyc} docs={DRIVER_DOCS} extra={u.driver?.vehicleType?.name ? `Vehicle: ${u.driver.vehicleType.name}${u.driver.plate ? ' · ' + u.driver.plate : ''}` : ''} done={reload} />)}
      {data?.riders.map((u) => <Entry key={u._id} type="rider" id={u._id} name={u.name} phone={u.phone} kyc={u.rider?.kyc} docs={u.rider?.vehicleType === 'bicycle' ? RIDER_DOCS.filter(([k]) => ['nidFront', 'nidBack', 'guarantorNidFront', 'guarantorNidBack'].includes(k)) : RIDER_DOCS.filter(([k]) => !k.startsWith('guarantor'))} vt={u.rider?.vehicleType} extra={`${u.rider?.vehicleType === 'bicycle' ? 'Cycle rider' : 'Bike rider'}${u.rider?.guarantorName ? ` · guarantor ${u.rider.guarantorName} ${u.rider.guarantorPhone || ''}` : ''}`} done={reload} />)}
    </SubScreen>
  );
}
