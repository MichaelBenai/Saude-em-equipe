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
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { AppHeader } from '../components/AppHeader';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { useAppData } from '../context/AppDataContext';
import { MainTabParamList } from '../navigation/types';
import { colors, radius, shadow, spacing } from '../theme/theme';
import { Appointment } from '../types/models';

type DayFilter = 'Hoje' | 'Amanhã' | 'Próximos dias';

const TYPE_META: Record<
  Appointment['type'],
  {
    label: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    bg: string;
    color: string;
  }
> = {
  consulta: {
    label: 'Consulta',
    icon: 'stethoscope',
    bg: '#E3F2FD',
    color: '#1565C0',
  },
  visita: {
    label: 'Visita domiciliar',
    icon: 'home-heart',
    bg: '#E8F5E9',
    color: '#2E7D32',
  },
  vacinacao: {
    label: 'Vacinação',
    icon: 'needle',
    bg: '#FCE4EC',
    color: '#D81B60',
  },
  reuniao: {
    label: 'Reunião equipe',
    icon: 'account-group',
    bg: '#EDE7F6',
    color: '#674AB8',
  },
};

export const AgendaScreen: React.FC = () => {
  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList>>();
  const { db, addAppointment, toggleAppointmentCompleted } = useAppData();

  const [selectedDay, setSelectedDay] = useState<DayFilter>('Hoje');
  const [modalVisible, setModalVisible] = useState(false);

  const [title, setTitle] = useState('');
  const [patientName, setPatientName] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('Consultório 02 • UBS Boa Esperança');
  const [type, setType] = useState<Appointment['type']>('consulta');
  const [dayLabel, setDayLabel] = useState<DayFilter>('Hoje');

  const items = useMemo(
    () => db.appointments.filter((a) => a.dayLabel === selectedDay),
    [db.appointments, selectedDay]
  );

  const handleSave = () => {
    if (!title.trim() || !patientName.trim()) return;
    addAppointment({
      title: title.trim(),
      patientName: patientName.trim(),
      time: time.trim() || '10:00',
      location: location.trim() || 'UBS Boa Esperança',
      professional: db.profile.professionalName,
      type,
      dayLabel,
    });
    setTitle('');
    setPatientName('');
    setTime('');
    setSelectedDay(dayLabel);
    setModalVisible(false);
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Agenda"
        subtitle="Consultas, visitas domiciliares e equipe"
        onBack={() => navigation.navigate('InicioTab')}
        rightIcon="add"
        onRightPress={() => setModalVisible(true)}
      />

      <SegmentedTabs
        selected={selectedDay}
        onSelect={setSelectedDay}
        options={[
          { key: 'Hoje', label: 'Hoje' },
          { key: 'Amanhã', label: 'Amanhã' },
          { key: 'Próximos dias', label: 'Próximos' },
        ]}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {items.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons
              name="calendar-outline"
              size={46}
              color={colors.borderStrong}
            />
            <Text style={styles.emptyTitle}>Agenda livre neste período</Text>
            <Text style={styles.emptySub}>
              Toque em "+" ou no botão abaixo para incluir uma consulta ou visita.
            </Text>
          </View>
        ) : (
          items.map((item) => {
            const meta = TYPE_META[item.type];
            return (
              <View key={item.id} style={styles.card}>
                <View style={styles.timeCol}>
                  <Text style={styles.timeText}>{item.time}</Text>
                  <View style={[styles.typeBadge, { backgroundColor: meta.bg }]}>
                    <MaterialCommunityIcons
                      name={meta.icon}
                      size={18}
                      color={meta.color}
                    />
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <Text
                    style={[
                      styles.cardTitle,
                      item.completed && styles.completedText,
                    ]}
                  >
                    {item.title}
                  </Text>
                  <Text style={styles.patientLine}>{item.patientName}</Text>
                  <Text style={styles.metaText}>{item.professional}</Text>
                  <View style={styles.locRow}>
                    <Ionicons
                      name="location-outline"
                      size={13}
                      color={colors.textMuted}
                    />
                    <Text style={styles.locText}>{item.location}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={[
                    styles.checkBtn,
                    item.completed && styles.checkBtnDone,
                  ]}
                  onPress={() => toggleAppointmentCompleted(item.id)}
                >
                  {item.completed ? (
                    <Ionicons name="checkmark" size={16} color={colors.white} />
                  ) : null}
                </TouchableOpacity>
              </View>
            );
          })
        )}

        <TouchableOpacity
          style={styles.addInlineBtn}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="add-circle-outline" size={20} color={colors.royalBright} />
          <Text style={styles.addInlineText}>Novo agendamento na agenda</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Novo Agendamento</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Tipo</Text>
              <View style={styles.chipsWrap}>
                {(Object.keys(TYPE_META) as Appointment['type'][]).map((k) => {
                  const active = type === k;
                  return (
                    <TouchableOpacity
                      key={k}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setType(k)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {TYPE_META[k].label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Período</Text>
              <View style={styles.chipsWrap}>
                {(['Hoje', 'Amanhã', 'Próximos dias'] as DayFilter[]).map((d) => {
                  const active = dayLabel === d;
                  return (
                    <TouchableOpacity
                      key={d}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setDayLabel(d)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {d}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Atividade *</Text>
              <TextInput
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                placeholder="Ex.: Consulta de pré-natal"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>Paciente / Grupo *</Text>
              <TextInput
                style={styles.input}
                value={patientName}
                onChangeText={setPatientName}
                placeholder="Ex.: Ana Souza"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>Horário</Text>
              <TextInput
                style={styles.input}
                value={time}
                onChangeText={setTime}
                placeholder="Ex.: 08:30"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>Local</Text>
              <TextInput
                style={styles.input}
                value={location}
                onChangeText={setLocation}
                placeholder="Ex.: Consultório 02 • UBS Boa Esperança"
                placeholderTextColor={colors.textMuted}
              />

              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  (!title.trim() || !patientName.trim()) &&
                    styles.submitBtnDisabled,
                ]}
                onPress={handleSave}
                disabled={!title.trim() || !patientName.trim()}
              >
                <Text style={styles.submitBtnText}>Confirmar agendamento</Text>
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
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
    ...shadow.card,
  },
  timeCol: {
    alignItems: 'center',
    width: 66,
    gap: 8,
  },
  timeText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.navy,
    textAlign: 'center',
  },
  typeBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  patientLine: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.royal,
  },
  metaText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  locText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  checkBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtnDone: {
    backgroundColor: colors.successSolid,
    borderColor: colors.successSolid,
  },
  addInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.royalBright,
    backgroundColor: colors.skySoft,
    marginTop: 4,
  },
  addInlineText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.royal,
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
    maxHeight: '86%',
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
  chipActive: {
    backgroundColor: colors.royalBright,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.white,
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
