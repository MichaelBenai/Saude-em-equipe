export type HealthGroupId =
  | 'gestantes'
  | 'cronicos'
  | 'visitas_acs'
  | 'criancas'
  | 'idosos'
  | 'acamados';

export type PriorityLevel = 'urgente' | 'atencao' | 'programado' | 'rotina';

export type ReminderStatus = 'pendente' | 'concluido';

export type ReminderCategory =
  | 'pre_natal'
  | 'visita_domiciliar'
  | 'vacinacao'
  | 'cronicos';

export type DemandStatus = 'recebida' | 'em_andamento' | 'resolvida';

export type DemandCategory =
  | 'puerpera'
  | 'hipertenso'
  | 'vacinacao'
  | 'visita'
  | 'outros';

export interface HealthGroupMeta {
  id: HealthGroupId;
  title: string;
  subtitleSuffix: string;
  /** Contagem base da UBS (somada aos registros detalhados adicionados) */
  baseCountOffset: number;
  iconName: string;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  groupId: HealthGroupId;
  microarea: string;
  acsName: string;
  conditionSummary: string;
  lastVisit: string;
  priority: PriorityLevel;
  notes?: string;
}

export interface Reminder {
  id: string;
  title: string;
  category: ReminderCategory;
  patientLabel: string;
  dateTimeLabel: string;
  advanceNotice: string;
  priority: 'urgente' | 'atencao' | 'programado';
  status: ReminderStatus;
  createdAt: string;
}

export interface AcsDemand {
  id: string;
  category: DemandCategory;
  title: string;
  patientName: string;
  microarea: string;
  acsName: string;
  description: string;
  priority: 'urgente' | 'atencao' | 'rotina';
  status: DemandStatus;
  createdLabel: string;
  nurseFeedback?: string;
}

export interface Appointment {
  id: string;
  title: string;
  patientName: string;
  type: 'consulta' | 'visita' | 'vacinacao' | 'reuniao';
  dayLabel: 'Hoje' | 'Amanhã' | 'Próximos dias';
  time: string;
  professional: string;
  location: string;
  completed: boolean;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  microarea: string;
  status: 'online' | 'em_visita' | 'em_atendimento';
  phone: string;
}

export interface TeamNotice {
  id: string;
  author: string;
  role: string;
  message: string;
  timeLabel: string;
}

export interface UbsProfile {
  unitName: string;
  professionalTitle: string;
  professionalName: string;
  municipality: string;
  totalRegisteredPatients: number;
}

export interface AppDatabase {
  profile: UbsProfile;
  patients: Patient[];
  reminders: Reminder[];
  demands: AcsDemand[];
  appointments: Appointment[];
  teamMembers: TeamMember[];
  teamNotices: TeamNotice[];
}
