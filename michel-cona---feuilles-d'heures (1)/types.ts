
export enum Role {
  ADMIN = 'ADMIN',
  WORKER = 'WORKER'
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  qualification: string;
  role: Role;
  isActive: boolean;
}

export type EntryStatus = 'WORK' | 'ABS' | 'VAC';

export interface TimesheetEntry {
  day: number;
  hours: number;
  site: string;
  status?: EntryStatus;
}

export interface DailyRecord {
  day: number;
  active: boolean;
}

export enum TimesheetStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  APPROVED = 'APPROVED'
}

export interface Timesheet {
  id: string;
  userId: string;
  month: string;
  status: TimesheetStatus;
  entries: TimesheetEntry[];
  paniers: DailyRecord[];
  deplacementsDaily: DailyRecord[]; // Nouveau: Suivi journalier des déplacements
  deplacements: number; // Ancien champ conservé pour compatibilité ou total
  fraisDivers: number;
  heuresRTT: number;
  joursFeries: number;
}

export interface AppState {
  currentUser: User | null;
  users: User[];
  timesheets: Timesheet[];
}
