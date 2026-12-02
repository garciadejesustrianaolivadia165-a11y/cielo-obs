import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getDb } from './src/db';
import type { CieloStackParams } from './src/navigation';
import ListaScreen from './src/screens/ListaScreen';
import NuevaScreen from './src/screens/NuevaScreen';
import DetalleScreen from './src/screens/DetalleScreen';
import AcercaScreen from './src/screens/AcercaScreen';
import { colors } from './src/theme';

const Stack = createNativeStackNavigator<CieloStackParams>();
const Tab = createBottomTabNavigator();

const tema = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bgAlt, text: colors.text, border: colors.border, primary: colors.accent },
};

const header = {
  headerStyle: { backgroundColor: colors.bgAlt },
  headerTintColor: colors.text,
  headerTitleStyle: { fontWeight: '700' as const },
};

function CieloStack() {
  return (
    <Stack.Navigator screenOptions={header}>
      <Stack.Screen
        name="Lista"
        component={ListaScreen}
        options={{
          title: 'Observaciones del Cielo',
          headerLeft: () => <Ionicons name="moon" size={20} color={colors.accent} style={{ marginRight: 10 }} />,
        }}
      />
      <Stack.Screen name="Nueva" component={NuevaScreen} options={{ title: 'Nueva observación' }} />
      <Stack.Screen name="Detalle" component={DetalleScreen} options={{ title: 'Detalle' }} />
    </Stack.Navigator>
  );
}

export default function App() {
  const [lista, setLista] = useState(false);

  useEffect(() => { getDb().then(() => setLista(true)); }, []);

  if (!lista) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer theme={tema}>
        <StatusBar style="light" />
        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerShown: route.name !== 'Cielo',
            ...header,
            tabBarStyle: { backgroundColor: colors.bgAlt, borderTopColor: colors.border },
            tabBarActiveTintColor: colors.accent,
            tabBarInactiveTintColor: colors.muted,
            tabBarIcon: ({ color, size }) => (
              <Ionicons name={route.name === 'Cielo' ? 'star' : 'person-circle'} size={size} color={color} />
            ),
          })}
        >
          <Tab.Screen name="Cielo" component={CieloStack} options={{ title: 'Observaciones' }} />
          <Tab.Screen name="Acerca" component={AcercaScreen} options={{ title: 'Acerca de' }} />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
