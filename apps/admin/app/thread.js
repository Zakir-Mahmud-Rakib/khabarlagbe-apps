import { useCallback } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { api } from '../src/api';
import ChatView from '../src/ChatView';

export default function Thread() {
  const { id, name, role } = useLocalSearchParams();
  const load = useCallback(async () => (await api.get('/admin/support/' + id)).messages, [id]);
  const send = useCallback((text) => api.post('/admin/support/' + id, { text }), [id]);
  return <ChatView title={String(name || 'Chat')} subtitle={role === 'restaurant' ? 'Restaurant' : 'Rider'} mine="admin" load={load} send={send} quick={['Paying today', 'Send screenshot', 'Noted']} />;
}
