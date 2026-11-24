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
import { ReminderCategory, ReminderStatus } from '../types/models';

const CATEGORY_META: Record<
  ReminderCategory,
  {
    label: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    bg: string;
    color: string;
  }
> = {
  pre_natal: {
    label: 'Pré-natal',
    icon: 'human-pregnant',
    bg: '#FCE4EC',
    color: '#D81B60',
  },
  visita_domiciliar: {
    label: 'Visita domiciliar',
    icon: 'home-heart',
    bg: '#E8F5E9',
    color: '#2E7D32',
  },
  vacinacao: {
    label: 'Vacinação',
    icon: 'needle',
    bg: '#E3F2FD',
    color: '#1E88E5',
  },
  cronicos: {
    label: 'Crônicos',
    icon: 'heart-pulse',
    bg: '#FFEBEE',
    color: '#E53935',
  },
};

const ADVANCE_OPTIONS = [
  'Avisar no mesmo dia (até concluir)',
  'Avisar 1 dia antes (até concluir)',
  'Avisar 2 dias antes (até concluir)',
  'Avisar 3 dias antes (até concluir)',
];

export const RemindersScreen: React.FC = () => {
  const navigation = useNavigation();
  const {
    db,
    pendingRemindersCount,
    addReminder,
    toggleReminderStatus,
  } = useAppData();

  const [tab, setTab] = useState<ReminderStatus>('pendente');
  const [filterVisible, setFilterVisible] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<
    'todas' | 'urgente' | 'atencao' | 'programado'
  >('todas');

  // Estado do modal + Novo lembrete
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [patientLabel, setPatientLabel] = useState('');
  const [dateTimeLabel, setDateTimeLabel] = useState('');
  const [category, setCategory] = useState<ReminderCategory>('pre_natal');
  const [priority, setPriority] = useState<'urgente' | 'atencao' | 'programado'>(
    'atencao'
  );
  const [advanceNotice, setAdvanceNotice] = useState(ADVANCE_OPTIONS[1]);

  const filteredReminders = useMemo(() => {
    return db.reminders.filter((item) => {
      if (item.status !== tab) return false;
      if (priorityFilter !== 'todas' && item.priority !== priorityFilter) {
        return false;
      }
      return true;
    });
  }, [db.reminders, tab, priorityFilter]);

  const completedCount = useMemo(
    () => db.reminders.filter((r) => r.status === 'concluido').length,
    [db.reminders]
  );

  const handleCreateReminder = () => {
    if (!title.trim() || !patientLabel.trim()) return;
    addReminder({
      title: title.trim(),
      patientLabel: patientLabel.trim(),
      dateTimeLabel: dateTimeLabel.trim() || 'Amanhã, 09:00',
      category,
      priority,
      advanceNotice,
    });
    setTitle('');
    setPatientLabel('');
    setDateTimeLabel('');
    setCategory('pre_natal');
    setPriority('atencao');
    setAdvanceNotice(ADVANCE_OPTIONS[1]);
    setTab('pendente');
    setModalVisible(false);
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Lembretes"
        onBack={() => navigation.goBack()}
        rightIcon="filter"
        onRightPress={() => setFilterVisible((prev) => !prev)}
      />

      <SegmentedTabs
        selected={tab}
        onSelect={setTab}
        options={[
          {
            key: 'pendente',
            label: 'Pendentes',
            badgeCount: pendingRemindersCount,
          },
          {
            key: 'concluido',
            label: 'Concluídos',
            badgeCount: completedCount,
          },
        ]}
      />

      {filterVisible ? (
        <View style={styles.filterBar}>
          {(
            [
              { key: 'todas', label: 'Todos' },
              { key: 'urgente', label: 'Urgente' },
              { key: 'atencao', label: 'Atenção' },
              { key: 'programado', label: 'Programado' },
            ] as const
          ).map((f) => {
            const active = priorityFilter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setPriorityFilter(f.key)}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    active && styles.filterPillTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredReminders.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons
              name="checkmark-done-circle-outline"
              size={48}
              color={colors.borderStrong}
            />
            <Text style={styles.emptyTitle}>Nenhum lembrete nesta aba</Text>
            <Text style={styles.emptySub}>
              Toque em "+ Novo lembrete" para agendar um aviso personalizado para a
              equipe.
            </Text>
          </View>
        ) : (
          filteredReminders.map((item) => {
            const cat = CATEGORY_META[item.category];
            const isDone = item.status === 'concluido';

            return (
              <View key={item.id} style={styles.card}>
                <View style={[styles.catIconWrap, { backgroundColor: cat.bg }]}>
                  <MaterialCommunityIcons
                    name={cat.icon}
                    size={26}
                    color={cat.color}
                  />
                </View>

                <View style={styles.cardBody}>
                  <View style={styles.cardTopRow}>
                    <Text
                      style={[styles.cardTitle, isDone && styles.cardTitleDone]}
                      numberOfLines={2}
                    >
                      {item.title}
                    </Text>
                    <PriorityBadge
                      variant={isDone ? 'concluido' : item.priority}
                    />
                  </View>

                  <Text style={styles.patientLine}>{item.patientLabel}</Text>

                  <View style={styles.metaRow}>
                    <Ionicons
                      name="calendar-outline"
                      size={15}
                      color={colors.textSecondary}
                    />
                    <Text style={styles.metaStrong}>{item.dateTimeLabel}</Text>
                  </View>

                  <View style={styles.metaRow}>
                    <Ionicons
                      name="time-outline"
                      size={15}
                      color={colors.textMuted}
                    />
                    <Text style={styles.metaMuted}>{item.advanceNotice}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.checkbox, isDone && styles.checkboxChecked]}
                  onPress={() => toggleReminderStatus(item.id)}
                  accessibilityLabel={
                    isDone ? 'Reabrir lembrete' : 'Concluir lembrete'
                  }
                  activeOpacity={0.75}
                >
                  {isDone ? (
                    <Ionicons name="checkmark" size={16} color={colors.white} />
                  ) : null}
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Botão azul inferior: + Novo lembrete (fiel ao mockup) */}
      <View style={styles.footerBar}>
        <TouchableOpacity
          style={styles.primaryCta}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={22} color={colors.white} />
          <Text style={styles.primaryCtaText}>Novo lembrete</Text>
        </TouchableOpacity>
      </View>

      {/* Modal + Novo lembrete */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Novo Lembrete</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Tipo de atividade</Text>
              <View style={styles.chipsWrap}>
                {(Object.keys(CATEGORY_META) as ReminderCategory[]).map((catKey) => {
                  const selected = category === catKey;
                  return (
                    <TouchableOpacity
                      key={catKey}
                      style={[styles.chip, selected && styles.chipSelected]}
                      onPress={() => setCategory(catKey)}
                    >
                      <Text
                        style={[
                          styles.chipLabel,
                          selected && styles.chipLabelSelected,
                        ]}
                      >
                        {CATEGORY_META[catKey].label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Título do lembrete *</Text>
              <TextInput
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                placeholder="Ex.: Consulta de pré-natal"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>Paciente / descrição *</Text>
              <TextInput
                style={styles.input}
                value={patientLabel}
                onChangeText={setPatientLabel}
                placeholder="Ex.: Gestante: Ana Souza"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>Data e horário</Text>
              <TextInput
                style={styles.input}
                value={dateTimeLabel}
                onChangeText={setDateTimeLabel}
                placeholder="Ex.: Amanhã, 08:00 ou 28/11, 14:00"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>Prioridade</Text>
              <View style={styles.chipsWrap}>
                {(
                  [
                    { key: 'urgente', label: 'Urgente' },
                    { key: 'atencao', label: 'Atenção' },
                    { key: 'programado', label: 'Programado' },
                  ] as const
                ).map((p) => {
                  const selected = priority === p.key;
                  return (
                    <TouchableOpacity
                      key={p.key}
                      style={[styles.chip, selected && styles.chipSelected]}
                      onPress={() => setPriority(p.key)}
                    >
                      <Text
                        style={[
                          styles.chipLabel,
                          selected && styles.chipLabelSelected,
                        ]}
                      >
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Antecedência do aviso</Text>
              <View style={styles.advanceList}>
                {ADVANCE_OPTIONS.map((opt) => {
                  const selected = advanceNotice === opt;
                  return (
                    <TouchableOpacity
                      key={opt}
                      style={[
                        styles.advanceOption,
                        selected && styles.advanceOptionSelected,
                      ]}
                      onPress={() => setAdvanceNotice(opt)}
                    >
                      <Ionicons
                        name={selected ? 'radio-button-on' : 'radio-button-off'}
                        size={18}
                        color={selected ? colors.royalBright : colors.textMuted}
                      />
                      <Text style={styles.advanceOptionText}>{opt}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  (!title.trim() || !patientLabel.trim()) &&
                    styles.submitBtnDisabled,
                ]}
                onPress={handleCreateReminder}
                disabled={!title.trim() || !patientLabel.trim()}
              >
                <Text style={styles.submitBtnText}>Salvar lembrete</Text>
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
  filterBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  filterPillActive: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  filterPillTextActive: {
    color: colors.white,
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
    gap: 4,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  cardTitleDone: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  patientLine: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  metaStrong: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  metaMuted: {
    fontSize: 12,
    color: colors.textMuted,
    flexShrink: 1,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  checkboxChecked: {
    backgroundColor: colors.successSolid,
    borderColor: colors.successSolid,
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
    marginBottom: spacing.sm,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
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
  advanceList: {
    gap: 8,
  },
  advanceOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  advanceOptionSelected: {
    borderColor: colors.royalBright,
    backgroundColor: colors.skySoft,
  },
  advanceOptionText: {
    fontSize: 13,
    color: colors.textPrimary,
    fontWeight: '500',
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
