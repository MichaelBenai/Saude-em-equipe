import React, { useCallback, useMemo, useState } from 'react';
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
import { PriorityBadge } from '../components/PriorityBadge';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { apiClient, ApiError } from '../services/apiClient';
import { colors, radius, shadow, spacing } from '../theme/theme';
import {
  ApiDemanda,
  CATEGORIA_LABELS,
  PrioridadeDemanda,
  STATUS_LABELS,
} from '../types/api';

type AgendaBucket = 'hoje' | 'proximos' | 'sem_data';

function mapPriority(p: PrioridadeDemanda) {
  if (p === 'Urgente') return 'urgente' as const;
  if (p === 'Atencao') return 'atencao' as const;
  if (p === 'Programado') return 'programado' as const;
  return 'rotina' as const;
}

export const AgendaScreen: React.FC = () => {
  const [bucket, setBucket] = useState<AgendaBucket>('hoje');
  const [demands, setDemands] = useState<ApiDemanda[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAgenda = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await apiClient.listDemandas();
      setDemands(res.demandas.filter((d) => d.status !== 'Cancelada'));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Erro ao carregar agenda.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadAgenda(false);
    }, [loadAgenda])
  );

  const todayStr = new Date().toISOString().slice(0, 10);

  const grouped = useMemo(() => {
    return demands
      .filter((d) => {
        const dt = d.data_prevista ? d.data_prevista.slice(0, 10) : null;
        if (bucket === 'sem_data') return dt === null;
        if (!dt) return false;
        if (bucket === 'hoje') return dt <= todayStr;
        return dt > todayStr;
      })
      .sort((a, b) => (a.data_prevista ?? '').localeCompare(b.data_prevista ?? ''));
  }, [demands, bucket, todayStr]);

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Agenda da Equipe"
        subtitle="Demandas organizadas por data prevista"
      />

      <SegmentedTabs
        selected={bucket}
        onSelect={setBucket}
        options={[
          { key: 'hoje', label: 'Hoje / Atraso' },
          { key: 'proximos', label: 'Próximos dias' },
          { key: 'sem_data', label: 'Sem data' },
        ]}
      />

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadAgenda(true)}
            tintColor={colors.royalBright}
          />
        }
      >
        {loading ? (
          <ActivityIndicator
            size="large"
            color={colors.royalBright}
            style={{ marginTop: 32 }}
          />
        ) : grouped.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons
              name="calendar-outline"
              size={46}
              color={colors.borderStrong}
            />
            <Text style={styles.emptyTitle}>Agenda livre neste período</Text>
            <Text style={styles.emptySub}>
              As visitas e demandas com data prevista da sua equipe aparecem
              automaticamente aqui.
            </Text>
          </View>
        ) : (
          grouped.map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={styles.dateBox}>
                <Ionicons name="calendar" size={18} color={colors.royal} />
                <Text style={styles.dateText}>
                  {item.data_prevista ? item.data_prevista.slice(5, 10) : '--'}
                </Text>
              </View>

              <View style={{ flex: 1, gap: 3 }}>
                <View style={styles.cardTop}>
                  <Text style={styles.title} numberOfLines={1}>
                    {CATEGORIA_LABELS[item.categoria]}
                  </Text>
                  <PriorityBadge variant={mapPriority(item.prioridade)} />
                </View>

                <Text style={styles.patient}>
                  {item.paciente_nome} • {item.microarea}
                </Text>

                <Text style={styles.statusText}>
                  Situação: {STATUS_LABELS[item.status]}
                </Text>

                {item.obs_operacional ? (
                  <Text style={styles.obs} numberOfLines={2}>
                    {item.obs_operacional}
                  </Text>
                ) : null}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  errorBox: {
    backgroundColor: colors.urgentSoft,
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B71C1C',
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 32,
    gap: spacing.md,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 44,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 10,
  },
  emptySub: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 6,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
    ...shadow.card,
  },
  dateBox: {
    width: 58,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: colors.skySoft,
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.navy,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  patient: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.royal,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  obs: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
});
