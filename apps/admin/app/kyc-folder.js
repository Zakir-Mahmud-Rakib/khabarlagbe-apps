import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { useAuth } from '../src/store';
import { API_URL } from '../src/config';
import { Card, Chips, Empty, ErrorText, Input, Pill } from '../src/ui';
import { colors } from '../src/theme';

const RIDER_DOCS = [['nidFront', 'NID front'], ['nidBack', 'NID back'], ['selfie', 'Selfie'], ['license', 'Licence front'], ['licenseBack', 'Licence back'], ['bikePapers', 'Bike papers'], ['bikePapersBack', 'Bike papers back']];
const DRIVER_DOCS = [['nidFront', 'NID front'], ['nidBack', 'NID back'], ['selfie', 'Selfie'], ['license', 'Licence'], ['vehiclePapers', 'Vehicle papers']];
const REST_DOCS = [['tradeLicense', 'Trade licence'], ['nid', 'Owner NID'], ['tin', 'TIN']];

// Every rider and restaurant that ever sent documents, any status. Tap a name to open the pictures.
export default function KycFolder() {
  const token = useAuth((s) => s.token);
  const { data, error, refreshing, refresh } = useLoad('/admin/kyc/folder');
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('all');
  const [open, setOpen] = useState('');
  const items = useMemo(() => {
    if (!data) return [];
    const a = [...data.riders.map((u) => ({ id: u._id, type: 'rider', name: u.name, phone: u.phone, kyc: u.rider?.kyc, docs: RIDER_DOCS })), ...data.restaurants.map((r) => ({ id: r._id, type: 'restaurant', name: r.name, phone: r.phone, kyc: r.kyc, docs: REST_DOCS })), ...(data.drivers || []).map((u) => ({ id: u._id, type: 'driver', name: u.name, phone: u.phone, kyc: u.driver?.kyc, docs: DRIVER_DOCS }))];
    const s = q.trim().toLowerCase();
    return a.filter((x) => (kind === 'all' || x.type === kind) && (!s || `${x.name} ${x.phone}`.toLowerCase().includes(s)));
  }, [data, q, kind]);
  return (
    <SubScreen title="KYC folder" refreshing={refreshing} onRefresh={refresh}>
      <Input value={q} onChangeText={setQ} placeholder="Search name or phone" />
      <Chips items={[['all', 'All'], ['restaurant', 'Restaurant KYC'], ['rider', 'Rider KYC'], ['driver', 'Driver KYC']]} value={kind} onChange={setKind} />
      <ErrorText>{error}</ErrorText>
      {data && !items.length ? <Empty icon="📁" text="No documents" /> : null}
      {items.map((x) => {
        const files = x.docs.filter(([k]) => x.kyc?.[k]);
        const on = open === x.id;
        return (
          <Card key={x.id}>
            <Pressable onPress={() => setOpen(on ? '' : x.id)} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontSize: 22, marginRight: 10 }}>{on ? '📂' : '📁'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', color: colors.text }}>{x.name}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>{x.phone} · {x.type} · {files.length} files</Text>
              </View>
              <Pill text={x.kyc?.status === 'none' || !x.kyc?.status ? 'draft' : x.kyc.status} />
            </Pressable>
            {on ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
                {files.map(([k, l]) => {
                  const u = x.kyc[k];
                  return (
                    <View key={k} style={{ marginRight: 10, width: 150 }}>
                      <Image source={{ uri: u.startsWith('http') ? u : API_URL + u, headers: { Authorization: `Bearer ${token}` } }} style={{ width: 150, height: 110, borderRadius: 12, backgroundColor: colors.field }} resizeMode="cover" />
                      <Text style={{ fontSize: 11, color: colors.muted, marginTop: 4 }}>{l}</Text>
                    </View>
                  );
                })}
              </ScrollView>
            ) : null}
          </Card>
        );
      })}
    </SubScreen>
  );
}
