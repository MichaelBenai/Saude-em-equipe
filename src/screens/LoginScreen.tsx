import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/apiClient';
import { colors, radius, shadow, spacing } from '../theme/theme';

const PILOT_USERS = [
  { label: 'Enfermeiro (ESF 01)', matricula: 'MAT-ENF-003' },
  { label: 'ACS (ESF 01)', matricula: 'MAT-ACS-005' },
  { label: 'Médico (ESF 02)', matricula: 'MAT-MED-002' },
  { label: 'Técnico (Testa Termo)', matricula: 'MAT-TEC-004' },
  { label: 'Gestor UBS', matricula: 'MAT-GEST-001' },
];

export const LoginScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const {
    login,
    apiBaseUrl,
    setApiBaseUrl,
    sessionMessage,
    clearSessionMessage,
  } = useAuth();

  const [matricula, setMatricula] = useState('MAT-ENF-003');
  const [senha, setSenha] = useState('Piloto@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [urlDraft, setUrlDraft] = useState(apiBaseUrl);

  const handleLogin = async () => {
    setError(null);
    clearSessionMessage();
    if (!matricula.trim() || !senha.trim()) {
      setError('Informe sua matrícula/CPF e senha para entrar.');
      return;
    }

    setLoading(true);
    try {
      await login(matricula.trim(), senha);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Erro inesperado ao tentar autenticar.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveApiUrl = async () => {
    await setApiBaseUrl(urlDraft);
    setShowApiConfig(false);
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <LinearGradient
        colors={[colors.navyDark, colors.navy, colors.royal]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: Math.max(insets.top, 16) + 18 }]}
      >
        <BrandLogo size={64} variant="onDark" />
        <Text style={styles.brandTitle}>Saúde em Equipe</Text>
        <Text style={styles.brandSub}>
          Atenção Primária à Saúde • Acesso Restrito (UBS)
        </Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {sessionMessage ? (
          <View style={styles.warningBox}>
            <Ionicons name="time-outline" size={18} color={colors.attentionText} />
            <Text style={styles.warningText}>{sessionMessage}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <View style={styles.lockRow}>
            <Ionicons name="shield-checkmark" size={18} color={colors.royal} />
            <Text style={styles.cardTitle}>Login Fechado da Equipe</Text>
          </View>
          <Text style={styles.cardSubtitle}>
            Apenas profissionais cadastrados pelo Gestor da UBS possuem acesso.
            A sessão expira após 30 minutos por segurança LGPD.
          </Text>

          <Text style={styles.label}>CPF ou Matrícula</Text>
          <TextInput
            style={styles.input}
            value={matricula}
            onChangeText={setMatricula}
            autoCapitalize="characters"
            placeholder="Ex.: MAT-ENF-003"
            placeholderTextColor={colors.textMuted}
          />

          <Text style={styles.label}>Senha</Text>
          <View style={styles.passwordRow}>
            <TextInput
              style={styles.passwordInput}
              value={senha}
              onChangeText={setSenha}
              secureTextEntry={!showPassword}
              placeholder="Digite sua senha"
              placeholderTextColor={colors.textMuted}
            />
            <TouchableOpacity
              onPress={() => setShowPassword((prev) => !prev)}
              style={styles.eyeBtn}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={colors.textSecondary}
              />
            </TouchableOpacity>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color={colors.urgentBg} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
            onPress={() => void handleLogin()}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <Ionicons name="log-in-outline" size={20} color={colors.white} />
                <Text style={styles.loginBtnText}>Entrar com segurança</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Atalhos fictícios do ambiente piloto */}
        <View style={styles.pilotBox}>
          <Text style={styles.pilotTitle}>
            Perfis fictícios do Piloto (senha: Piloto@2026)
          </Text>
          <View style={styles.pilotChips}>
            {PILOT_USERS.map((item) => {
              const selected = matricula === item.matricula;
              return (
                <TouchableOpacity
                  key={item.matricula}
                  style={[styles.pilotChip, selected && styles.pilotChipActive]}
                  onPress={() => {
                    setMatricula(item.matricula);
                    setSenha('Piloto@2026');
                    setError(null);
                  }}
                >
                  <Text
                    style={[
                      styles.pilotChipText,
                      selected && styles.pilotChipTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Configuração do endereço da API (útil para celular via Wi-Fi) */}
        <TouchableOpacity
          style={styles.apiToggle}
          onPress={() => {
            setUrlDraft(apiBaseUrl);
            setShowApiConfig((prev) => !prev);
          }}
        >
          <Ionicons name="server-outline" size={15} color={colors.textSecondary} />
          <Text style={styles.apiToggleText}>
            API: {apiBaseUrl} {showApiConfig ? '▲' : '▼'}
          </Text>
        </TouchableOpacity>

        {showApiConfig ? (
          <View style={styles.apiConfigBox}>
            <Text style={styles.apiConfigHint}>
              No computador use http://127.0.0.1:3333. No celular via Expo Go,
              use o IP local do seu PC (ex.: http://192.168.0.10:3333).
            </Text>
            <TextInput
              style={styles.input}
              value={urlDraft}
              onChangeText={setUrlDraft}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="http://127.0.0.1:3333"
              placeholderTextColor={colors.textMuted}
            />
            <TouchableOpacity
              style={styles.saveUrlBtn}
              onPress={() => void handleSaveApiUrl()}
            >
              <Text style={styles.saveUrlText}>Aplicar URL da API</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  hero: {
    alignItems: 'center',
    paddingBottom: 28,
    paddingHorizontal: spacing.xl,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  brandTitle: {
    color: colors.white,
    fontSize: 26,
    fontWeight: '800',
    marginTop: 10,
  },
  brandSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 36,
    gap: spacing.md,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.attentionSoft,
    borderWidth: 1,
    borderColor: colors.attentionBg,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: colors.attentionText,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  lockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  cardSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
    marginTop: 6,
    marginBottom: spacing.sm,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginTop: 10,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.textPrimary,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.textPrimary,
  },
  eyeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.urgentSoft,
    borderRadius: radius.sm,
    padding: 10,
    marginTop: spacing.md,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#B71C1C',
  },
  loginBtn: {
    backgroundColor: colors.royalBright,
    borderRadius: radius.md,
    paddingVertical: 14,
    marginTop: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...shadow.floating,
  },
  loginBtnDisabled: {
    opacity: 0.65,
  },
  loginBtnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  pilotBox: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pilotTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy,
    marginBottom: 10,
  },
  pilotChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pilotChip: {
    backgroundColor: colors.skySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  pilotChipActive: {
    backgroundColor: colors.navy,
  },
  pilotChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.navy,
  },
  pilotChipTextActive: {
    color: colors.white,
  },
  apiToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  apiToggleText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  apiConfigBox: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  apiConfigHint: {
    fontSize: 11,
    color: colors.textMuted,
    lineHeight: 16,
  },
  saveUrlBtn: {
    backgroundColor: colors.navy,
    paddingVertical: 10,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  saveUrlText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
  },
});
