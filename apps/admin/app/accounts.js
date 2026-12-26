import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import SubScreen from '../src/SubScreen';
import { Ionicons } from '../src/Icon';
import { lvl, usePerms } from '../src/perms';
import { Card } from '../src/ui';
import { colors } from '../src/theme';

// The panel's Accounts menu with its sub menus. Each item shows only if this login has that permission.
export const ACC_SUB = [
  ['/acc-overview', 'Overview', 'acc_overview', 'stats-chart', 'Income, what we owe, today in and out'],
  ['/acc-new', 'New entry', 'acc_entry', 'add-circle', 'Expense, income, pay a shop or rider, fix a balance'],
  ['/acc-money', 'Money accounts', 'acc_money', 'wallet', 'bKash, Nagad, banks and cash points, move money'],
  ['/acc-money?cash=1', 'Cash points', 'acc_cash', 'cash', 'Each place with its own cash and ledger'],
  ['/acc-ledgers?kind=shops', 'Shop ledger', 'acc_shop', 'storefront', 'Restaurants, groceries, pharmacies'],
  ['/acc-ledgers?kind=riders', 'Rider ledger', 'acc_rider', 'bicycle', 'Cash held and earnings to pay'],
  ['/acc-ledgers?kind=drivers', 'Ride driver ledger', 'acc_driver', 'car-sport', 'Commission due by ride type'],
  ['/acc-ledgers?kind=customers', 'Customer ledger', 'acc_customer', 'people', 'Orders and wallet of each customer'],
  ['/acc-daily', 'Daily receive and pay', 'acc_daily', 'calendar', 'What came in and went out each day'],
  ['/acc-journal', 'Journal and accounts', 'acc_journal', 'book', 'Chart of accounts, journal, activity log'],
  ['/acc-reports', 'Financial reports', 'acc_reports', 'document-text', 'Trial balance, profit and loss, balance sheet'],
];

export default function Accounts() {
  const router = useRouter();
  const ps = usePerms();
  const items = ACC_SUB.filter((x) => lvl(ps, x[2], 'view'));
  return (
    <SubScreen title="Accounts">
      {!items.length && <Text style={{ color: colors.muted }}>You have no Accounts menu yet. Ask the owner.</Text>}
      {items.map(([path, label, , icon, sub]) => (
        <Pressable key={path} onPress={() => router.push(path)}>
          <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}><Ionicons name={icon} size={22} color={colors.primary} /></View>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', color: colors.text, fontSize: 15 }}>{label}</Text><Text style={{ color: colors.muted, fontSize: 12 }}>{sub}</Text></View>
            <Ionicons name="chevron-forward" size={20} color={colors.muted} />
          </Card>
        </Pressable>
      ))}
    </SubScreen>
  );
}
