import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader } from '../components/AppHeader';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { colors, radius, shadow, spacing } from '../theme/theme';
import { CARGO_LABELS } from '../types/api';

const PLATFORM_BENEFITS = [
  'Organiza o acompanhamento da UBS sem duplicar prontuário',
  'Isola estritamente os dados por unidade e equipe (LGPD)',
  'Controla acessos com login fechado, JWT de 30m e RBAC',
  'Registra ações sensíveis em logs imutáveis de auditoria',
  'Permite desligamento imediato com Soft Delete seguro',
];

export const MoreScreen: React.FC = () => {
  const { user, apiBaseUrl, logout } = useAuth();

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Sessão e Segurança"
        subtitle="Conformidade LGPD • Piloto UBS"
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileCard}>
          <BrandLogo size={50} variant="onLight" />
          <View style={{ flex: 1 }}>
            <Text style={styles.profileName}>{user?.nome}</Text>
            <Text style={styles.profileRole}>
              {user ? CARGO_LABELS[user.cargo] : ''}
            </Text>
            <Text style={styles.profileMeta}>
              Termo LGPD aceito em:{' '}
              {user?.aceitou_termo_em
                ? user.aceitou_termo_em.slice(0, 10)
                : 'Pendente'}
            </Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Conexão com Backend</Text>
          <Text style={styles.infoLine}>Servidor: {apiBaseUrl}</Text>
          <Text style={styles.infoLine}>
            Expiração automática da sessão: 30 minutos
          </Text>
        </View>

        <View style={styles.aboutCard}>
          <Text style={styles.aboutTitle}>
            Saúde em Equipe — Garantias do Piloto
          </Text>
          {PLATFORM_BENEFITS.map((item) => (
            <View key={item} style={styles.benefitRow}>
              <Ionicons
                name="shield-checkmark"
                size={17}
                color={colors.royalBright}
              />
              <Text style={styles.benefitText}>{item}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => void logout()}
          activeOpacity={0.85}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.white} />
          <Text style={styles.logoutBtnText}>Encerrar sessão com segurança</Text>
        </TouchableOpacity>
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
  profileName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  profileRole: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.royal,
    marginTop: 2,
  },
  profileMeta: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
  infoCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.navy,
    marginBottom: 4,
  },
  infoLine: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  aboutCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
    ...shadow.card,
  },
  aboutTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.navy,
    marginBottom: 2,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  benefitText: {
    flex: 1,
    fontSize: 13,
    color: colors.textPrimary,
    lineHeight: 18,
  },
  logoutBtn: {
    backgroundColor: colors.urgentBg,
    borderRadius: radius.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutBtnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
});
