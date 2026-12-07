import { useEffect } from 'react';
import { router } from 'expo-router';
import { useAuth } from './store';
import { getSocket } from './socket';
import { play } from './sound';
import { onNotificationTap, registerPush, setupNotifications } from './push';

setupNotifications();

// Customer: a soft chime whenever the restaurant / rider moves your order forward.
export default function useOrderAlerts() {
  const token = useAuth((s) => s.token);

  useEffect(() => {
    if (!token) return;
    registerPush();
    const s = getSocket();
    if (!s) return;
    const ding = () => play('chime');
    s.on('order:status', ding);
    s.on('order:rider', ding);
    s.on('payment:success', ding);
    const offTap = onNotificationTap((id) => router.push(`/order/${id}`));
    return () => {
      s.off('order:status', ding);
      s.off('order:rider', ding);
      s.off('payment:success', ding);
      offTap();
    };
  }, [token]);
}
