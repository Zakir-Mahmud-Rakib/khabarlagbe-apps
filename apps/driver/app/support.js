import { useCallback } from 'react';
import { api } from '../src/api';
import ChatView from '../src/ChatView';

const STARTERS = ['Payment question', 'Commission hand-in', 'App problem', 'Account or documents'];

export default function Support() {
  const load = useCallback(async () => (await api.get('/support')).messages, []);
  const send = useCallback((text) => api.post('/support', { text }), []);
  return <ChatView title="Khabar Lagbe Admin" subtitle="Usually replies in a few minutes" mine="user" load={load} send={send} starters={STARTERS} />;
}
