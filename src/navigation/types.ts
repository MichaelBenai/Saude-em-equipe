import { NavigatorScreenParams } from '@react-navigation/native';

export type OperationalTabParamList = {
  InicioTab: undefined;
  DemandasTab: undefined;
  PacientesTab: undefined;
  AgendaTab: undefined;
  MaisTab: undefined;
};

export type GestorTabParamList = {
  InicioTab: undefined;
  ProfissionaisTab: undefined;
  RelatoriosTab: undefined;
  MaisTab: undefined;
};

export type RootStackParamList = {
  OperationalTabs: NavigatorScreenParams<OperationalTabParamList>;
  GestorTabs: NavigatorScreenParams<GestorTabParamList>;
};
