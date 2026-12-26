import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { registerRootComponent } from 'expo';
import * as SecureStore from 'expo-secure-store';

// Start the app. If the app closes because of an error, the reason is shown on the next start (so it can be photographed).
const KEY = 'lastCrash';
try {
  const prev = global.ErrorUtils && global.ErrorUtils.getGlobalHandler && global.ErrorUtils.getGlobalHandler();
  global.ErrorUtils && global.ErrorUtils.setGlobalHandler((e, fatal) => {
    try { SecureStore.setItem(KEY, String((e && (e.stack || e.message)) || e).slice(0, 1800)); } catch {}
    if (prev) prev(e, fatal);
  });
} catch {}

let shown = null;
try {
  shown = SecureStore.getItem(KEY);
  if (shown) SecureStore.deleteItemAsync(KEY).catch(() => {});
} catch {}

let failed = null;
if (!shown) {
  try {
    require('expo-router/entry');
  } catch (e) {
    failed = e;
  }
}

const msg = shown ? 'The app closed last time because of this error:\n\n' + shown : failed ? String((failed && (failed.stack || failed.message)) || failed).slice(0, 1800) : null;
if (msg) {
  registerRootComponent(() => (
    <View style={{ flex: 1, backgroundColor: '#fff', padding: 24, paddingTop: 64 }}>
      <Text style={{ fontSize: 18, fontWeight: '800', color: '#1F1A17' }}>Shop app error</Text>
      <ScrollView style={{ marginTop: 16 }}>
        <Text selectable style={{ color: '#6B625B', fontSize: 12 }}>{msg}</Text>
        <Text style={{ color: '#6B625B', fontSize: 12, marginTop: 16 }}>Take a screenshot, then close and open the app again.</Text>
      </ScrollView>
    </View>
  ));
}
