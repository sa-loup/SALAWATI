import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../context/AppContext';
import { colors } from '../lib/theme';

function RootStack() {
  const { ready, name } = useApp();
  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bgBottom, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  const hasName = Boolean(name);
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bgBottom } }}>
      <Stack.Protected guard={hasName}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      <Stack.Protected guard={!hasName}>
        <Stack.Screen name="welcome" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="light" />
        <RootStack />
      </AppProvider>
    </SafeAreaProvider>
  );
}
