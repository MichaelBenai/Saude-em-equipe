import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { AppHeader } from '../components/AppHeader';
import { useAuth } from '../context/AuthContext';
import { apiClient, ApiError } from '../services/apiClient';
import { colors, radius, shadow, spacing } from '../theme/theme';
import {
  ApiEquipe,
  ApiProfissionalItem,
  CARGO_LABELS,
  CargoProfissional,
} from '../types/api';

const CARGOS: CargoProfissional[] = [
  'Medico',
  'Enfermeiro',
  'Tecnico',
  'ACS',
  'Gestor',
];

export const ProfessionalsScreen: React.FC = () => {
  const { user } = useAuth();
  const [list, setList] = useState<ApiProfissionalItem[]>([]);
  const [equipes, setEquipes] = useState<ApiEquipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Modal cadastro
  const [modalVisible, setModalVisible] = useState(false);
  const [nome, setNome] = useState('');
  const [matricula, setMatricula] = useState('');
  const [senha, setSenha] = useState('');
  const [cargo, setCargo] = useState<CargoProfissional>('ACS');
  const [equipeId, setEquipeId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [profsRes, eqRes] = await Promise.all([
        apiClient.listProfissionais(),
        apiClient.listEquipes(),
      ]);
      setList(profsRes.profissionais);
      setEquipes(eqRes.equipes);
      if (eqRes.equipes.length > 0) {
        setEquipeId((prev) => prev ?? eqRes.equipes[0].id);
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Erro ao carregar profissionais.'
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

  const executeDeactivate = async (prof: ApiProfissionalItem) => {
    setError(null);
    setFeedback(null);
    try {
      const res = await apiClient.deactivateProfissional(prof.id);
      setFeedback(res.message);
      await loadData(false);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível desativar o profissional.'
      );
    }
  };

  const confirmDeactivate = (prof: ApiProfissionalItem) => {
    if (Platform.OS === 'web') {
      void executeDeactivate(prof);
      return;
    }

    Alert.alert(
      'Desativar acesso imediatamente (Soft Delete)',
      `Deseja desligar ${prof.nome}?\n\nO acesso será bloqueado na próxima requisição (ativo = false), mantendo todo o histórico de auditoria LGPD intacto.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desativar agora',
          style: 'destructive',
          onPress: () => void executeDeactivate(prof),
        },
      ]
    );
  };

  const handleCreate = async () => {
    if (!nome.trim() || !matricula.trim() || senha.length < 8) return;
    if (cargo !== 'Gestor' && !equipeId) return;

    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await apiClient.createProfissional({
        nome: nome.trim(),
        cpf_ou_matricula: matricula.trim(),
        senha,
        cargo,
        equipe_id: cargo === 'Gestor' ? null : equipeId,
      });
      setNome('');
      setMatricula('');
      setSenha('');
      setModalVisible(false);
      setFeedback(
        'Profissional cadastrado! No primeiro acesso, o Termo de Confidencialidade será obrigatório.'
      );
      await loadData(false);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Erro ao cadastrar profissional.'
      );
    } finally {
      setSaving(false);
    }
  };

  const getTeamName = (id: string | null) => {
    if (!id) return 'Gestão da UBS (sem equipe fixa)';
    return equipes.find((e) => e.id === id)?.nome ?? 'Equipe vinculada';
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Gestão de Profissionais"
        subtitle="Exclusivo Gestor • Soft Delete obrigatório"
      />

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {feedback ? (
        <View style={styles.okBox}>
          <Ionicons name="checkmark-circle" size={16} color={colors.successSolid} />
          <Text style={styles.okText}>{feedback}</Text>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.content}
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
        ) : (
          list.map((prof) => {
            const isSelf = prof.id === user?.id;
            return (
              <View
                key={prof.id}
                style={[styles.card, !prof.ativo && styles.cardInactive]}
              >
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{prof.nome}</Text>
                    <Text style={styles.role}>
                      {CARGO_LABELS[prof.cargo]} • {prof.cpf_ou_matricula}
                    </Text>
                    <Text style={styles.team}>{getTeamName(prof.equipe_id)}</Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      prof.ativo ? styles.badgeActive : styles.badgeInactive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        prof.ativo
                          ? styles.statusTextActive
                          : styles.statusTextInactive,
                      ]}
                    >
                      {prof.ativo ? 'Ativo' : 'Desligado'}
                    </Text>
                  </View>
                </View>

                <View style={styles.metaRow}>
                  <Ionicons
                    name={
                      prof.aceitou_termo_em
                        ? 'shield-checkmark'
                        : 'alert-circle-outline'
                    }
                    size={15}
                    color={
                      prof.aceitou_termo_em
                        ? colors.successSolid
                        : colors.attentionText
                    }
                  />
                  <Text style={styles.metaText}>
                    {prof.aceitou_termo_em
                      ? `Termo LGPD aceito em ${prof.aceitou_termo_em.slice(0, 10)}`
                      : 'Termo de Confidencialidade pendente'}
                  </Text>
                </View>

                {prof.data_desligamento ? (
                  <Text style={styles.dismissText}>
                    Desligado (Soft Delete) em:{' '}
                    {prof.data_desligamento.slice(0, 10)}
                  </Text>
                ) : null}

                {prof.ativo && !isSelf ? (
                  <TouchableOpacity
                    style={styles.deactivateBtn}
                    onPress={() => confirmDeactivate(prof)}
                    activeOpacity={0.82}
                  >
                    <Ionicons
                      name="ban-outline"
                      size={16}
                      color={colors.urgentBg}
                    />
                    <Text style={styles.deactivateText}>
                      Desativar acesso imediatamente (Soft Delete)
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>

      <View style={styles.footerBar}>
        <TouchableOpacity
          style={styles.ctaBtn}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="person-add-outline" size={20} color={colors.white} />
          <Text style={styles.ctaText}>Cadastrar novo profissional</Text>
        </TouchableOpacity>
      </View>

      {/* Modal cadastrar profissional */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Novo Profissional (UBS)</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Nome completo *</Text>
              <TextInput
                style={styles.input}
                value={nome}
                onChangeText={setNome}
                placeholder="Ex.: Paulo Henrique (Fictício)"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>CPF ou Matrícula *</Text>
              <TextInput
                style={styles.input}
                value={matricula}
                onChangeText={setMatricula}
                autoCapitalize="characters"
                placeholder="Ex.: MAT-ACS-006"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>
                Senha inicial (mínimo 8 caracteres — salva como hash bcrypt) *
              </Text>
              <TextInput
                style={styles.input}
                value={senha}
                onChangeText={setSenha}
                secureTextEntry
                placeholder="Min. 8 caracteres"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={styles.fieldLabel}>Cargo (RBAC fechado) *</Text>
              <View style={styles.chipsRow}>
                {CARGOS.map((c) => {
                  const active = cargo === c;
                  return (
                    <TouchableOpacity
                      key={c}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setCargo(c)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {c}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {cargo !== 'Gestor' ? (
                <>
                  <Text style={styles.fieldLabel}>Equipe vinculada *</Text>
                  <View style={styles.chipsRow}>
                    {equipes.map((eq) => {
                      const active = equipeId === eq.id;
                      return (
                        <TouchableOpacity
                          key={eq.id}
                          style={[styles.chip, active && styles.chipActive]}
                          onPress={() => setEquipeId(eq.id)}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              active && styles.chipTextActive,
                            ]}
                          >
                            {eq.nome}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              ) : null}

              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  (!nome.trim() ||
                    !matricula.trim() ||
                    senha.length < 8 ||
                    saving) &&
                    styles.submitDisabled,
                ]}
                onPress={() => void handleCreate()}
                disabled={
                  !nome.trim() || !matricula.trim() || senha.length < 8 || saving
                }
              >
                <Text style={styles.submitText}>
                  {saving ? 'Cadastrando...' : 'Criar acesso seguro'}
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
  errorBox: {
    backgroundColor: colors.urgentSoft,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B71C1C',
  },
  okBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.successBg,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
  },
  okText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: colors.successText,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 96,
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
    ...shadow.card,
  },
  cardInactive: {
    opacity: 0.75,
    backgroundColor: colors.surfaceMuted,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  name: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  role: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.royal,
    marginTop: 2,
  },
  team: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  badgeActive: {
    backgroundColor: colors.successBg,
  },
  badgeInactive: {
    backgroundColor: colors.urgentSoft,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  statusTextActive: {
    color: colors.successText,
  },
  statusTextInactive: {
    color: '#B71C1C',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  dismissText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B71C1C',
  },
  deactivateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: colors.urgentSoft,
    borderWidth: 1,
    borderColor: '#FFCDD2',
    marginTop: 4,
  },
  deactivateText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#B71C1C',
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
    gap: 8,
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
  chipsRow: {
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
  submitDisabled: {
    opacity: 0.45,
  },
  submitText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
});
