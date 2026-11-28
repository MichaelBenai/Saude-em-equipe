import React from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { LoginScreen } from '../screens/LoginScreen';
import { ConfidentialityTermScreen } from '../screens/ConfidentialityTermScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { DemandsScreen } from '../screens/DemandsScreen';
import { PatientsScreen } from '../screens/PatientsScreen';
import { AgendaScreen } from '../screens/AgendaScreen';
import { ProfessionalsScreen } from '../screens/ProfessionalsScreen';
import { ReportsScreen } from '../screens/ReportsScreen';
import { MoreScreen } from '../screens/MoreScreen';
import { GestorTabParamList, OperationalTabParamList } from './types';
import { colors } from '../theme/theme';

const OpTab = createBottomTabNavigator<OperationalTabParamList>();
const GestorTab = createBottomTabNavigator<GestorTabParamList>();

const AppTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.background,
    primary: colors.royalBright,
    card: colors.white,
    text: colors.textPrimary,
    border: colors.border,
  },
};

const OperationalTabs: React.FC = () => {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 16 : 8);

  return (
    <OpTab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.royalBright,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: styles.tabLabel,
        tabBarStyle: [
          styles.tabBar,
          { height: 58 + bottomPadding, paddingBottom: bottomPadding },
        ],
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';
          if (route.name === 'InicioTab') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'DemandasTab') {
            iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
          } else if (route.name === 'PacientesTab') {
            iconName = focused ? 'people' : 'people-outline';
          } else if (route.name === 'AgendaTab') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          } else if (route.name === 'MaisTab') {
            iconName = focused
              ? 'ellipsis-horizontal-circle'
              : 'ellipsis-horizontal';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <OpTab.Screen
        name="InicioTab"
        component={HomeScreen}
        options={{ title: 'Início' }}
      />
      <OpTab.Screen
        name="DemandasTab"
        component={DemandsScreen}
        options={{ title: 'Demandas' }}
      />
      <OpTab.Screen
        name="PacientesTab"
        component={PatientsScreen}
        options={{ title: 'Pacientes' }}
      />
      <OpTab.Screen
        name="AgendaTab"
        component={AgendaScreen}
        options={{ title: 'Agenda' }}
      />
      <OpTab.Screen
        name="MaisTab"
        component={MoreScreen}
        options={{ title: 'Mais' }}
      />
    </OpTab.Navigator>
  );
};

const GestorTabs: React.FC = () => {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 16 : 8);

  return (
    <GestorTab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.royalBright,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: styles.tabLabel,
        tabBarStyle: [
          styles.tabBar,
          { height: 58 + bottomPadding, paddingBottom: bottomPadding },
        ],
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';
          if (route.name === 'InicioTab') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'ProfissionaisTab') {
            iconName = focused ? 'shield-checkmark' : 'shield-checkmark-outline';
          } else if (route.name === 'RelatoriosTab') {
            iconName = focused ? 'bar-chart' : 'bar-chart-outline';
          } else if (route.name === 'MaisTab') {
            iconName = focused
              ? 'ellipsis-horizontal-circle'
              : 'ellipsis-horizontal';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <GestorTab.Screen
        name="InicioTab"
        component={HomeScreen}
        options={{ title: 'Início' }}
      />
      <GestorTab.Screen
        name="ProfissionaisTab"
        component={ProfessionalsScreen}
        options={{ title: 'Profissionais' }}
      />
      <GestorTab.Screen
        name="RelatoriosTab"
        component={ReportsScreen}
        options={{ title: 'Relatórios' }}
      />
      <GestorTab.Screen
        name="MaisTab"
        component={MoreScreen}
        options={{ title: 'Mais' }}
      />
    </GestorTab.Navigator>
  );
};

export const AppNavigator: React.FC = () => {
  const { user, isRestoring, precisaAceitarTermo } = useAuth();

  if (isRestoring) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={colors.royalBright} />
        <Text style={styles.loadingText}>Verificando sessão segura...</Text>
      </View>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  if (precisaAceitarTermo) {
    return <ConfidentialityTermScreen />;
  }

  return (
    <NavigationContainer theme={AppTheme}>
      {user.cargo === 'Gestor' ? <GestorTabs /> : <OperationalTabs />}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 6,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
});
