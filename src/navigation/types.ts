import { NavigatorScreenParams } from '@react-navigation/native';
import { HealthGroupId } from '../types/models';

export type MainTabParamList = {
  InicioTab: undefined;
  PacientesTab: undefined;
  AgendaTab: undefined;
  MaisTab: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  Reminders: undefined;
  Demands: undefined;
  GroupPatients: { groupId: HealthGroupId };
  Reports: undefined;
  Team: undefined;
};
