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
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader } from '../components/AppHeader';
import { PriorityBadge } from '../components/PriorityBadge';
import { useAppData } from '../context/AppDataContext';
import { HEALTH_GROUPS } from '../data/seedData';
import { RootStackParamList } from '../navigation/types';
import { colors, radius, shadow, spacing } from '../theme/theme';
import { PriorityLevel } from '../types/models';

type GroupPatientsRouteProp = RouteProp<RootStackParamList, 'GroupPatients'>;
type NavProp = NativeStackNavigationProp<RootStackParamList>;

const PRIORITY_OPTIONS: { key: PriorityLevel; label: string }[] = [
  { key: 'urgente', label: 'Urgente' },
  { key: 'atencao', label: 'Atenção' },
  { key: 'programado', label: 'Programado' },
  { key: 'rotina', label: 'Rotina' },
];

export const GroupPatientsScreen: React.FC = () => {
  const route = useRoute<GroupPatientsRouteProp>();
  const navigation = useNavigation<NavProp>();
  const { groupId } = route.params;
  const { db, getGroupCount, addPatient } = useAppData();

  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [microarea, setMicroarea] = useState('Microárea 01');
  const [acsName, setAcsName] = useState('Paulo Henrique');
  const [conditionSummary, setConditionSummary] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('atencao');

  const groupMeta = HEALTH_GROUPS.find((g) => g.id === groupId)!;
  const palette = colors.groups[groupId];
  const totalInGroup = getGroupCount(groupId);

  const patients = useMemo(
    () => db.patients.filter((p) => p.groupId === groupId),
    [db.patients, groupId]
  );

  const handleSavePatient = () => {
    if (!name.trim() || !conditionSummary.trim()) return;
    addPatient({
      name: name.trim(),
      age: Number(age) || 35,
      groupId,
      microarea: microarea.trim() || 'Microárea 01',
      acsName: acsName.trim() || 'ACS da Equipe',
      conditionSummary: conditionSummary.trim(),
      lastVisit: 'Hoje',
      priority,
      notes: 'Cadastrado pelo aplicativo Saúde em Equipe.',
    });
    setName('');
    setAge('');
    setConditionSummary('');
    setPriority('atencao');
    setModalVisible(false);
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title={groupMeta.title}
        subtitle={`${totalInGroup} ${groupMeta.subtitleSuffix}`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Resumo do grupo */}
        <View style={[styles.banner, { backgroundColor: palette.cardBg }]}>
          <View style={[styles.bannerIcon, { backgroundColor: palette.iconBg }]}>
            <MaterialCommunityIcons
              name={groupMeta.iconName as keyof typeof MaterialCommunityIcons.glyphMap}
              size={28}
              color={palette.accent}
            />
          </View>
          <View style={styles.bannerInfo}>
            <Text style={styles.bannerCount}>{totalInGroup} registros ativos</Text>
            <Text style={styles.bannerSub}>
              Exibindo {patients.length} acompanhamentos prioritários em destaque
            </Text>
          </View>
        </View>

        {patients.map((patient) => (
          <View key={patient.id} style={styles.patientCard}>
            <View style={styles.patientTop}>
              <View style={styles.patientTitleWrap}>
                <Text style={styles.patientName}>
                  {patient.name}, {patient.age} anos
                </Text>
                <Text style={styles.patientArea}>
                  {patient.microarea} • ACS: {patient.acsName}
                </Text>
              </View>
              <PriorityBadge variant={patient.priority} />
            </View>

            <Text style={styles.conditionText}>{patient.conditionSummary}</Text>

            {patient.notes ? (
              <View style={styles.notesBox}>
                <Ionicons
                  name="document-text-outline"
                  size={15}
                  color={colors.textSecondary}
                />
                <Text style={styles.notesText}>{patient.notes}</Text>
              </View>
            ) : null}

            <View style={styles.cardFooter}>
              <View style={styles.visitInfo}>
                <Ionicons
                  name="calendar-outline"
                  size={14}
                  color={colors.textMuted}
                />
                <Text style={styles.visitText}>
                  Último acompanhamento: {patient.lastVisit}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.quickAction}
                onPress={() => navigation.navigate('Reminders')}
              >
                <Text style={styles.quickActionText}>Lembretes →</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Botão inferior azul */}
      <View style={styles.footerCta}>
        <TouchableOpacity
          style={styles.ctaButton}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={22} color={colors.white} />
          <Text style={styles.ctaText}>Cadastrar paciente no grupo</Text>
        </TouchableOpacity>
      </View>

      {/* Modal de cadastro */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Novo Paciente</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Nome completo *</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Ex.: Mariana Lopes"
                placeholderTextColor={colors.textMuted}
              />

              <View style={styles.rowInputs}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Idade</Text>
                  <TextInput
                    style={styles.input}
                    value={age}
                    onChangeText={setAge}
                    keyboardType="numeric"
                    placeholder="Ex.: 32"
                    placeholderTextColor={colors.textMuted}
                  />
                </View>
                <View style={{ flex: 1.5 }}>
                  <Text style={styles.inputLabel}>Microárea</Text>
                  <TextInput
                    style={styles.input}
                    value={microarea}
                    onChangeText={setMicroarea}
                    placeholder="Ex.: Microárea 02"
                    placeholderTextColor={colors.textMuted}
                  />
                </View>
              </View>

              <Text style={styles.inputLabel}>ACS responsável</Text>
              <TextInput
                style={styles.input}
                value={acsName}
                onChangeText={setAcsName}
                placeholder="Ex.: Carla Mendes"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.inputLabel}>Resumo clínico / acompanhamento *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={conditionSummary}
                onChangeText={setConditionSummary}
                placeholder="Ex.: Gestante 20 semanas, acompanhamento regular"
                placeholderTextColor={colors.textMuted}
                multiline
              />

              <Text style={styles.inputLabel}>Prioridade</Text>
              <View style={styles.chipsRow}>
                {PRIORITY_OPTIONS.map((opt) => {
                  const selected = priority === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      style={[
                        styles.chip,
                        selected ? styles.chipActive : styles.chipInactive,
                      ]}
                      onPress={() => setPriority(opt.key)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          selected ? styles.chipTextActive : styles.chipTextInactive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  (!name.trim() || !conditionSummary.trim()) && styles.saveBtnDisabled,
                ]}
                onPress={handleSavePatient}
                disabled={!name.trim() || !conditionSummary.trim()}
              >
                <Text style={styles.saveBtnText}>Salvar registro</Text>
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
  content: {
    padding: spacing.lg,
    paddingBottom: 100,
    gap: spacing.md,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md + 2,
    borderRadius: radius.lg,
    gap: 12,
  },
  bannerIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerInfo: {
    flex: 1,
  },
  bannerCount: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  bannerSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  patientCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  patientTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  patientTitleWrap: {
    flex: 1,
  },
  patientName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  patientArea: {
    fontSize: 12,
    color: colors.royal,
    fontWeight: '600',
    marginTop: 2,
  },
  conditionText: {
    fontSize: 14,
    color: colors.textPrimary,
    marginTop: 10,
    lineHeight: 20,
    fontWeight: '500',
  },
  notesBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: colors.surfaceMuted,
    padding: 10,
    borderRadius: radius.sm,
    marginTop: 10,
  },
  notesText: {
    flex: 1,
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  visitInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  visitText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  quickAction: {
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.royalBright,
  },
  footerCta: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.lg,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  ctaButton: {
    backgroundColor: colors.royalBright,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: radius.md,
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
  modalCard: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.xl,
    maxHeight: '86%',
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
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 6,
    marginTop: 10,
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
    minHeight: 72,
    textAlignVertical: 'top',
  },
  rowInputs: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  chipActive: {
    backgroundColor: colors.royalBright,
  },
  chipInactive: {
    backgroundColor: '#EBF0F7',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  chipTextActive: {
    color: colors.white,
  },
  chipTextInactive: {
    color: colors.textSecondary,
  },
  saveBtn: {
    backgroundColor: colors.royalBright,
    paddingVertical: 14,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  saveBtnDisabled: {
    opacity: 0.45,
  },
  saveBtnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
});
