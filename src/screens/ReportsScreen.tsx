import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { AppHeader } from '../components/AppHeader';
import { apiClient, ApiError } from '../services/apiClient';
import { colors, radius, shadow, spacing } from '../theme/theme';
import {
  ApiRelatorioResumo,
  CATEGORIA_LABELS,
  STATUS_LABELS,
} from '../types/api';

export const ReportsScreen: React.FC = () => {
  const [report, setReport] = useState<ApiRelatorioResumo | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getRelatorioResumo();
      setReport(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Erro ao carregar indicadores anonimizados.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadReport(false);
    }, [loadReport])
  );

  const totalPatients =
    report?.pacientes_por_equipe.reduce((s, e) => s + e.total_pacientes, 0) ?? 0;
  const totalDemands =
    report?.demandas_por_status.reduce((s, d) => s + d.total, 0) ?? 0;

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Relatórios Anonimizados"
        subtitle="Exclusivo Gestor • Zero dados nominais (LGPD)"
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadReport(true)}
            tintColor={colors.royalBright}
          />
        }
      >
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator
            size="large"
            color={colors.royalBright}
            style={{ marginTop: 32 }}
          />
        ) : report ? (
          <>
            <View style={styles.kpiRow}>
              <View style={styles.kpiCard}>
                <Ionicons name="people" size={22} color={colors.royalBright} />
                <Text style={styles.kpiNum}>{totalPatients}</Text>
                <Text style={styles.kpiLbl}>Pacientes (total)</Text>
              </View>
              <View style={styles.kpiCard}>
                <Ionicons name="layers" size={22} color="#2E7D32" />
                <Text style={styles.kpiNum}>{report.total_equipes_ativas}</Text>
                <Text style={styles.kpiLbl}>Equipes ativas</Text>
              </View>
              <View style={styles.kpiCard}>
                <Ionicons name="clipboard" size={22} color="#E91E63" />
                <Text style={styles.kpiNum}>{totalDemands}</Text>
                <Text style={styles.kpiLbl}>Demandas</Text>
              </View>
            </View>

            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Pacientes por Equipe</Text>
              {report.pacientes_por_equipe.map((item) => {
                const pct = Math.max(
                  15,
                  Math.round(
                    (item.total_pacientes / Math.max(totalPatients, 1)) * 100
                  )
                );
                return (
                  <View key={item.equipe} style={styles.barItem}>
                    <View style={styles.barHeader}>
                      <Text style={styles.barLabel}>{item.equipe}</Text>
                      <Text style={styles.barVal}>{item.total_pacientes}</Text>
                    </View>
                    <View style={styles.track}>
                      <View
                        style={[
                          styles.fill,
                          { width: `${pct}%`, backgroundColor: colors.royalBright },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>

            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Demandas por Situação</Text>
              {report.demandas_por_status.map((item) => {
                const pct = Math.max(
                  12,
                  Math.round((item.total / Math.max(totalDemands, 1)) * 100)
                );
                return (
                  <View key={item.status} style={styles.barItem}>
                    <View style={styles.barHeader}>
                      <Text style={styles.barLabel}>
                        {STATUS_LABELS[item.status]}
                      </Text>
                      <Text style={styles.barVal}>{item.total}</Text>
                    </View>
                    <View style={styles.track}>
                      <View
                        style={[
                          styles.fill,
                          { width: `${pct}%`, backgroundColor: '#2E7D32' },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>

            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Demandas por Categoria</Text>
              {report.demandas_por_categoria.map((item) => {
                const pct = Math.max(
                  12,
                  Math.round((item.total / Math.max(totalDemands, 1)) * 100)
                );
                return (
                  <View key={item.categoria} style={styles.barItem}>
                    <View style={styles.barHeader}>
                      <Text style={styles.barLabel}>
                        {CATEGORIA_LABELS[item.categoria]}
                      </Text>
                      <Text style={styles.barVal}>{item.total}</Text>
                    </View>
                    <View style={styles.track}>
                      <View
                        style={[
                          styles.fill,
                          { width: `${pct}%`, backgroundColor: '#D81B60' },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </>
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
  content: {
    padding: spacing.lg,
    paddingBottom: 32,
    gap: spacing.md,
  },
  errorBox: {
    backgroundColor: colors.urgentSoft,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B71C1C',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  kpiNum: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.navy,
    marginTop: 6,
  },
  kpiLbl: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  sectionCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
    ...shadow.card,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  barItem: {
    gap: 5,
  },
  barHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  barLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  barVal: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.navy,
  },
  track: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E9EFF7',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 5,
  },
});
