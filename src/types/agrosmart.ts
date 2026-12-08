export type PlantCategory =
  | 'All'
  | 'Vegetable'
  | 'Herb'
  | 'Flowering'
  | 'Indoor Foliage'
  | 'Medicinal'
  | 'Succulent';

export interface PlantProfile {
  id: string;
  name: string;
  scientific: string;
  category: Exclude<PlantCategory, 'All'>;
  moisture: [number, number];
  temp: [number, number];
  humidity: [number, number];
  lux: [number, number];
  ph: [number, number];
  ec: [number, number];
  fact: string;
  imageUrl?: string;
}

export type TranslationMap = Record<string, string>;

export interface SensorReadings {
  moisture: number;
  temp: number;
  humidity: number;
  lux: number;
  ph: number;
  ec: number;
}

export interface LanguageOption {
  code: string;
  name: string;
  native: string;
  welcome: string;
  monitoring: string;
  normal: string;
  attention: string;
}

export type WaterSourceKey = 'Rainwater' | 'Municipal' | 'Borewell';

export interface TerminalLogEntry {
  id: string;
  time: string;
  dir: 'RX' | 'TX' | 'SYS' | 'ERR';
  text: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  isError?: boolean;
}

export interface DiagnosticItem {
  key: keyof SensorReadings;
  label: string;
  value: string;
  target: string;
  low: boolean;
  high: boolean;
  ok: boolean;
  advice: string;
}

export type SensorCategory = 'All' | 'Soil' | 'Climate' | 'Light' | 'Water Chemistry' | 'Actuator' | 'Prototyping';

export interface SensorHardwareItem {
  id: string;
  name: string;
  model: string;
  category: Exclude<SensorCategory, 'All'>;
  parameter: string;
  pin: string;
  priceInr: number;
  imageUrl: string;
  amazonUrl: string;
  description: string;
}

export interface BotanicalSuggestion {
  scientific: string;
  category: Exclude<PlantCategory, 'All'>;
  fact: string;
  moisture?: [number, number];
  temp?: [number, number];
  humidity?: [number, number];
  lux?: [number, number];
  ph?: [number, number];
  ec?: [number, number];
}

export interface AuthUser {
  id: string;
  name: string;
  phone: string;
  profileImage?: string | null;
  preferredLang?: string;
}

export type ReportPeriod = '24h' | '7d' | 'monthly' | 'yearly';

export interface ReportSummaryPoint {
  label: string;
  health: number;
  moisture: number;
}

export interface SavedHealthReport {
  id: string;
  title: string;
  plantName: string;
  scientific: string;
  period: ReportPeriod;
  healthScore: number;
  grade: string;
  sensors: SensorReadings;
  factorScores: {
    moisture: number;
    lux: number;
    temp: number;
    humidity: number;
    ph: number;
  };
  litersSaved: number;
  createdAt: string;
  chartPoints: ReportSummaryPoint[];
}

export interface AgroCardTransaction {
  id: string;
  monthKey: string;
  dateKey: string;
  type: 'enrollment' | 'growth';
  amount: number;
  plantId: string;
  plantName: string;
  createdAt: string;
}

export interface AgroCardMonthlySummary {
  monthKey: string;
  agroCardEarned: number;
  plantsEnrolledCount: number;
  growthDaysLogged: number;
  peakLimit: number;
}

export interface EnrolledPlantRecord {
  id: string;
  plant: PlantProfile;
  enrolledAt: string;
  enrolledMonth: string;
  creditedGrowthDays: string[];
}

export interface AgroCardState {
  monthKey: string;
  todayKey: string;
  monthlyAgroCard: number;
  lifetimeAgroCard: number;
  monthlyPlantsAdded: number;
  totalEnrolledPlants: number;
  plantLimit: number;
  limitUnlocked: boolean;
  agroCardToUnlock: number;
  enrolledPlants: EnrolledPlantRecord[];
  ledger: AgroCardTransaction[];
  monthlyArchive: AgroCardMonthlySummary[];
}

export interface MobileDeviceInfo {
  id: string;
  name: string;
  isMain: boolean;
  createdAt: string;
  lastActiveAt: string;
  activeSession: boolean;
}

export interface AuthSessionState {
  token: string;
  user: AuthUser;
  currentDevice: MobileDeviceInfo;
  devices: MobileDeviceInfo[];
}

export interface BleGattCharacteristicProperties {
  broadcast?: boolean;
  read?: boolean;
  writeWithoutResponse?: boolean;
  write?: boolean;
  notify?: boolean;
  indicate?: boolean;
}

export interface BleGattCharacteristic {
  uuid: string;
  properties?: BleGattCharacteristicProperties;
  startNotifications: () => Promise<BleGattCharacteristic>;
  stopNotifications?: () => Promise<BleGattCharacteristic>;
  writeValue: (value: BufferSource) => Promise<void>;
  writeValueWithResponse?: (value: BufferSource) => Promise<void>;
  writeValueWithoutResponse?: (value: BufferSource) => Promise<void>;
  addEventListener: (
    type: string,
    listener: (event: Event & { target: { value: DataView } }) => void
  ) => void;
}

export interface BleGattService {
  uuid: string;
  getCharacteristic: (uuid: string) => Promise<BleGattCharacteristic>;
  getCharacteristics?: () => Promise<BleGattCharacteristic[]>;
}

export interface BleGattServer {
  connected: boolean;
  connect: () => Promise<BleGattServer>;
  disconnect: () => void;
  getPrimaryService: (uuid: string) => Promise<BleGattService>;
  getPrimaryServices?: () => Promise<BleGattService[]>;
}

export interface BleDevice {
  id?: string;
  name?: string;
  gatt?: BleGattServer;
  addEventListener: (type: string, listener: () => void) => void;
}

export interface WebBluetoothNavigator extends Navigator {
  bluetooth?: {
    requestDevice: (options: {
      acceptAllDevices?: boolean;
      filters?: Array<{ namePrefix?: string; services?: string[] }>;
      optionalServices?: string[];
    }) => Promise<BleDevice>;
  };
}

export interface WebSerialPort {
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  getInfo?: () => { usbVendorId?: number; usbProductId?: number };
}

export interface WebSerialNavigator extends Navigator {
  serial?: {
    requestPort: (options?: { filters?: Array<{ usbVendorId?: number; usbProductId?: number }> }) => Promise<WebSerialPort>;
  };
}

export interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
}

export interface SpeechWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

export interface PlantNotificationItem {
  id: string;
  dedupKey?: string;
  plantId: string;
  plantName: string;
  metricKey: keyof SensorReadings | 'reservoir' | 'pump' | 'bt';
  severity: 'warning' | 'critical' | 'info';
  title: string;
  message: string;
  time: string;
  createdAt: number;
  read: boolean;
  actionType?: 'pump_on' | 'open_irrigation' | 'open_detector' | 'refill_tank';
}

export type PlantActionCategory =
  | 'monitoring'
  | 'enrollment'
  | 'growth'
  | 'irrigation'
  | 'detector'
  | 'report'
  | 'bluetooth';

export interface PlantActionEntry {
  id: string;
  plantId: string;
  plantName: string;
  category: PlantActionCategory;
  title: string;
  detail: string;
  time: string;
  timestamp: number;
}
