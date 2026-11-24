import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HomeScreen } from '../screens/HomeScreen';
import { GroupsScreen } from '../screens/GroupsScreen';
import { GroupPatientsScreen } from '../screens/GroupPatientsScreen';
import { RemindersScreen } from '../screens/RemindersScreen';
import { DemandsScreen } from '../screens/DemandsScreen';
import { AgendaScreen } from '../screens/AgendaScreen';
import { ReportsScreen } from '../screens/ReportsScreen';
import { TeamScreen } from '../screens/TeamScreen';
import { MoreScreen } from '../screens/MoreScreen';
import { MainTabParamList, RootStackParamList } from './types';
import { colors } from '../theme/theme';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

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

const MainTabs: React.FC = () => {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 16 : 8);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.royalBright,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: styles.tabLabel,
        tabBarStyle: [
          styles.tabBar,
          {
            height: 58 + bottomPadding,
            paddingBottom: bottomPadding,
          },
        ],
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';
          if (route.name === 'InicioTab') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'PacientesTab') {
            iconName = focused ? 'people' : 'people-outline';
          } else if (route.name === 'AgendaTab') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          } else if (route.name === 'MaisTab') {
            iconName = focused ? 'ellipsis-horizontal-circle' : 'ellipsis-horizontal';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="InicioTab"
        component={HomeScreen}
        options={{ title: 'Início' }}
      />
      <Tab.Screen
        name="PacientesTab"
        component={GroupsScreen}
        options={{ title: 'Pacientes' }}
      />
      <Tab.Screen
        name="AgendaTab"
        component={AgendaScreen}
        options={{ title: 'Agenda' }}
      />
      <Tab.Screen
        name="MaisTab"
        component={MoreScreen}
        options={{ title: 'Mais' }}
      />
    </Tab.Navigator>
  );
};

export const AppNavigator: React.FC = () => {
  return (
    <NavigationContainer theme={AppTheme}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen name="GroupPatients" component={GroupPatientsScreen} />
        <Stack.Screen name="Reminders" component={RemindersScreen} />
        <Stack.Screen name="Demands" component={DemandsScreen} />
        <Stack.Screen name="Reports" component={ReportsScreen} />
        <Stack.Screen name="Team" component={TeamScreen} />
      </Stack.Navigator>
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
});
