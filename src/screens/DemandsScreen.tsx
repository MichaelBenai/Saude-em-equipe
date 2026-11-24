import React, { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { AppHeader } from '../components/AppHeader';
import { PriorityBadge } from '../components/PriorityBadge';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { useAppData } from '../context/AppDataContext';
import { colors, radius, shadow, spacing } from '../theme/theme';
import { AcsDemand, DemandCategory, DemandStatus } from '../types/models';

const DEMAND_CAT_META: Record<
  DemandCategory,
  {
    label: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    bg: string;
    color: string;
  }
> = {
  puerpera: {
    label: 'Gestante/Puérpera',
    icon: 'human-pregnant',
    bg: '#FCE4EC',
    color: '#D81B60',
  },
  hipertenso: {
    label: 'Crônico/HAS',
    icon: 'heart-pulse',
    bg: '#FFEBEE',
    color: '#E53935',
  },
  vacinacao: {
    label: 'Vacinação',
    icon: 'needle',
    bg: '#E3F2FD',
    color: '#1E88E5',
  },
  visita: {
    label: 'Visita/Curativo',
    icon: 'home-heart',
    bg: '#E8F5E9',
    color: '#2E7D32',
  },
  outros: {
    label: 'Outra demanda',
    icon: 'clipboard-text',
    bg: '#EDE7F6',
    color: '#674AB8',
  },
};

export const DemandsScreen: React.FC = () => {
  const navigation = useNavigation();
  const { db, receivedDemandsCount, addDemand, updateDemandStatus } = useAppData();

  const [tab, setTab] = useState<DemandStatus>('recebida');
  const [selectedDemand, setSelectedDemand] = useState<AcsDemand | null>(null);
  const [feedbackDraft, setFeedbackDraft] = useState('');

  // Modal + Nova demanda (ACS)
  const [createVisible, setCreateVisible] = useState(false);
  const [category, setCategory] = useState<DemandCategory>('puerpera');
  const [patientName, setPatientName] = useState('');
  const [microarea, setMicroarea] = useState('Microárea 02');
  const [acsName, setAcsName] = useState('Carla');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'urgente' | 'atencao' | 'rotina'>(
    'atencao'
  );

  const demandsInTab = useMemo(
    () => db.demands.filter((d) => d.status === tab),
    [db.demands, tab]
  );

  const openDetailModal = (demand: AcsDemand) => {
    setSelectedDemand(demand);
    setFeedbackDraft(demand.nurseFeedback ?? '');
  };

  const handleStatusUpdate = (nextStatus: DemandStatus) => {
    if (!selectedDemand) return;
    updateDemandStatus(selectedDemand.id, nextStatus, feedbackDraft.trim());
    setSelectedDemand(null);
    setTab(nextStatus);
  };

  const handleCreateDemand = () => {
    if (!patientName.trim() || !description.trim()) return;
    const prefixMap: Record<DemandCategory, string> = {
      puerpera: 'Gestante/Puérpera',
      hipertenso: 'Crônico',
      vacinacao: 'Vacinação',
      visita: 'Visita',
      outros: 'Demanda',
    };
    addDemand({
      category,
      title: `${prefixMap[category]} – ${patientName.trim()}`,
      patientName: patientName.trim(),
      microarea: microarea.trim() || 'Microárea 01',
      acsName: acsName.trim() || 'ACS',
      description: description.trim(),
      priority,
    });
    setPatientName('');
    setDescription('');
    setPriority('atencao');
    setTab('recebida');
    setCreateVisible(false);
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Demandas do ACS"
        subtitle="Comunicação e retorno com a Enfermagem"
        onBack={() => navigation.goBack()}
      />

      <SegmentedTabs
        selected={tab}
        onSelect={setTab}
        options={[
          {
            key: 'recebida',
            label: 'Recebidas',
            badgeCount: receivedDemandsCount,
            highlightRedBadge: true,
          },
          { key: 'em_andamento', label: 'Em andamento' },
          { key: 'resolvida', label: 'Resolvidas' },
        ]}
      />

      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {demandsInTab.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons
              name="chatbubbles-outline"
              size={48}
              color={colors.borderStrong}
            />
            <Text style={styles.emptyTitle}>Sem demandas nesta etapa</Text>
            <Text style={styles.emptySub}>
              As demandas registradas pelos ACS aparecem aqui para triagem e
              retorno da enfermagem.
            </Text>
          </View>
        ) : (
          demandsInTab.map((demand) => {
            const cat = DEMAND_CAT_META[demand.category];
            return (
              <TouchableOpacity
                key={demand.id}
                style={styles.card}
                onPress={() => openDetailModal(demand)}
                activeOpacity={0.82}
              >
                <View style={[styles.catIconWrap, { backgroundColor: cat.bg }]}>
                  <MaterialCommunityIcons
                    name={cat.icon}
                    size={26}
                    color={cat.color}
                  />
                </View>

                <View style={styles.cardBody}>
                  <View style={styles.cardTopRow}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {demand.title}
                    </Text>
                    <PriorityBadge variant={demand.priority} />
                  </View>

                  <Text style={styles.acsMeta}>
                    {demand.microarea} • ACS: {demand.acsName}
                  </Text>

                  <Text style={styles.description} numberOfLines={2}>
                    {demand.description}
                  </Text>

                  {demand.nurseFeedback ? (
                    <View style={styles.feedbackPreview}>
                      <Ionicons
                        name="return-down-forward"
                        size={14}
                        color={colors.royal}
                      />
                      <Text style={styles.feedbackPreviewText} numberOfLines={1}>
                        Retorno: {demand.nurseFeedback}
                      </Text>
                    </View>
                  ) : null}

                  <Text style={styles.timestamp}>{demand.createdLabel}</Text>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Botão azul inferior: + Nova demanda (ACS) */}
      <View style={styles.footerBar}>
        <TouchableOpacity
          style={styles.primaryCta}
          onPress={() => setCreateVisible(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={22} color={colors.white} />
          <Text style={styles.primaryCtaText}>Nova demanda (ACS)</Text>
        </TouchableOpacity>
      </View>

      {/* Modal de Retorno da Enfermagem e alteração de situação */}
      <Modal
        visible={selectedDemand !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedDemand(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            {selectedDemand ? (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Retorno da Enfermagem</Text>
                  <TouchableOpacity onPress={() => setSelectedDemand(null)}>
                    <Ionicons
                      name="close"
                      size={24}
                      color={colors.textSecondary}
                    />
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  <View style={styles.detailSummary}>
                    <View style={styles.detailTop}>
                      <Text style={styles.detailName}>
                        {selectedDemand.title}
                      </Text>
                      <PriorityBadge variant={selectedDemand.priority} />
                    </View>
                    <Text style={styles.detailArea}>
                      {selectedDemand.microarea} • ACS: {selectedDemand.acsName} •{' '}
                      {selectedDemand.createdLabel}
                    </Text>
                    <Text style={styles.detailDesc}>
                      {selectedDemand.description}
                    </Text>
                  </View>

                  <Text style={styles.fieldLabel}>
                    Conduta / retorno para o ACS
                  </Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={feedbackDraft}
                    onChangeText={setFeedbackDraft}
                    placeholder="Ex.: Consulta encaixada para hoje às 14h. Orientar paciente a trazer caderneta."
                    placeholderTextColor={colors.textMuted}
                    multiline
                  />

                  <Text style={styles.fieldLabel}>Atualizar situação</Text>
                  <View style={styles.statusActions}>
                    <TouchableOpacity
                      style={[styles.statusBtn, styles.statusBtnProgress]}
                      onPress={() => handleStatusUpdate('em_andamento')}
                    >
                      <Ionicons
                        name="sync-outline"
                        size={18}
                        color={colors.attentionText}
                      />
                      <Text style={styles.statusBtnProgressText}>
                        Em andamento
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.statusBtn, styles.statusBtnResolved]}
                      onPress={() => handleStatusUpdate('resolvida')}
                    >
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={18}
                        color={colors.white}
                      />
                      <Text style={styles.statusBtnResolvedText}>
                        Marcar resolvida
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {selectedDemand.status !== 'recebida' ? (
                    <TouchableOpacity
                      style={styles.reopenLink}
                      onPress={() => handleStatusUpdate('recebida')}
                    >
                      <Text style={styles.reopenLinkText}>
                        Voltar para Recebidas
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </ScrollView>
              </>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Modal + Nova demanda (ACS) */}
      <Modal
        visible={createVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCreateVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nova Demanda (ACS)</Text>
              <TouchableOpacity onPress={() => setCreateVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Categoria</Text>
              <View style={styles.chipsWrap}>
                {(Object.keys(DEMAND_CAT_META) as DemandCategory[]).map(
                  (catKey) => {
                    const active = category === catKey;
                    return (
                      <TouchableOpacity
                        key={catKey}
                        style={[styles.chip, active && styles.chipSelected]}
                        onPress={() => setCategory(catKey)}
                      >
                        <Text
                          style={[
                            styles.chipLabel,
                            active && styles.chipLabelSelected,
                          ]}
                        >
                          {DEMAND_CAT_META[catKey].label}
                        </Text>
                      </TouchableOpacity>
                    );
                  }
                )}
              </View>

              <Text style={styles.fieldLabel}>Nome do paciente *</Text>
              <TextInput
                style={styles.input}
                value={patientName}
                onChangeText={setPatientName}
                placeholder="Ex.: Maria Lúcia"
                placeholderTextColor={colors.textMuted}
              />

              <View style={styles.rowInputs}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Microárea</Text>
                  <TextInput
                    style={styles.input}
                    value={microarea}
                    onChangeText={setMicroarea}
                    placeholder="Microárea 02"
                    placeholderTextColor={colors.textMuted}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>ACS responsável</Text>
                  <TextInput
                    style={styles.input}
                    value={acsName}
                    onChangeText={setAcsName}
                    placeholder="Carla"
                    placeholderTextColor={colors.textMuted}
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>Prioridade</Text>
              <View style={styles.chipsWrap}>
                {(
                  [
                    { key: 'urgente', label: 'Urgente' },
                    { key: 'atencao', label: 'Atenção' },
                    { key: 'rotina', label: 'Rotina' },
                  ] as const
                ).map((p) => {
                  const active = priority === p.key;
                  return (
                    <TouchableOpacity
                      key={p.key}
                      style={[styles.chip, active && styles.chipSelected]}
                      onPress={() => setPriority(p.key)}
                    >
                      <Text
                        style={[
                          styles.chipLabel,
                          active && styles.chipLabelSelected,
                        ]}
                      >
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Descrição da demanda *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={description}
                onChangeText={setDescription}
                placeholder="Descreva a necessidade identificada na visita domiciliar..."
                placeholderTextColor={colors.textMuted}
                multiline
              />

              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  (!patientName.trim() || !description.trim()) &&
                    styles.submitBtnDisabled,
                ]}
                onPress={handleCreateDemand}
                disabled={!patientName.trim() || !description.trim()}
              >
                <Text style={styles.submitBtnText}>
                  Enviar demanda à Enfermagem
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
  listContent: {
    padding: spacing.lg,
    paddingBottom: 100,
    gap: spacing.md,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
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
  catIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  cardBody: {
    flex: 1,
    gap: 3,
  },
  cardTopRow: {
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
  acsMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.royal,
  },
  description: {
    fontSize: 13,
    color: colors.textPrimary,
    lineHeight: 18,
    marginTop: 2,
  },
  feedbackPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.skySoft,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radius.sm,
    marginTop: 4,
  },
  feedbackPreviewText: {
    flex: 1,
    fontSize: 12,
    color: colors.navy,
    fontWeight: '600',
  },
  timestamp: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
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
  primaryCta: {
    backgroundColor: colors.royalBright,
    borderRadius: radius.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    ...shadow.floating,
  },
  primaryCtaText: {
    color: colors.white,
    fontSize: 16,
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  detailSummary: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  detailTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  detailName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  detailArea: {
    fontSize: 12,
    color: colors.royal,
    fontWeight: '600',
    marginTop: 4,
  },
  detailDesc: {
    fontSize: 14,
    color: colors.textPrimary,
    marginTop: 8,
    lineHeight: 20,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginTop: 12,
    marginBottom: 6,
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
    minHeight: 82,
    textAlignVertical: 'top',
  },
  rowInputs: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: '#EBF0F7',
  },
  chipSelected: {
    backgroundColor: colors.royalBright,
  },
  chipLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  chipLabelSelected: {
    color: colors.white,
  },
  statusActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 6,
  },
  statusBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: radius.md,
    gap: 6,
  },
  statusBtnProgress: {
    backgroundColor: colors.attentionSoft,
    borderWidth: 1,
    borderColor: colors.attentionBg,
  },
  statusBtnProgressText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.attentionText,
  },
  statusBtnResolved: {
    backgroundColor: colors.successSolid,
  },
  statusBtnResolvedText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
  },
  reopenLink: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 6,
  },
  reopenLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.royalBright,
  },
  submitBtn: {
    backgroundColor: colors.royalBright,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  submitBtnDisabled: {
    opacity: 0.45,
  },
  submitBtnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
});
