import AsyncStorage from '@react-native-async-storage/async-storage';
import { INITIAL_DATABASE } from '../data/seedData';
import { AppDatabase } from '../types/models';

const STORAGE_KEY = '@saude_em_equipe:database:v1';

/**
 * Camada de persistência local (AsyncStorage).
 * Mantida isolada para facilitar futura migração para backend (ex.: Supabase / API REST)
 * sem alterar os componentes de tela.
 */
export const storageService = {
  async loadDatabase(): Promise<AppDatabase> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (!raw) {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DATABASE));
        return INITIAL_DATABASE;
      }
      const parsed = JSON.parse(raw) as Partial<AppDatabase>;
      return {
        ...INITIAL_DATABASE,
        ...parsed,
        profile: {
          ...INITIAL_DATABASE.profile,
          ...(parsed.profile ?? {}),
        },
      };
    } catch {
      return INITIAL_DATABASE;
    }
  },

  async saveDatabase(db: AppDatabase): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Falha silenciosa para não interromper o uso em ambientes sem storage
    }
  },

  async resetDatabase(): Promise<AppDatabase> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DATABASE));
    } catch {
      // Ignora erro de storage
    }
    return INITIAL_DATABASE;
  },
};
