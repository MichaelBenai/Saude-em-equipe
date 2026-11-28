import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader } from '../components/AppHeader';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/apiClient';
import { colors, radius, shadow, spacing } from '../theme/theme';
import { CARGO_LABELS } from '../types/api';

const CLAUSULAS = [
  '1. Sigilo Profissional e LGPD: comprometo-me a tratar os dados pessoais e de logística de visitas exclusivamente para finalidades da Atenção Primária à Saúde (UBS), observando a Lei nº 13.709/2018 (LGPD).',
  '2. Proibição de Dados Clínicos: estou ciente de que esta plataforma NÃO é prontuário eletrônico e que é proibido registrar diagnósticos, evoluções médicas, CID ou exames em campos abertos.',
  '3. Acesso Individual e Intransferível: minha matrícula e senha são pessoais e intransferíveis. Comprometo-me a encerrar a sessão em dispositivos compartilhados.',
  '4. Rastreabilidade e Auditoria: estou ciente de que todas as consultas a fichas de pacientes, criações e alterações ficam registradas de forma imutável em logs de auditoria com identificação de usuário, IP e data/hora UTC.',
];

export const ConfidentialityTermScreen: React.FC = () => {
  const { user, acceptTerm, logout } = useAuth();
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (!checked) return;
    setError(null);
    setLoading(true);
    try {
      await acceptTerm();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível registrar o aceite do termo.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Termo de Confidencialidade"
        subtitle="Obrigatório no primeiro acesso (LGPD)"
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.userBanner}>
          <Ionicons name="person-circle" size={38} color={colors.royal} />
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{user?.nome}</Text>
            <Text style={styles.userRole}>
              {user ? CARGO_LABELS[user.cargo] : ''}
            </Text>
          </View>
        </View>

        <View style={styles.termCard}>
          <Text style={styles.termHeading}>
            Compromisso de Privacidade e Uso Seguro — Saúde em Equipe
          </Text>
          {CLAUSULAS.map((clausula) => (
            <Text key={clausula} style={styles.clause}>
              {clausula}
            </Text>
          ))}
        </View>

        <TouchableOpacity
          style={styles.checkboxRow}
          onPress={() => setChecked((prev) => !prev)}
          activeOpacity={0.8}
        >
          <View style={[styles.box, checked && styles.boxChecked]}>
            {checked ? (
              <Ionicons name="checkmark" size={16} color={colors.white} />
            ) : null}
          </View>
          <Text style={styles.checkboxLabel}>
            Li, compreendi e aceito integralmente o Termo de Confidencialidade e
            Proteção de Dados (LGPD).
          </Text>
        </TouchableOpacity>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <TouchableOpacity
          style={[
            styles.confirmBtn,
            (!checked || loading) && styles.confirmBtnDisabled,
          ]}
          onPress={() => void handleConfirm()}
          disabled={!checked || loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.confirmBtnText}>
              Aceitar Termo e Liberar Acesso
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutLink}
          onPress={() => void logout()}
        >
          <Text style={styles.logoutText}>Sair sem aceitar</Text>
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
  userBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  userName: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  userRole: {
    fontSize: 12,
    color: colors.royal,
    fontWeight: '600',
    marginTop: 2,
  },
  termCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
    ...shadow.card,
  },
  termHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.navy,
  },
  clause: {
    fontSize: 13,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.skySoft,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#BBDEFB',
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.royal,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    marginTop: 2,
  },
  boxChecked: {
    backgroundColor: colors.royalBright,
    borderColor: colors.royalBright,
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.navyDark,
    lineHeight: 19,
  },
  errorText: {
    color: colors.urgentBg,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  confirmBtn: {
    backgroundColor: colors.royalBright,
    borderRadius: radius.md,
    paddingVertical: 15,
    alignItems: 'center',
    ...shadow.floating,
  },
  confirmBtnDisabled: {
    opacity: 0.45,
  },
  confirmBtnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  logoutLink: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
});
