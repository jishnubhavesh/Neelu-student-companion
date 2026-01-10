
export interface UserProfile {
  id: string;
  name: string;
  dob: string;
  aiName: string;
  onboarded: boolean;
  profilePic?: string | null;
}

export interface FileItem {
  id: string;
  name: string;
  type: 'file' | 'folder';
  children?: FileItem[];
  content?: string;
}

export interface ScheduleItem {
  id: string;
  title: string;
  time: string; // HH:mm format
  sector: AppSector;
  completed: boolean;
  repeat: boolean;
  category?: string; // e.g., 'Academic', 'Personal Growth'
  checkIn?: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  type?: 'text' | 'flowchart' | 'video';
  metadata?: any;
}

export interface DevLabState {
  code: string;
  language: string;
  output: string;
  isCompiling: boolean;
}

export interface LogicToCodeState {
  image: string | null;
  generatedCode: string;
  selectedLanguage: string;
  isProcessing: boolean;
}

export enum AppSector {
  Wellness = 'WELLNESS',
  Workspace = 'WORKSPACE',
  DevLab = 'DEVLAB',
  LogicToCode = 'LOGICTOCODE'
}
