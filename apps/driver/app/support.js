import { useCallback } from 'react';
import { api } from '../src/api';
import ChatView from '../src/ChatView';
import { useT } from '../src/i18n';

export default function Support() {
  const t = useT();
  const load = useCallback(async () => (await api.get('/support')).messages, []);
  const send = useCallback((text) => api.post('/support', { text }), []);
  return <ChatView title={t('supportTitle')} subtitle={t('supportSub')} mine="user" load={load} send={send} starters={[t('s1'), t('s2'), t('s3'), t('s4')]} />;
}
