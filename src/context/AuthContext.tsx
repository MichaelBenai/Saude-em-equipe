import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  apiClient,
  apiConfig,
  DEFAULT_API_BASE_URL,
} from '../services/apiClient';
import { AuthProfissional } from '../types/api';

const TOKEN_KEY = '@saude_em_equipe:jwt';
const API_URL_KEY = '@saude_em_equipe:api_url';

interface AuthContextValue {
  user: AuthProfissional | null;
  token: string | null;
  isRestoring: boolean;
  precisaAceitarTermo: boolean;
  apiBaseUrl: string;
  sessionMessage: string | null;
  setApiBaseUrl: (url: string) => Promise<void>;
  login: (cpfOuMatricula: string, senha: string) => Promise<void>;
  acceptTerm: () => Promise<void>;
  logout: (reason?: string) => Promise<void>;
  clearSessionMessage: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthProfissional | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [precisaAceitarTermo, setPrecisaAceitarTermo] = useState(false);
  const [apiBaseUrl, setApiBaseUrlState] = useState(DEFAULT_API_BASE_URL);
  const [isRestoring, setIsRestoring] = useState(true);
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);

  const clearLocalSession = useCallback(async (reason?: string) => {
    apiConfig.setToken(null);
    setToken(null);
    setUser(null);
    setPrecisaAceitarTermo(false);
    if (reason) {
      setSessionMessage(reason);
    }
    try {
      await AsyncStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignora erro de storage
    }
  }, []);

  useEffect(() => {
    apiConfig.setUnauthorizedHandler((reason) => {
      void clearLocalSession(
        reason || 'Sessão expirada (30 min) ou acesso revogado. Entre novamente.'
      );
    });
    return () => apiConfig.setUnauthorizedHandler(null);
  }, [clearLocalSession]);

  useEffect(() => {
    let mounted = true;
    async function restore() {
      try {
        const savedUrl = await AsyncStorage.getItem(API_URL_KEY);
        if (savedUrl) {
          apiConfig.setBaseUrl(savedUrl);
          if (mounted) setApiBaseUrlState(savedUrl);
        }

        const savedToken = await AsyncStorage.getItem(TOKEN_KEY);
        if (savedToken) {
          apiConfig.setToken(savedToken);
          const me = await apiClient.getMe();
          if (mounted) {
            setToken(savedToken);
            setUser(me);
            setPrecisaAceitarTermo(me.precisa_aceitar_termo);
          }
        }
      } catch {
        await clearLocalSession();
      } finally {
        if (mounted) setIsRestoring(false);
      }
    }
    void restore();
    return () => {
      mounted = false;
    };
  }, [clearLocalSession]);

  const setApiBaseUrl = useCallback(async (url: string) => {
    const clean = url.trim().replace(/\/+$/, '') || DEFAULT_API_BASE_URL;
    apiConfig.setBaseUrl(clean);
    setApiBaseUrlState(clean);
    try {
      await AsyncStorage.setItem(API_URL_KEY, clean);
    } catch {
      // Ignora erro de storage
    }
  }, []);

  const login = useCallback(async (cpfOuMatricula: string, senha: string) => {
    setSessionMessage(null);
    const response = await apiClient.login(cpfOuMatricula, senha);
    apiConfig.setToken(response.token);
    setToken(response.token);
    setUser(response.profissional);
    setPrecisaAceitarTermo(response.precisa_aceitar_termo);
    try {
      await AsyncStorage.setItem(TOKEN_KEY, response.token);
    } catch {
      // Ignora erro de storage
    }
  }, []);

  const acceptTerm = useCallback(async () => {
    const res = await apiClient.acceptTerm();
    setPrecisaAceitarTermo(false);
    setUser((prev) =>
      prev ? { ...prev, aceitou_termo_em: res.aceitou_termo_em } : prev
    );
  }, []);

  const logout = useCallback(
    async (reason?: string) => {
      try {
        if (token) {
          await apiClient.logout();
        }
      } catch {
        // Mesmo se a API estiver offline, encerra sessão local imediatamente
      }
      await clearLocalSession(reason);
    },
    [token, clearLocalSession]
  );

  const clearSessionMessage = useCallback(() => setSessionMessage(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isRestoring,
      precisaAceitarTermo,
      apiBaseUrl,
      sessionMessage,
      setApiBaseUrl,
      login,
      acceptTerm,
      logout,
      clearSessionMessage,
    }),
    [
      user,
      token,
      isRestoring,
      precisaAceitarTermo,
      apiBaseUrl,
      sessionMessage,
      setApiBaseUrl,
      login,
      acceptTerm,
      logout,
      clearSessionMessage,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return ctx;
}
