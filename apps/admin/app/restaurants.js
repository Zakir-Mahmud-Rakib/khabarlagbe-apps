import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Card, Empty, ErrorText } from '../src/ui';
import { colors } from '../src/theme';

export default function Restaurants() {
  const { data, error, refreshing, refresh, reload } = useLoad('/admin/restaurants');
  const [err, setErr] = useState('');
  const toggle = async (r) => {
    setErr('');
    try {
      await api.patch(`/admin/restaurants/${r._id}/approve`, { isApproved: !r.isApproved });
      reload();
    } catch (e) {
      setErr(e.message);
    }
  };
  const list = data?.restaurants;
  return (
    <SubScreen title="Restaurants" refreshing={refreshing} onRefresh={refresh}>
      <ErrorText>{error || err}</ErrorText>
      {!list && !error && <Empty icon="⏳" text="Loading…" />}
      {list && !list.length && <Empty icon="🏪" text="No restaurants yet" />}
      {list?.map((r) => (
        <Card key={r._id}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: colors.text }}>{r.name}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{r.phone || r.address || ''}</Text>
              <Text style={{ color: r.isApproved ? colors.success : colors.danger, fontSize: 12, fontWeight: '700', marginTop: 2 }}>{r.isApproved ? 'Approved' : 'Waiting approval'}</Text>
            </View>
            <Switch value={!!r.isApproved} onValueChange={() => toggle(r)} trackColor={{ true: colors.primary }} />
          </View>
        </Card>
      ))}
    </SubScreen>
  );
}
