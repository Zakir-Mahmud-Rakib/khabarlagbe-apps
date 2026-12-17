import { Text, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { Card, Empty, ErrorText, Pill, when } from '../src/ui';
import { colors, taka } from '../src/theme';

export default function Payments() {
  const { data, error, refreshing, refresh } = useLoad('/admin/payments');
  const list = data?.payments;
  return (
    <SubScreen title="Payments" refreshing={refreshing} onRefresh={refresh}>
      <Text style={{ color: colors.muted, marginBottom: 12 }}>Online (EPS) payments. Cash orders are not listed.</Text>
      <ErrorText>{error}</ErrorText>
      {!list && !error && <Empty icon="⏳" text="Loading…" />}
      {list && !list.length && <Empty icon="💳" text="No online payments yet" />}
      {list?.map((p) => {
        const ok = p.status === 'success' || p.status === 'paid';
        const bad = p.status === 'failed' || p.status === 'cancelled';
        return (
          <Card key={p._id}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', color: colors.text }}>{p.order?.orderNo ? `#${p.order.orderNo}` : p.adRequest ? 'Shop ad' : '-'}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>{when(p.createdAt)}</Text>
              </View>
              <Text style={{ fontWeight: '800', color: colors.text, marginRight: 10 }}>{taka(p.amount ?? p.order?.total)}</Text>
              <Pill text={p.status} color={ok ? '#085041' : bad ? '#791F1F' : '#7A4100'} bg={ok ? '#E1F5EE' : bad ? '#FCEBEB' : '#FDE9D4'} />
            </View>
          </Card>
        );
      })}
    </SubScreen>
  );
}
