import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { HEALTH_GROUPS, INITIAL_DATABASE } from '../data/seedData';
import { storageService } from '../services/storageService';
import {
  AcsDemand,
  AppDatabase,
  Appointment,
  DemandStatus,
  HealthGroupId,
  Patient,
  Reminder,
  TeamNotice,
} from '../types/models';

interface AppDataContextValue {
  db: AppDatabase;
  isLoading: boolean;
  pendingRemindersCount: number;
  receivedDemandsCount: number;
  totalPatientsCount: number;
  getGroupCount: (groupId: HealthGroupId) => number;
  addPatient: (patient: Omit<Patient, 'id'>) => void;
  addReminder: (reminder: Omit<Reminder, 'id' | 'createdAt' | 'status'>) => void;
  toggleReminderStatus: (id: string) => void;
  deleteReminder: (id: string) => void;
  addDemand: (demand: Omit<AcsDemand, 'id' | 'createdLabel' | 'status'>) => void;
  updateDemandStatus: (id: string, status: DemandStatus, nurseFeedback?: string) => void;
  addAppointment: (appointment: Omit<Appointment, 'id' | 'completed'>) => void;
  toggleAppointmentCompleted: (id: string) => void;
  addTeamNotice: (notice: Omit<TeamNotice, 'id' | 'timeLabel'>) => void;
  resetDemoData: () => Promise<void>;
}

const AppDataContext = createContext<AppDataContextValue | undefined>(undefined);

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<AppDatabase>(INITIAL_DATABASE);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    storageService.loadDatabase().then((loaded) => {
      if (mounted) {
        setDb(loaded);
        setIsLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const persistUpdate = useCallback((updater: (prev: AppDatabase) => AppDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      void storageService.saveDatabase(next);
      return next;
    });
  }, []);

  const addPatient = useCallback(
    (patient: Omit<Patient, 'id'>) => {
      const created: Patient = {
        ...patient,
        id: generateId('pat'),
      };
      persistUpdate((prev) => ({
        ...prev,
        patients: [created, ...prev.patients],
      }));
    },
    [persistUpdate]
  );

  const addReminder = useCallback(
    (reminder: Omit<Reminder, 'id' | 'createdAt' | 'status'>) => {
      const created: Reminder = {
        ...reminder,
        id: generateId('rem'),
        status: 'pendente',
        createdAt: new Date().toISOString(),
      };
      persistUpdate((prev) => ({
        ...prev,
        reminders: [created, ...prev.reminders],
      }));
    },
    [persistUpdate]
  );

  const toggleReminderStatus = useCallback(
    (id: string) => {
      persistUpdate((prev) => ({
        ...prev,
        reminders: prev.reminders.map((item) =>
          item.id === id
            ? {
                ...item,
                status: item.status === 'pendente' ? 'concluido' : 'pendente',
              }
            : item
        ),
      }));
    },
    [persistUpdate]
  );

  const deleteReminder = useCallback(
    (id: string) => {
      persistUpdate((prev) => ({
        ...prev,
        reminders: prev.reminders.filter((item) => item.id !== id),
      }));
    },
    [persistUpdate]
  );

  const addDemand = useCallback(
    (demand: Omit<AcsDemand, 'id' | 'createdLabel' | 'status'>) => {
      const created: AcsDemand = {
        ...demand,
        id: generateId('dem'),
        status: 'recebida',
        createdLabel: 'Agora mesmo',
      };
      persistUpdate((prev) => ({
        ...prev,
        demands: [created, ...prev.demands],
      }));
    },
    [persistUpdate]
  );

  const updateDemandStatus = useCallback(
    (id: string, status: DemandStatus, nurseFeedback?: string) => {
      persistUpdate((prev) => ({
        ...prev,
        demands: prev.demands.map((item) =>
          item.id === id
            ? {
                ...item,
                status,
                nurseFeedback:
                  nurseFeedback !== undefined ? nurseFeedback : item.nurseFeedback,
              }
            : item
        ),
      }));
    },
    [persistUpdate]
  );

  const addAppointment = useCallback(
    (appointment: Omit<Appointment, 'id' | 'completed'>) => {
      const created: Appointment = {
        ...appointment,
        id: generateId('apt'),
        completed: false,
      };
      persistUpdate((prev) => ({
        ...prev,
        appointments: [created, ...prev.appointments],
      }));
    },
    [persistUpdate]
  );

  const toggleAppointmentCompleted = useCallback(
    (id: string) => {
      persistUpdate((prev) => ({
        ...prev,
        appointments: prev.appointments.map((item) =>
          item.id === id ? { ...item, completed: !item.completed } : item
        ),
      }));
    },
    [persistUpdate]
  );

  const addTeamNotice = useCallback(
    (notice: Omit<TeamNotice, 'id' | 'timeLabel'>) => {
      const created: TeamNotice = {
        ...notice,
        id: generateId('not'),
        timeLabel: 'Agora mesmo',
      };
      persistUpdate((prev) => ({
        ...prev,
        teamNotices: [created, ...prev.teamNotices],
      }));
    },
    [persistUpdate]
  );

  const resetDemoData = useCallback(async () => {
    const fresh = await storageService.resetDatabase();
    setDb(fresh);
  }, []);

  const getGroupCount = useCallback(
    (groupId: HealthGroupId) => {
      const meta = HEALTH_GROUPS.find((g) => g.id === groupId);
      const countInGroup = db.patients.filter((p) => p.groupId === groupId).length;
      return (meta?.baseCountOffset ?? 0) + countInGroup;
    },
    [db.patients]
  );

  const pendingRemindersCount = useMemo(
    () => db.reminders.filter((r) => r.status === 'pendente').length,
    [db.reminders]
  );

  const receivedDemandsCount = useMemo(
    () => db.demands.filter((d) => d.status === 'recebida').length,
    [db.demands]
  );

  const totalPatientsCount = useMemo(
    () =>
      HEALTH_GROUPS.reduce((acc, group) => {
        const groupPatients = db.patients.filter((p) => p.groupId === group.id).length;
        return acc + group.baseCountOffset + groupPatients;
      }, 0),
    [db.patients]
  );

  const value = useMemo<AppDataContextValue>(
    () => ({
      db,
      isLoading,
      pendingRemindersCount,
      receivedDemandsCount,
      totalPatientsCount,
      getGroupCount,
      addPatient,
      addReminder,
      toggleReminderStatus,
      deleteReminder,
      addDemand,
      updateDemandStatus,
      addAppointment,
      toggleAppointmentCompleted,
      addTeamNotice,
      resetDemoData,
    }),
    [
      db,
      isLoading,
      pendingRemindersCount,
      receivedDemandsCount,
      totalPatientsCount,
      getGroupCount,
      addPatient,
      addReminder,
      toggleReminderStatus,
      deleteReminder,
      addDemand,
      updateDemandStatus,
      addAppointment,
      toggleAppointmentCompleted,
      addTeamNotice,
      resetDemoData,
    ]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
};

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData deve ser usado dentro de AppDataProvider');
  }
  return ctx;
}
