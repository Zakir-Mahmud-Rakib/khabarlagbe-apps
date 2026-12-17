import { useState } from 'react';
import { Image, ScrollView, Text, TextInput, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { useAuth } from '../src/store';
import { API_URL } from '../src/config';
import { Button, Card, Empty, ErrorText } from '../src/ui';
import { colors } from '../src/theme';

const RIDER_DOCS = [['nidFront', 'NID front'], ['nidBack', 'NID back'], ['selfie', 'Selfie'], ['license', 'License front'], ['licenseBack', 'License back'], ['bikePapers', 'Bike papers front'], ['bikePapersBack', 'Bike papers back']];
const DRIVER_DOCS = [['nidFront', 'NID front'], ['nidBack', 'NID back'], ['selfie', 'Selfie'], ['license', 'Licence'], ['vehiclePapers', 'Vehicle papers']];
const REST_DOCS = [['tradeLicense', 'Trade license'], ['nid', 'Owner NID'], ['tin', 'TIN']];

function Entry({ type, id, name, phone, kyc, docs, done }) {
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
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12 }}>
        {docs.filter(([k]) => kyc?.[k]).map(([k, l]) => {
          const u = kyc[k];
          const uri = u.startsWith('http') ? u : API_URL + u;
          return (
            <View key={k} style={{ marginRight: 10, width: 130 }}>
              <Image source={{ uri, headers: { Authorization: `Bearer ${token}` } }} style={{ width: 130, height: 100, borderRadius: 12, backgroundColor: colors.field }} resizeMode="cover" />
              <Text style={{ fontSize: 11, color: colors.muted, marginTop: 4 }}>{l}</Text>
            </View>
          );
        })}
      </ScrollView>
      <TextInput value={note} onChangeText={setNote} placeholder="Reason (needed to reject)" placeholderTextColor={colors.muted} style={{ height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, marginBottom: 10, color: colors.text }} />
      <ErrorText>{err}</ErrorText>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button title="Approve" onPress={() => act('approved')} loading={busy} small /></View>
        <View style={{ flex: 1 }}><Button title="Reject" onPress={() => act('rejected')} variant="danger" small disabled={busy} /></View>
      </View>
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
      {data?.drivers?.map((u) => <Entry key={u._id} type="driver" id={u._id} name={u.name} phone={u.phone} kyc={u.driver?.kyc} docs={DRIVER_DOCS} done={reload} />)}
      {data?.riders.map((u) => <Entry key={u._id} type="rider" id={u._id} name={u.name} phone={u.phone} kyc={u.rider?.kyc} docs={RIDER_DOCS} done={reload} />)}
    </SubScreen>
  );
}
