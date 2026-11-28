import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { AppHeader } from '../components/AppHeader';
import { PriorityBadge } from '../components/PriorityBadge';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { useAuth } from '../context/AuthContext';
import { apiClient, ApiError } from '../services/apiClient';
import { colors, radius, shadow, spacing } from '../theme/theme';
import {
  ApiDemanda,
  ApiPaciente,
  CATEGORIA_LABELS,
  CategoriaDemanda,
  PRIORIDADE_LABELS,
  PrioridadeDemanda,
  StatusDemanda,
} from '../types/api';

const CATEGORIAS_LIST = Object.keys(CATEGORIA_LABELS) as CategoriaDemanda[];
const PRIORIDADES_LIST: PrioridadeDemanda[] = [
  'Urgente',
  'Atencao',
  'Programado',
  'Rotina',
];

function mapPriorityToBadge(
  p: PrioridadeDemanda
): 'urgente' | 'atencao' | 'programado' | 'rotina' {
  if (p === 'Urgente') return 'urgente';
  if (p === 'Atencao') return 'atencao';
  if (p === 'Programado') return 'programado';
  return 'rotina';
}

export const DemandsScreen: React.FC = () => {
  const { user } = useAuth();
  const canCreateOrConclude =
    user?.cargo === 'Medico' || user?.cargo === 'Enfermeiro';

  const [tab, setTab] = useState<'Recebida' | 'Em_Andamento' | 'Resolvida'>(
    'Recebida'
  );
  const [filterOpen, setFilterOpen] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<
    PrioridadeDemanda | 'Todas'
  >('Todas');
  const [categoryFilter, setCategoryFilter] = useState<
    CategoriaDemanda | 'Todas'
  >('Todas');

  const [demands, setDemands] = useState<ApiDemanda[]>([]);
  const [patients, setPatients] = useState<ApiPaciente[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal detalhes / atualizar status
  const [selected, setSelected] = useState<ApiDemanda | null>(null);
  const [obsDraft, setObsDraft] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal criar demanda (Médico / Enfermeiro)
  const [createVisible, setCreateVisible] = useState(false);
  const [newPatientId, setNewPatientId] = useState('');
  const [newCategoria, setNewCategoria] =
    useState<CategoriaDemanda>('Puerperio');
  const [newPrioridade, setNewPrioridade] =
    useState<PrioridadeDemanda>('Atencao');
  const [newDataPrevista, setNewDataPrevista] = useState('');
  const [newObs, setNewObs] = useState('');

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [demRes, pacRes] = await Promise.all([
        apiClient.listDemandas(),
        apiClient.listPacientes(),
      ]);
      setDemands(demRes.demandas);
      setPatients(pacRes.pacientes);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Erro ao carregar demandas da equipe.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadData(false);
    }, [loadData])
  );

  const recebidasCount = useMemo(
    () => demands.filter((d) => d.status === 'Recebida').length,
    [demands]
  );

  const filtered = useMemo(() => {
    return demands.filter((d) => {
      if (d.status !== tab) return false;
      if (priorityFilter !== 'Todas' && d.prioridade !== priorityFilter) {
        return false;
      }
      if (categoryFilter !== 'Todas' && d.categoria !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [demands, tab, priorityFilter, categoryFilter]);

  const handleUpdateStatus = async (nextStatus: StatusDemanda) => {
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      await apiClient.updateDemandaStatus(selected.id, {
        status: nextStatus,
        obs_operacional: obsDraft.trim() || null,
      });
      setSelected(null);
      if (nextStatus !== 'Cancelada') setTab(nextStatus);
      await loadData(false);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível atualizar a demanda.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCreateDemand = async () => {
    if (!newPatientId) return;
    setSaving(true);
    setError(null);
    try {
      await apiClient.createDemanda({
        paciente_id: newPatientId,
        categoria: newCategoria,
        prioridade: newPrioridade,
        data_prevista: newDataPrevista.trim() || null,
        obs_operacional: newObs.trim() || null,
      });
      setNewPatientId('');
      setNewDataPrevista('');
      setNewObs('');
      setCreateVisible(false);
      setTab('Recebida');
      await loadData(false);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Erro ao criar demanda na API.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Painel de Demandas"
        subtitle="Isolado à sua equipe • Lista fechada LGPD"
        rightIcon="filter"
        onRightPress={() => setFilterOpen((prev) => !prev)}
      />

      <SegmentedTabs
        selected={tab}
        onSelect={setTab}
        options={[
          {
            key: 'Recebida',
            label: 'Recebidas',
            badgeCount: recebidasCount,
            highlightRedBadge: true,
          },
          { key: 'Em_Andamento', label: 'Em andamento' },
          { key: 'Resolvida', label: 'Resolvidas' },
        ]}
      />

      {filterOpen ? (
        <View style={styles.filtersBox}>
          <Text style={styles.filterTitle}>Filtrar por prioridade</Text>
          <View style={styles.chipsRow}>
            {(['Todas', ...PRIORIDADES_LIST] as const).map((p) => {
              const active = priorityFilter === p;
              return (
                <TouchableOpacity
                  key={p}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setPriorityFilter(p)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {p === 'Todas' ? 'Todas' : PRIORIDADE_LABELS[p]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.filterTitle}>Filtrar por categoria</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.chipsRow}>
              {(['Todas', ...CATEGORIAS_LIST] as const).map((c) => {
                const active = categoryFilter === c;
                return (
                  <TouchableOpacity
                    key={c}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setCategoryFilter(c)}
                  >
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {c === 'Todas' ? 'Todas' : CATEGORIA_LABELS[c]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </View>
      ) : null}

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadData(true)}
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
        ) : filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons
              name="chatbubbles-outline"
              size={46}
              color={colors.borderStrong}
            />
            <Text style={styles.emptyTitle}>Nenhuma demanda encontrada</Text>
            <Text style={styles.emptySub}>
              Ajuste os filtros ou aguarde novas demandas da sua equipe.
            </Text>
          </View>
        ) : (
          filtered.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.card}
              onPress={() => {
                setSelected(item);
                setObsDraft(item.obs_operacional ?? '');
              }}
              activeOpacity={0.82}
            >
              <View style={styles.iconCircle}>
                <MaterialCommunityIcons
                  name="clipboard-pulse-outline"
                  size={24}
                  color={colors.royal}
                />
              </View>

              <View style={styles.cardBody}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {CATEGORIA_LABELS[item.categoria]}
                  </Text>
                  <PriorityBadge variant={mapPriorityToBadge(item.prioridade)} />
                </View>

                <Text style={styles.patientLine}>
                  {item.paciente_nome} • {item.microarea}
                </Text>

                {item.obs_operacional ? (
                  <Text style={styles.obsText} numberOfLines={2}>
                    {item.obs_operacional}
                  </Text>
                ) : null}

                <Text style={styles.dateLine}>
                  Previsão:{' '}
                  {item.data_prevista
                    ? item.data_prevista.slice(0, 10)
                    : 'Sem data definida'}
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={20}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {canCreateOrConclude ? (
        <View style={styles.footerBar}>
          <TouchableOpacity
            style={styles.ctaBtn}
            onPress={() => {
              if (patients.length > 0 && !newPatientId) {
                setNewPatientId(patients[0].id);
              }
              setCreateVisible(true);
            }}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={22} color={colors.white} />
            <Text style={styles.ctaText}>Nova demanda da equipe</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Modal de atualização de status / obs logística */}
      <Modal
        visible={selected !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            {selected ? (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Atualizar Demanda</Text>
                  <TouchableOpacity onPress={() => setSelected(null)}>
                    <Ionicons
                      name="close"
                      size={24}
                      color={colors.textSecondary}
                    />
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  <View style={styles.detailBox}>
                    <Text style={styles.detailCat}>
                      {CATEGORIA_LABELS[selected.categoria]}
                    </Text>
                    <Text style={styles.detailPatient}>
                      {selected.paciente_nome} • {selected.microarea}
                    </Text>
                  </View>

                  <View style={styles.labelRow}>
                    <Text style={styles.fieldLabel}>
                      Observação operacional (somente logística)
                    </Text>
                    <Text style={styles.charCounter}>{obsDraft.length}/200</Text>
                  </View>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={obsDraft}
                    onChangeText={(txt) => setObsDraft(txt.slice(0, 200))}
                    maxLength={200}
                    multiline
                    placeholder="Ex.: Portão azul nos fundos; familiar presente pela manhã. NÃO informe dados clínicos."
                    placeholderTextColor={colors.textMuted}
                  />

                  <Text style={styles.fieldLabel}>Ações permitidas ao seu cargo</Text>
                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      style={[styles.statusBtn, styles.btnProgress]}
                      onPress={() => void handleUpdateStatus('Em_Andamento')}
                      disabled={saving}
                    >
                      <Text style={styles.btnProgressText}>Em andamento</Text>
                    </TouchableOpacity>

                    {canCreateOrConclude ? (
                      <TouchableOpacity
                        style={[styles.statusBtn, styles.btnDone]}
                        onPress={() => void handleUpdateStatus('Resolvida')}
                        disabled={saving}
                      >
                        <Text style={styles.btnDoneText}>Concluir demanda</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>

                  {!canCreateOrConclude ? (
                    <Text style={styles.rbacHint}>
                      RBAC: Técnico/ACS podem atualizar andamento e observação
                      logística. A conclusão final é exclusiva de Médico ou
                      Enfermeiro.
                    </Text>
                  ) : null}
                </ScrollView>
              </>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Modal + Nova demanda (Médico / Enfermeiro) */}
      <Modal
        visible={createVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCreateVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nova Demanda (Lista Fechada)</Text>
              <TouchableOpacity onPress={() => setCreateVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Paciente da sua equipe *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: 6 }}
              >
                <View style={styles.chipsRow}>
                  {patients.map((p) => {
                    const active = newPatientId === p.id;
                    return (
                      <TouchableOpacity
                        key={p.id}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setNewPatientId(p.id)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                        >
                          {p.nome}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              <Text style={styles.fieldLabel}>Categoria (lista fechada LGPD) *</Text>
              <View style={styles.chipsRow}>
                {CATEGORIAS_LIST.map((cat) => {
                  const active = newCategoria === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setNewCategoria(cat)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {CATEGORIA_LABELS[cat]}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Prioridade</Text>
              <View style={styles.chipsRow}>
                {PRIORIDADES_LIST.map((p) => {
                  const active = newPrioridade === p;
                  return (
                    <TouchableOpacity
                      key={p}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setNewPrioridade(p)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {PRIORIDADE_LABELS[p]}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Data prevista (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.input}
                value={newDataPrevista}
                onChangeText={setNewDataPrevista}
                placeholder="Ex.: 2026-12-01"
                placeholderTextColor={colors.textMuted}
              />

              <View style={styles.labelRow}>
                <Text style={styles.fieldLabel}>
                  Observação logística (sem dados clínicos)
                </Text>
                <Text style={styles.charCounter}>{newObs.length}/200</Text>
              </View>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={newObs}
                onChangeText={(txt) => setNewObs(txt.slice(0, 200))}
                maxLength={200}
                multiline
                placeholder="Ex.: Visitar após 14h, confirmar cuidador."
                placeholderTextColor={colors.textMuted}
              />

              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  (!newPatientId || saving) && styles.submitDisabled,
                ]}
                onPress={() => void handleCreateDemand()}
                disabled={!newPatientId || saving}
              >
                <Text style={styles.submitText}>
                  {saving ? 'Salvando...' : 'Criar demanda'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  filtersBox: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
  filterTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  chipActive: {
    backgroundColor: colors.royalBright,
    borderColor: colors.royalBright,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.white,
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
  listContent: {
    padding: spacing.lg,
    paddingBottom: 96,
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
    marginTop: 4,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
    ...shadow.card,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.skySoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  cardBody: {
    flex: 1,
    gap: 3,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  patientLine: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.royal,
  },
  obsText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginTop: 2,
  },
  dateLine: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 3,
  },
  footerBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.lg,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  ctaBtn: {
    backgroundColor: colors.royalBright,
    borderRadius: radius.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    ...shadow.floating,
  },
  ctaText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 25, 50, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.xl,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  detailBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  detailCat: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  detailPatient: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.royal,
    marginTop: 4,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginTop: 12,
    marginBottom: 6,
  },
  charCounter: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.royal,
  },
  input: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
  },
  textArea: {
    minHeight: 78,
    textAlignVertical: 'top',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 6,
  },
  statusBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  btnProgress: {
    backgroundColor: colors.attentionSoft,
    borderWidth: 1,
    borderColor: colors.attentionBg,
  },
  btnProgressText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.attentionText,
  },
  btnDone: {
    backgroundColor: colors.successSolid,
  },
  btnDoneText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
  },
  rbacHint: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 12,
    lineHeight: 17,
  },
  submitBtn: {
    backgroundColor: colors.royalBright,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  submitDisabled: {
    opacity: 0.45,
  },
  submitText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
});
