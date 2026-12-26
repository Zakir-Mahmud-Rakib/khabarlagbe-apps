import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { registerRootComponent } from 'expo';

// Start the app. If a file crashes while loading, show the reason on screen instead of closing the app.
let failed = null;
try {
  require('expo-router/entry');
} catch (e) {
  failed = e;
}

if (failed) {
  const msg = String((failed && (failed.stack || failed.message)) || failed).slice(0, 4000);
  registerRootComponent(() => (
    <View style={{ flex: 1, backgroundColor: '#fff', padding: 24, paddingTop: 64 }}>
      <Text style={{ fontSize: 18, fontWeight: '800', color: '#1F1A17' }}>Shop app could not start</Text>
      <ScrollView style={{ marginTop: 16 }}>
        <Text selectable style={{ color: '#6B625B', fontSize: 12 }}>{msg}</Text>
      </ScrollView>
    </View>
  ));
}
