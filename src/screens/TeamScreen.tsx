import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { AppHeader } from '../components/AppHeader';
import { useAppData } from '../context/AppDataContext';
import { colors, radius, shadow, spacing } from '../theme/theme';
import { TeamMember } from '../types/models';

const STATUS_STYLE: Record<
  TeamMember['status'],
  { label: string; dot: string; bg: string; text: string }
> = {
  online: {
    label: 'Na UBS',
    dot: '#2E7D32',
    bg: '#DCFCE7',
    text: '#166534',
  },
  em_visita: {
    label: 'Em visita',
    dot: '#1976D2',
    bg: '#E3F2FD',
    text: '#0D47A1',
  },
  em_atendimento: {
    label: 'Em atendimento',
    dot: '#F59E0B',
    bg: '#FFF8E1',
    text: '#6B4E00',
  },
};

export const TeamScreen: React.FC = () => {
  const navigation = useNavigation();
  const { db, addTeamNotice } = useAppData();
  const [noticeText, setNoticeText] = useState('');

  const handleSendNotice = () => {
    if (!noticeText.trim()) return;
    addTeamNotice({
      author: db.profile.professionalName,
      role: 'Enfermagem',
      message: noticeText.trim(),
    });
    setNoticeText('');
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Equipe e Comunicação"
        subtitle={`${db.teamMembers.length} profissionais ativos • ${db.profile.unitName}`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Mural de avisos rápidos */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Mural da Equipe</Text>
          <Text style={styles.sectionSub}>
            Recados internos entre Enfermagem, ACS e Sala de Vacinas
          </Text>

          <View style={styles.composerRow}>
            <TextInput
              style={styles.composerInput}
              value={noticeText}
              onChangeText={setNoticeText}
              placeholder="Escrever recado rápido para a equipe..."
              placeholderTextColor={colors.textMuted}
            />
            <TouchableOpacity
              style={[
                styles.sendBtn,
                !noticeText.trim() && styles.sendBtnDisabled,
              ]}
              onPress={handleSendNotice}
              disabled={!noticeText.trim()}
            >
              <Ionicons name="send" size={18} color={colors.white} />
            </TouchableOpacity>
          </View>

          <View style={styles.noticesList}>
            {db.teamNotices.map((notice) => (
              <View key={notice.id} style={styles.noticeItem}>
                <View style={styles.noticeTop}>
                  <Text style={styles.noticeAuthor}>{notice.author}</Text>
                  <Text style={styles.noticeTime}>{notice.timeLabel}</Text>
                </View>
                <Text style={styles.noticeRole}>{notice.role}</Text>
                <Text style={styles.noticeMessage}>{notice.message}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Profissionais da ESF */}
        <Text style={styles.groupHeading}>Profissionais e Microáreas</Text>
        {db.teamMembers.map((member) => {
          const st = STATUS_STYLE[member.status];
          return (
            <View key={member.id} style={styles.memberCard}>
              <View style={styles.avatar}>
                <Ionicons name="person" size={22} color={colors.royal} />
              </View>
              <View style={styles.memberBody}>
                <View style={styles.memberTop}>
                  <Text style={styles.memberName}>{member.name}</Text>
                  <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
                    <View
                      style={[styles.statusDot, { backgroundColor: st.dot }]}
                    />
                    <Text style={[styles.statusText, { color: st.text }]}>
                      {st.label}
                    </Text>
                  </View>
                </View>
                <Text style={styles.memberRole}>{member.role}</Text>
                <Text style={styles.memberMeta}>
                  {member.microarea} • {member.phone}
                </Text>
              </View>
            </View>
          );
        })}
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
  composerRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.md,
  },
  composerInput: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: colors.textPrimary,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.royalBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.45,
  },
  noticesList: {
    gap: 10,
  },
  noticeItem: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: colors.royalBright,
  },
  noticeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  noticeAuthor: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  noticeTime: {
    fontSize: 11,
    color: colors.textMuted,
  },
  noticeRole: {
    fontSize: 11,
    color: colors.royal,
    fontWeight: '600',
    marginTop: 1,
  },
  noticeMessage: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 5,
    lineHeight: 18,
  },
  groupHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.navy,
    marginTop: 4,
  },
  memberCard: {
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
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.skySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberBody: {
    flex: 1,
  },
  memberTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  memberName: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
    flex: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    gap: 5,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  memberRole: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  memberMeta: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 3,
  },
});
