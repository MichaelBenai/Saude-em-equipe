import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BrandLogo } from '../components/BrandLogo';
import { useAppData } from '../context/AppDataContext';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors, radius, shadow, spacing } from '../theme/theme';

type HomeNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'InicioTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

interface DashboardTile {
  key: string;
  title: string;
  subtitle: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  iconColor: string;
  iconBg: string;
  badgeCount?: number;
  onPress: () => void;
}

export const HomeScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<HomeNavProp>();
  const {
    db,
    pendingRemindersCount,
    receivedDemandsCount,
    totalPatientsCount,
  } = useAppData();

  const todayAppointmentsCount = db.appointments.filter(
    (a) => a.dayLabel === 'Hoje' && !a.completed
  ).length;

  const tiles: DashboardTile[] = [
    {
      key: 'pacientes',
      title: 'Pacientes',
      subtitle: 'Acompanhamento',
      icon: 'account-group',
      iconColor: '#0288D1',
      iconBg: '#E1F5FE',
      onPress: () => navigation.navigate('PacientesTab'),
    },
    {
      key: 'demandas',
      title: 'Demandas',
      subtitle: 'ACS → Enfermagem',
      icon: 'comment-processing',
      iconColor: '#E91E63',
      iconBg: '#FCE4EC',
      badgeCount: receivedDemandsCount,
      onPress: () => navigation.navigate('Demands'),
    },
    {
      key: 'agenda',
      title: 'Agenda',
      subtitle: 'Consultas e visitas',
      icon: 'calendar-month',
      iconColor: '#1976D2',
      iconBg: '#E3F2FD',
      onPress: () => navigation.navigate('AgendaTab'),
    },
    {
      key: 'lembretes',
      title: 'Lembretes',
      subtitle: 'Avisos da equipe',
      icon: 'bell',
      iconColor: '#F59E0B',
      iconBg: '#FFF8E1',
      badgeCount: pendingRemindersCount,
      onPress: () => navigation.navigate('Reminders'),
    },
    {
      key: 'relatorios',
      title: 'Relatórios',
      subtitle: 'e Indicadores',
      icon: 'chart-bar',
      iconColor: '#2E7D32',
      iconBg: '#E8F5E9',
      onPress: () => navigation.navigate('Reports'),
    },
    {
      key: 'equipe',
      title: 'Equipe',
      subtitle: 'Comunicação',
      icon: 'account-multiple',
      iconColor: '#1E88E5',
      iconBg: '#E3F2FD',
      onPress: () => navigation.navigate('Team'),
    },
  ];

  return (
    <View style={styles.screen}>
      {/* Cabeçalho azul institucional fiel ao mockup */}
      <LinearGradient
        colors={[colors.navyDark, colors.navy, colors.royal]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: Math.max(insets.top, 14) + 12 }]}
      >
        <View style={styles.heroRow}>
          <View style={styles.brandRow}>
            <BrandLogo size={54} variant="onDark" />
            <View style={styles.brandTextBox}>
              <Text style={styles.brandTitle}>Saúde</Text>
              <Text style={styles.brandTitle}>em Equipe</Text>
              <Text style={styles.brandSubtitle}>UBS</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.bellButton}
            onPress={() => navigation.navigate('Reminders')}
            activeOpacity={0.8}
            accessibilityLabel="Central de notificações e lembretes"
          >
            <Ionicons name="notifications" size={27} color={colors.white} />
            {pendingRemindersCount > 0 ? (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>{pendingRemindersCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Saudação ao profissional */}
        <View style={styles.greetingCard}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={24} color={colors.white} />
          </View>
          <View style={styles.greetingInfo}>
            <Text style={styles.greetingTitle}>
              Olá, {db.profile.professionalTitle}
            </Text>
            <Text style={styles.greetingUnit}>{db.profile.unitName}</Text>
          </View>
          <View style={styles.unitTag}>
            <Text style={styles.unitTagNumber}>{totalPatientsCount}</Text>
            <Text style={styles.unitTagLabel}>pacientes</Text>
          </View>
        </View>

        {/* Faixa rápida de resumo operacional do dia */}
        <View style={styles.summaryStrip}>
          <TouchableOpacity
            style={styles.summaryPill}
            onPress={() => navigation.navigate('Demands')}
            activeOpacity={0.8}
          >
            <View style={[styles.dot, { backgroundColor: colors.urgentBg }]} />
            <Text style={styles.summaryPillText}>
              <Text style={styles.summaryBold}>{receivedDemandsCount}</Text> demandas
              pendentes
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.summaryPill}
            onPress={() => navigation.navigate('AgendaTab')}
            activeOpacity={0.8}
          >
            <View style={[styles.dot, { backgroundColor: colors.royalBright }]} />
            <Text style={styles.summaryPillText}>
              <Text style={styles.summaryBold}>{todayAppointmentsCount}</Text> na agenda
              hoje
            </Text>
          </TouchableOpacity>
        </View>

        {/* Grade 2x3 de acesso rápido (exata do mockup) */}
        <View style={styles.grid}>
          {tiles.map((tile) => (
            <TouchableOpacity
              key={tile.key}
              style={styles.tile}
              onPress={tile.onPress}
              activeOpacity={0.82}
            >
              {tile.badgeCount && tile.badgeCount > 0 ? (
                <View style={styles.tileBadge}>
                  <Text style={styles.tileBadgeText}>{tile.badgeCount}</Text>
                </View>
              ) : null}

              <View style={[styles.tileIconWrap, { backgroundColor: tile.iconBg }]}>
                <MaterialCommunityIcons
                  name={tile.icon}
                  size={34}
                  color={tile.iconColor}
                />
              </View>

              <Text style={styles.tileTitle}>{tile.title}</Text>
              <Text style={styles.tileSubtitle} numberOfLines={1}>
                {tile.subtitle}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Destaque do próximo compromisso / aviso prioritário */}
        {db.reminders.some((r) => r.status === 'pendente' && r.priority === 'urgente') ? (
          <TouchableOpacity
            style={styles.urgentBanner}
            onPress={() => navigation.navigate('Reminders')}
            activeOpacity={0.85}
          >
            <View style={styles.urgentIconWrap}>
              <Ionicons name="alert-circle" size={22} color={colors.urgentBg} />
            </View>
            <View style={styles.urgentBannerText}>
              <Text style={styles.urgentBannerTitle}>Lembrete urgente ativo</Text>
              <Text style={styles.urgentBannerDesc} numberOfLines={1}>
                {
                  db.reminders.find(
                    (r) => r.status === 'pendente' && r.priority === 'urgente'
                  )?.title
                }{' '}
                •{' '}
                {
                  db.reminders.find(
                    (r) => r.status === 'pendente' && r.priority === 'urgente'
                  )?.patientLabel
                }
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.urgentBg} />
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  hero: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandTextBox: {
    justifyContent: 'center',
  },
  brandTitle: {
    color: colors.white,
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  brandSubtitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
    letterSpacing: 1,
  },
  bellButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.urgentBg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    borderWidth: 2,
    borderColor: colors.navy,
  },
  bellBadgeText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '800',
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: 28,
  },
  greetingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.royalBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greetingInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  greetingTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  greetingUnit: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  unitTag: {
    backgroundColor: colors.skySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  unitTagNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.navy,
  },
  unitTagLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.royal,
  },
  summaryStrip: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  summaryPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 7,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  summaryPillText: {
    fontSize: 12,
    color: colors.textSecondary,
    flexShrink: 1,
  },
  summaryBold: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  tile: {
    width: '48%',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  tileBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.urgentBg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  tileBadgeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800',
  },
  tileIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  tileTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  tileSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 3,
    textAlign: 'center',
  },
  urgentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.urgentSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.lg,
    borderWidth: 1,
    borderColor: '#FFCDD2',
    gap: 10,
  },
  urgentIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  urgentBannerText: {
    flex: 1,
  },
  urgentBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#B71C1C',
  },
  urgentBannerDesc: {
    fontSize: 12,
    color: '#7F1D1D',
    marginTop: 2,
  },
});
