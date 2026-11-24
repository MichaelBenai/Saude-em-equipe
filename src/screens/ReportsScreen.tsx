import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { AppHeader } from '../components/AppHeader';
import { useAppData } from '../context/AppDataContext';
import { HEALTH_GROUPS } from '../data/seedData';
import { colors, radius, shadow, spacing } from '../theme/theme';

export const ReportsScreen: React.FC = () => {
  const navigation = useNavigation();
  const {
    db,
    totalPatientsCount,
    getGroupCount,
    pendingRemindersCount,
    receivedDemandsCount,
  } = useAppData();

  const resolvedDemands = db.demands.filter((d) => d.status === 'resolvida').length;
  const totalDemands = db.demands.length || 1;
  const demandResolutionRate = Math.round((resolvedDemands / totalDemands) * 100);

  const completedReminders = db.reminders.filter(
    (r) => r.status === 'concluido'
  ).length;
  const totalReminders = db.reminders.length || 1;
  const reminderCompletionRate = Math.round(
    (completedReminders / totalReminders) * 100
  );

  const groupMetrics = HEALTH_GROUPS.map((group) => {
    const count = getGroupCount(group.id);
    const pct = Math.min(100, Math.round((count / Math.max(totalPatientsCount, 1)) * 100 * 2.2));
    return {
      ...group,
      count,
      barPct: Math.max(18, pct),
      accent: colors.groups[group.id].accent,
    };
  });

  const apsGoals = [
    {
      label: 'Pré-natal com 6+ consultas',
      value: 89,
      color: '#D81B60',
      target: 'Meta: 85%',
    },
    {
      label: 'Hipertensos com PA aferida no semestre',
      value: 78,
      color: '#E53935',
      target: 'Meta: 80%',
    },
    {
      label: 'Cobertura vacinal infantil (0–4 anos)',
      value: 94,
      color: '#1E88E5',
      target: 'Meta: 95%',
    },
    {
      label: 'Visitas domiciliares de acamados em dia',
      value: 92,
      color: '#2E7D32',
      target: 'Meta: 90%',
    },
  ];

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Relatórios e Indicadores"
        subtitle={`${db.profile.unitName} • Visão Gerencial`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Cards de KPIs principais */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Ionicons name="people" size={22} color={colors.royalBright} />
            <Text style={styles.kpiValue}>{totalPatientsCount}</Text>
            <Text style={styles.kpiLabel}>Pacientes ativos</Text>
          </View>

          <View style={styles.kpiCard}>
            <Ionicons name="chatbox-ellipses" size={22} color="#E91E63" />
            <Text style={styles.kpiValue}>{receivedDemandsCount}</Text>
            <Text style={styles.kpiLabel}>Demandas abertas</Text>
          </View>

          <View style={styles.kpiCard}>
            <Ionicons name="notifications" size={22} color="#F59E0B" />
            <Text style={styles.kpiValue}>{pendingRemindersCount}</Text>
            <Text style={styles.kpiLabel}>Lembretes ativos</Text>
          </View>

          <View style={styles.kpiCard}>
            <Ionicons name="checkmark-done" size={22} color={colors.successSolid} />
            <Text style={styles.kpiValue}>{reminderCompletionRate}%</Text>
            <Text style={styles.kpiLabel}>Lembretes concluídos</Text>
          </View>
        </View>

        {/* Indicadores de qualidade da Atenção Primária */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Indicadores da Atenção Primária</Text>
          <Text style={styles.sectionSub}>
            Acompanhamento mensal de continuidade do cuidado na UBS
          </Text>

          <View style={styles.barsList}>
            {apsGoals.map((goal) => (
              <View key={goal.label} style={styles.barItem}>
                <View style={styles.barHeader}>
                  <Text style={styles.barLabel}>{goal.label}</Text>
                  <Text style={styles.barPercent}>{goal.value}%</Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${goal.value}%`, backgroundColor: goal.color },
                    ]}
                  />
                </View>
                <Text style={styles.barTarget}>{goal.target}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Distribuição por grupos prioritários */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Distribuição por Grupos</Text>
          <Text style={styles.sectionSub}>
            Totais atualizados conforme cadastros da equipe
          </Text>

          <View style={styles.barsList}>
            {groupMetrics.map((g) => (
              <View key={g.id} style={styles.barItem}>
                <View style={styles.barHeader}>
                  <Text style={styles.barLabel}>{g.title}</Text>
                  <Text style={styles.barPercent}>{g.count}</Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${g.barPct}%`, backgroundColor: g.accent },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Fluxo ACS <-> Enfermagem */}
        <View style={styles.highlightCard}>
          <Ionicons name="pulse" size={26} color={colors.white} />
          <View style={styles.highlightBody}>
            <Text style={styles.highlightTitle}>
              Fluxo ACS ↔ Enfermagem ({demandResolutionRate}% resolvidas)
            </Text>
            <Text style={styles.highlightSub}>
              {resolvedDemands} de {db.demands.length} demandas já receberam
              conduta e encerramento pela enfermagem.
            </Text>
          </View>
        </View>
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
    paddingBottom: 32,
    gap: spacing.lg,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  kpiCard: {
    width: '48%',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  kpiValue: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 8,
  },
  kpiLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  sectionSub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
    marginBottom: spacing.md,
  },
  barsList: {
    gap: 14,
  },
  barItem: {
    gap: 5,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  barLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
    paddingRight: 8,
  },
  barPercent: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.navy,
  },
  barTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E9EFF7',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 5,
  },
  barTarget: {
    fontSize: 11,
    color: colors.textMuted,
  },
  highlightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.navy,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: 14,
  },
  highlightBody: {
    flex: 1,
  },
  highlightTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.white,
  },
  highlightSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.84)',
    marginTop: 4,
    lineHeight: 18,
  },
});
