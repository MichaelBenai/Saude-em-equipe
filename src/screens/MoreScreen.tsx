import React, { useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader } from '../components/AppHeader';
import { BrandLogo } from '../components/BrandLogo';
import { useAppData } from '../context/AppDataContext';
import { PLATFORM_BENEFITS } from '../data/seedData';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors, radius, shadow, spacing } from '../theme/theme';

type MoreNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'MaisTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const MoreScreen: React.FC = () => {
  const navigation = useNavigation<MoreNavProp>();
  const { db, pendingRemindersCount, receivedDemandsCount, resetDemoData } =
    useAppData();
  const [resetFeedback, setResetFeedback] = useState(false);

  const handleReset = () => {
    const executeReset = async () => {
      await resetDemoData();
      setResetFeedback(true);
      setTimeout(() => setResetFeedback(false), 3000);
    };

    if (Platform.OS === 'web') {
      void executeReset();
      return;
    }

    Alert.alert(
      'Restaurar dados de demonstração',
      'Deseja voltar todos os lembretes, demandas e pacientes para o estado inicial da apresentação?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Restaurar',
          style: 'destructive',
          onPress: () => {
            void executeReset();
          },
        },
      ]
    );
  };

  const shortcuts = [
    {
      title: 'Demandas do ACS',
      subtitle: `${receivedDemandsCount} recebidas aguardando retorno`,
      icon: 'chatbubbles-outline' as const,
      color: '#E91E63',
      onPress: () => navigation.navigate('Demands'),
    },
    {
      title: 'Lembretes e Avisos',
      subtitle: `${pendingRemindersCount} atividades pendentes`,
      icon: 'notifications-outline' as const,
      color: '#F59E0B',
      onPress: () => navigation.navigate('Reminders'),
    },
    {
      title: 'Relatórios e Indicadores',
      subtitle: 'Painel gerencial da Atenção Primária',
      icon: 'bar-chart-outline' as const,
      color: '#2E7D32',
      onPress: () => navigation.navigate('Reports'),
    },
    {
      title: 'Equipe e Comunicação',
      subtitle: `${db.teamMembers.length} profissionais cadastrados`,
      icon: 'people-outline' as const,
      color: '#1976D2',
      onPress: () => navigation.navigate('Team'),
    },
  ];

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Mais"
        subtitle={db.profile.unitName}
        onBack={() => navigation.navigate('InicioTab')}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Perfil da unidade */}
        <View style={styles.profileCard}>
          <BrandLogo size={50} variant="onLight" />
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{db.profile.professionalName}</Text>
            <Text style={styles.profileUnit}>
              {db.profile.unitName} • {db.profile.municipality}
            </Text>
          </View>
        </View>

        {/* Atalhos */}
        <View style={styles.menuCard}>
          {shortcuts.map((item, idx) => (
            <TouchableOpacity
              key={item.title}
              style={[
                styles.menuRow,
                idx < shortcuts.length - 1 && styles.menuRowBorder,
              ]}
              onPress={item.onPress}
              activeOpacity={0.78}
            >
              <View
                style={[styles.menuIconWrap, { backgroundColor: colors.skySoft }]}
              >
                <Ionicons name={item.icon} size={20} color={item.color} />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <Text style={styles.menuSub}>{item.subtitle}</Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          ))}
        </View>

        {/* Diferenciais institucionais (rodapé do mockup) */}
        <View style={styles.aboutCard}>
          <Text style={styles.aboutTitle}>Saúde em Equipe — Diferenciais</Text>
          <View style={styles.benefitsList}>
            {PLATFORM_BENEFITS.map((benefit) => (
              <View key={benefit} style={styles.benefitRow}>
                <Ionicons
                  name="checkmark-circle"
                  size={18}
                  color={colors.royalBright}
                />
                <Text style={styles.benefitText}>{benefit}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Ação útil para apresentações */}
        <TouchableOpacity
          style={styles.resetButton}
          onPress={handleReset}
          activeOpacity={0.8}
        >
          <Ionicons name="refresh" size={18} color={colors.royal} />
          <Text style={styles.resetButtonText}>
            Restaurar dados de demonstração
          </Text>
        </TouchableOpacity>

        {resetFeedback ? (
          <Text style={styles.resetFeedback}>
            Dados de demonstração restaurados com sucesso!
          </Text>
        ) : null}

        <Text style={styles.versionText}>
          Saúde em Equipe v1.0.0 • Dados fictícios para demonstração APS/UBS
        </Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 36,
    gap: spacing.md,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
    ...shadow.card,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  profileUnit: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 3,
  },
  menuCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow.card,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md + 2,
    gap: 12,
  },
  menuRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextWrap: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  menuSub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  aboutCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  aboutTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.navy,
    marginBottom: spacing.md,
  },
  benefitsList: {
    gap: 10,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  benefitText: {
    flex: 1,
    fontSize: 13,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: radius.md,
    backgroundColor: colors.skySoft,
    borderWidth: 1,
    borderColor: '#BBDEFB',
  },
  resetButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.navy,
  },
  resetFeedback: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    color: colors.successSolid,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
  },
});
