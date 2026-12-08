import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Sprout,
  LayoutDashboard,
  Leaf,
  Activity,
  Droplets,
  Terminal,
  FileBarChart2,
  Bot,
  GraduationCap,
  Info,
  Bluetooth,
  BluetoothConnected,
  BluetoothOff,
  Sun,
  Moon,
  Cpu,
  Menu,
  X,
  Search,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  Zap,
  Globe,
  Thermometer,
  Wind,
  FlaskConical,
  Check,
  Smartphone,
  Users,
  User,
  ShoppingBag,
  Loader2,
  Coins,
  Sparkles,
  Award,
  Bell,
  BellRing,
  Power,
  Square,
  ExternalLink,
  LogIn,
} from 'lucide-react';
import {
  INITIAL_PLANTS,
  LANGUAGES,
  PLANT_CATEGORIES,
  formatTime,
  getGrade,
  scoreParameter,
  shuffleTeamMembers,
} from './data/agrosmart';
import {
  EN_UI_STRINGS,
  PRELOADED_TRANSLATIONS,
  formatUiString,
  type UiTranslationKey,
} from './data/translations';
import type {
  AgroCardState,
  AuthSessionState,
  BleDevice,
  BleGattCharacteristic,
  BleGattServer,
  BleGattService,
  DiagnosticItem,
  EnrolledPlantRecord,
  PlantActionCategory,
  PlantActionEntry,
  PlantCategory,
  PlantNotificationItem,
  PlantProfile,
  SavedHealthReport,
  SensorReadings,
  TerminalLogEntry,
  TranslationMap,
  WaterSourceKey,
  WebBluetoothNavigator,
  WebSerialNavigator,
  WebSerialPort,
} from './types/agrosmart';
import { AppLogo } from './components/AppLogo';
import { ProfileView } from './components/ProfileView';
import { RecentPlantActionsCard } from './components/RecentPlantActionsCard';
import {
  NotificationsView,
  SharedBtTerminalStrip,
  type BrowserNotifPermission,
} from './components/NotificationsView';
import { createReportSnapshotPayload } from './utils/pdfReport';
import { apiFetchJson } from './utils/apiClient';
import {
  AuthStartingPage,
  PhoneManagementView,
  PostLoginSetupScreen,
  WelcomeTransitionScreen,
} from './components/AuthAndPhoneViews';
import { StudentSimulationLabView } from './components/SimulationView';
import { SensorsCatalogView } from './components/SensorsCatalogView';
import { AddCustomPlantModal, HardwareWiringModal } from './components/WiringAndPlantModals';
import {
  AboutProjectView,
  BluetoothTerminalView,
  type BtLineEnding,
  HealthReportView,
  IrrigationView,
  LearnToGrowView,
  PlantCareAssistantView,
  StudentInnovatorsView,
} from './components/SecondaryViews';

type NavTabId =
  | 'dashboard'
  | 'notifications'
  | 'plants'
  | 'detector'
  | 'simulation'
  | 'irrigation'
  | 'terminal'
  | 'sensors'
  | 'report'
  | 'assistant'
  | 'learn'
  | 'innovators'
  | 'profile'
  | 'phones'
  | 'about';

function getOrCreateHardwareDeviceId(): string {
  const key = 'agrosmart_hw_device_id';
  try {
    const existing = window.localStorage.getItem(key);
    if (existing && existing.trim().length >= 8) {
      return existing;
    }
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `dev-${crypto.randomUUID()}`
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(key, generated);
    return generated;
  } catch {
    return `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

const NORDIC_UART_SERVICE = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
const NORDIC_UART_TX = '6e400002-b5a3-f393-e0a9-e50e24dcca9e';
const NORDIC_UART_RX = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';
const HM10_SERVICE = '0000ffe0-0000-1000-8000-00805f9b34fb';
const HM10_CHAR = '0000ffe1-0000-1000-8000-00805f9b34fb';
const HM10_CHAR_ALT = '0000ffe2-0000-1000-8000-00805f9b34fb';
const FFF0_UART_SERVICE = '0000fff0-0000-1000-8000-00805f9b34fb';
const FFF1_NOTIFY = '0000fff1-0000-1000-8000-00805f9b34fb';
const FFF2_WRITE = '0000fff2-0000-1000-8000-00805f9b34fb';
const ESP32_ARDUINO_SERVICE = '4fafc201-1fb5-459e-8fcc-c5c9c331914b';
const ESP32_ARDUINO_CHAR = 'beb5483e-36e1-4688-b7f5-ea07361b26a8';
const BLUNO_SERVICE = '0000dfb0-0000-1000-8000-00805f9b34fb';
const BLUNO_CHAR = '0000dfb1-0000-1000-8000-00805f9b34fb';
const MICROCHIP_UART_SERVICE = '49535343-fe7d-4ae5-8fa9-9fafd205e455';
const MICROCHIP_UART_TX = '49535343-8841-43f4-a8d4-ecbe34729bb3';
const MICROCHIP_UART_RX = '49535343-1e4d-4bd9-ba61-23c647249616';

const ALL_BLE_OPTIONAL_SERVICES = [
  NORDIC_UART_SERVICE,
  HM10_SERVICE,
  FFF0_UART_SERVICE,
  ESP32_ARDUINO_SERVICE,
  BLUNO_SERVICE,
  MICROCHIP_UART_SERVICE,
  '0000180a-0000-1000-8000-00805f9b34fb',
  '0000180f-0000-1000-8000-00805f9b34fb',
];

const KNOWN_BLE_UART_PROFILES = [
  { service: NORDIC_UART_SERVICE, rx: NORDIC_UART_RX, tx: NORDIC_UART_TX },
  { service: HM10_SERVICE, rx: HM10_CHAR, tx: HM10_CHAR },
  { service: HM10_SERVICE, rx: HM10_CHAR, tx: HM10_CHAR_ALT },
  { service: FFF0_UART_SERVICE, rx: FFF1_NOTIFY, tx: FFF2_WRITE },
  { service: ESP32_ARDUINO_SERVICE, rx: ESP32_ARDUINO_CHAR, tx: ESP32_ARDUINO_CHAR },
  { service: BLUNO_SERVICE, rx: BLUNO_CHAR, tx: BLUNO_CHAR },
  { service: MICROCHIP_UART_SERVICE, rx: MICROCHIP_UART_RX, tx: MICROCHIP_UART_TX },
];

const SKIP_STANDARD_BLE_SERVICES = new Set([
  '00001800-0000-1000-8000-00805f9b34fb',
  '00001801-0000-1000-8000-00805f9b34fb',
  '0000180a-0000-1000-8000-00805f9b34fb',
  '0000180f-0000-1000-8000-00805f9b34fb',
]);

async function writeBleCharacteristicBytes(
  char: BleGattCharacteristic,
  payload: Uint8Array
): Promise<void> {
  // Chunk at 20 bytes to stay compatible with default BLE 4.0/4.2 ATT MTU
  const chunkSize = 20;
  for (let offset = 0; offset < payload.length; offset += chunkSize) {
    const slice = payload.slice(offset, offset + chunkSize);
    const props = char.properties;
    if (props?.writeWithoutResponse && !props?.write && char.writeValueWithoutResponse) {
      await char.writeValueWithoutResponse(slice);
    } else if (props?.write && char.writeValueWithResponse) {
      await char.writeValueWithResponse(slice);
    } else if (char.writeValueWithoutResponse && props?.writeWithoutResponse) {
      await char.writeValueWithoutResponse(slice);
    } else if (char.writeValueWithResponse) {
      await char.writeValueWithResponse(slice);
    } else {
      await char.writeValue(slice);
    }
  }
}

async function resolveBleUartCharacteristics(server: BleGattServer): Promise<{
  rxChar: BleGattCharacteristic | null;
  txChar: BleGattCharacteristic | null;
}> {
  // 1. Dynamic service & characteristic discovery across all exposed services
  if (typeof server.getPrimaryServices === 'function') {
    try {
      const services: BleGattService[] = await server.getPrimaryServices();
      const orderedServices = [...services].sort((a, b) => {
        const aIdx = KNOWN_BLE_UART_PROFILES.findIndex((p) => p.service === a.uuid.toLowerCase());
        const bIdx = KNOWN_BLE_UART_PROFILES.findIndex((p) => p.service === b.uuid.toLowerCase());
        const scoreA = aIdx === -1 ? 999 : aIdx;
        const scoreB = bIdx === -1 ? 999 : bIdx;
        return scoreA - scoreB;
      });

      let fallbackRx: BleGattCharacteristic | null = null;
      let fallbackTx: BleGattCharacteristic | null = null;

      for (const svc of orderedServices) {
        const svcUuid = svc.uuid.toLowerCase();
        if (SKIP_STANDARD_BLE_SERVICES.has(svcUuid)) continue;
        if (typeof svc.getCharacteristics !== 'function') continue;

        let chars: BleGattCharacteristic[] = [];
        try {
          chars = await svc.getCharacteristics();
        } catch {
          continue;
        }

        const profile = KNOWN_BLE_UART_PROFILES.find((p) => p.service === svcUuid);
        const exactRx = profile
          ? chars.find((c) => c.uuid.toLowerCase() === profile.rx && (c.properties?.notify || c.properties?.indicate))
          : undefined;
        const exactTx = profile
          ? chars.find((c) => c.uuid.toLowerCase() === profile.tx && (c.properties?.write || c.properties?.writeWithoutResponse))
          : undefined;

        const notifyChar =
          exactRx ||
          chars.find((c) => Boolean(c.properties?.notify || c.properties?.indicate));
        const writeChar =
          exactTx ||
          chars.find((c) => Boolean(c.properties?.writeWithoutResponse || c.properties?.write));

        if (notifyChar && writeChar) {
          return { rxChar: notifyChar, txChar: writeChar };
        }
        if (notifyChar && !fallbackRx) fallbackRx = notifyChar;
        if (writeChar && !fallbackTx) fallbackTx = writeChar;
      }

      if (fallbackRx || fallbackTx) {
        return { rxChar: fallbackRx, txChar: fallbackTx };
      }
    } catch {
      // Fall back to direct known UUID probes
    }
  }

  // 2. Direct known UUID probes
  for (const profile of KNOWN_BLE_UART_PROFILES) {
    try {
      const svc = await server.getPrimaryService(profile.service);
      let rxChar: BleGattCharacteristic | null = null;
      let txChar: BleGattCharacteristic | null = null;
      try {
        rxChar = await svc.getCharacteristic(profile.rx);
      } catch {
        rxChar = null;
      }
      try {
        txChar = profile.tx === profile.rx ? rxChar : await svc.getCharacteristic(profile.tx);
      } catch {
        txChar = rxChar;
      }
      if (rxChar || txChar) {
        return { rxChar, txChar };
      }
    } catch {
      // Try next profile
    }
  }

  return { rxChar: null, txChar: null };
}

function formatBluetoothFailure(err: unknown, mode: 'ble' | 'serial'): {
  message: string;
  isIframeBlocked: boolean;
} {
  const inIframe = typeof window !== 'undefined' && window.self !== window.top;
  const rawName = err instanceof Error ? err.name : '';
  const rawMsg = err instanceof Error ? err.message : String(err || 'Unknown error');
  const lower = rawMsg.toLowerCase();

  if (
    rawName === 'SecurityError' ||
    lower.includes('permissions policy') ||
    lower.includes('disallowed') ||
    lower.includes('access to the feature')
  ) {
    return {
      isIframeBlocked: inIframe,
      message: inIframe
        ? `Browser blocked ${mode === 'ble' ? 'Bluetooth' : 'Serial'} inside this embedded preview iframe. Open the app in a standalone Chrome or Edge tab to connect hardware.`
        : `Browser security policy blocked ${mode === 'ble' ? 'Bluetooth' : 'Serial'}. Make sure you are on HTTPS or localhost in Chrome/Edge.`,
    };
  }

  if (rawName === 'NotFoundError') {
    if (mode === 'ble') {
      return {
        isIframeBlocked: false,
        message:
          'No BLE device selected. Reminder: Classic HC-05 / HC-06 modules will NOT show in BLE scan — pair them in system Bluetooth settings first and click "Connect HC-05 / USB Serial".',
      };
    }
    return {
      isIframeBlocked: false,
      message: 'No serial COM port selected. Pair HC-05/HC-06 in Bluetooth settings or plug in ESP32/Arduino via USB and retry.',
    };
  }

  if (rawName === 'NotAllowedError') {
    return {
      isIframeBlocked: false,
      message: `${mode === 'ble' ? 'Bluetooth' : 'Serial'} permission was denied. Allow access in Chrome/Edge site settings and ensure Bluetooth is turned ON.`,
    };
  }

  if (rawName === 'NetworkError' || lower.includes('gatt') || lower.includes('failed to open serial port')) {
    return {
      isIframeBlocked: false,
      message:
        mode === 'ble'
          ? 'Could not complete BLE GATT connection. Keep ESP32/HM-10 close, ensure no other app (e.g. Serial Bluetooth Terminal) is currently connected to it, and press Reset on the board.'
          : 'Could not open COM port. Close Arduino Serial Monitor or any other app using that port, then try again.',
    };
  }

  return {
    isIframeBlocked: inIframe && lower.includes('not available'),
    message: rawMsg,
  };
}

export default function App() {
  const [hardwareDeviceId] = useState<string>(getOrCreateHardwareDeviceId);
  const [hasRegisteredAccount, setHasRegisteredAccount] = useState(false);
  const [authSession, setAuthSession] = useState<AuthSessionState | null>(null);
  const [showLoginPage, setShowLoginPage] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('login') === '1' || window.location.hash === '#login';
  });
  const [pendingPostLoginSetup, setPendingPostLoginSetup] = useState(false);
  const [pendingWelcomeSplash, setPendingWelcomeSplash] = useState(false);
  const [userProfileImage, setUserProfileImage] = useState<string | null>(null);
  const [savedReports, setSavedReports] = useState<SavedHealthReport[]>([]);
  const [agroCardState, setAgroCardState] = useState<AgroCardState | null>(null);
  const [agroCardNotice, setAgroCardNotice] = useState('');
  const [agroCardError, setAgroCardError] = useState('');
  const [enrollingPlantId, setEnrollingPlantId] = useState<string | null>(null);
  const [loggingGrowthId, setLoggingGrowthId] = useState<string | null>(null);
  const [sessionNotice, setSessionNotice] = useState('');

  const loginUrl = useMemo(() => {
    if (typeof window === 'undefined') return '?login=1';
    return `${window.location.origin}${window.location.pathname}?login=1`;
  }, []);

  const openLoginPage = useCallback(() => {
    setShowLoginPage(true);
    if (typeof window !== 'undefined') {
      const nextUrl = `${window.location.pathname}?login=1`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, []);

  const closeLoginPage = useCallback(() => {
    setShowLoginPage(false);
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTabId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showWiringModal, setShowWiringModal] = useState(false);
  const [showAddPlantModal, setShowAddPlantModal] = useState(false);

  const [langCode, setLangCode] = useState('en-IN');
  const displayUser = useMemo(
    () =>
      authSession?.user ?? {
        id: 'guest',
        name: 'AGROSMART Grower',
        phone: 'Direct Access',
        profileImage: userProfileImage,
        preferredLang: langCode,
      },
    [authSession?.user, userProfileImage, langCode]
  );
  const [uiStrings, setUiStrings] = useState<Partial<TranslationMap>>({});
  const [translatingUi, setTranslatingUi] = useState(false);
  const activeLangRef = useRef('en-IN');
  const [appMode, setAppMode] = useState<'demo' | 'live'>('demo');

  const [plants, setPlants] = useState<PlantProfile[]>(INITIAL_PLANTS);
  const [shuffledStudents, setShuffledStudents] = useState<string[]>(() => shuffleTeamMembers());
  const [selectedPlantId, setSelectedPlantId] = useState('tomato');
  const [plantSearch, setPlantSearch] = useState('');
  const [plantCategory, setPlantCategory] = useState<PlantCategory>('All');

  const [sensors, setSensors] = useState<SensorReadings>({
    moisture: 64,
    temp: 24.2,
    humidity: 62,
    lux: 36558,
    ph: 6.5,
    ec: 1.8,
  });

  const [simSensors, setSimSensors] = useState<SensorReadings>({
    moisture: 64,
    temp: 24.2,
    humidity: 62,
    lux: 36558,
    ph: 6.5,
    ec: 1.8,
  });
  const [completedAdvice, setCompletedAdvice] = useState<Record<string, boolean>>({});

  const [irrigationMode, setIrrigationMode] = useState<'auto' | 'manual'>('auto');
  const [reservoirLiters, setReservoirLiters] = useState(164);
  const [waterSource, setWaterSource] = useState<WaterSourceKey>('Rainwater');
  const [pumpActive, setPumpActive] = useState(false);
  const [pulseSecondsLeft, setPulseSecondsLeft] = useState(0);
  const [litersSaved, setLitersSaved] = useState(42.5);

  const [btStatus, setBtStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const [btTransport, setBtTransport] = useState<'none' | 'ble' | 'serial'>('none');
  const [btDeviceName, setBtDeviceName] = useState('');
  const [btError, setBtError] = useState<{ message: string; isIframeBlocked?: boolean } | null>(null);
  const [serialBaudRate, setSerialBaudRate] = useState<number>(9600);
  const [btLineEnding, setBtLineEnding] = useState<BtLineEnding>('CRLF');
  const [localEcho, setLocalEcho] = useState<boolean>(true);
  const [terminalLogs, setTerminalLogs] = useState<TerminalLogEntry[]>([
    { id: 'sys-init', time: formatTime(), dir: 'SYS', text: 'AGROSMART V2.5 BLE UART & Serial Terminal Ready.' },
    { id: 'rx-init', time: formatTime(), dir: 'RX', text: 'MOIST:64,TEMP:24.2,HUM:62,LUX:36558,PH:6.5,EC:1.8' },
  ]);

  const [notifications, setNotifications] = useState<PlantNotificationItem[]>([]);
  const [notifPermission, setNotifPermission] = useState<BrowserNotifPermission>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return window.Notification.permission;
  });
  const [notifBannerDismissed, setNotifBannerDismissed] = useState(false);
  const [recentPlantActions, setRecentPlantActions] = useState<PlantActionEntry[]>([]);

  const bleDeviceRef = useRef<BleDevice | null>(null);
  const bleWriteCharRef = useRef<BleGattCharacteristic | null>(null);
  const serialPortRef = useRef<WebSerialPort | null>(null);
  const serialReaderRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const serialWriterRef = useRef<WritableStreamDefaultWriter<Uint8Array> | null>(null);
  const btTransportRef = useRef<'none' | 'ble' | 'serial'>('none');
  const rxBufferRef = useRef('');
  const rxFlushTimerRef = useRef<number | null>(null);
  const lastAlertEmitRef = useRef<Record<string, number>>({});
  const actionsUserIdRef = useRef<string | null>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const t = useCallback(
    (key: UiTranslationKey, vars?: Record<string, string | number>) => {
      const template = uiStrings[key] || EN_UI_STRINGS[key];
      return formatUiString(template, vars);
    },
    [uiStrings]
  );

  const translateCategory = useCallback(
    (cat: PlantCategory) => {
      switch (cat) {
        case 'All':
          return t('catAll');
        case 'Vegetable':
          return t('catVegetable');
        case 'Herb':
          return t('catHerb');
        case 'Flowering':
          return t('catFlowering');
        case 'Indoor Foliage':
          return t('catIndoorFoliage');
        case 'Medicinal':
          return t('catMedicinal');
        case 'Succulent':
          return t('catSucculent');
      }
    },
    [t]
  );

  const currentLang = useMemo(
    () => LANGUAGES.find((l) => l.code === langCode) || LANGUAGES[0],
    [langCode]
  );

  const activePlant = useMemo(
    () => plants.find((p) => p.id === selectedPlantId) || plants[0],
    [plants, selectedPlantId]
  );

  const handleSessionExpired = useCallback((reason?: string) => {
    setAuthSession(null);
    setPendingPostLoginSetup(false);
    setPendingWelcomeSplash(false);
    setSavedReports([]);
    setAgroCardState(null);
    setPlants(INITIAL_PLANTS);
    setHasRegisteredAccount(true);
    setSessionNotice(reason || 'This mobile session was ended or removed by your Main Mobile.');
  }, []);

  // Check if one-time registration has already been completed
  useEffect(() => {
    let active = true;
    apiFetchJson<{ hasRegisteredAccount?: boolean }>('/api/auth/status')
      .then((res) => {
        if (active && res.ok && typeof res.data?.hasRegisteredAccount === 'boolean') {
          setHasRegisteredAccount(res.data.hasRegisteredAccount);
        }
      })
      .catch(() => {
        // Ignore network errors during initial status check
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshDevices = useCallback(async () => {
    if (!authSession) return;
    const res = await apiFetchJson<{
      error?: string;
      user: AuthSessionState['user'];
      currentDevice: AuthSessionState['currentDevice'];
      devices: AuthSessionState['devices'];
    }>('/api/auth/me', {
      headers: { Authorization: `Bearer ${authSession.token}` },
    });
    if (res.status === 401) {
      handleSessionExpired(res.data?.error);
      return;
    }
    if (!res.ok) {
      throw new Error(res.data?.error || 'Failed to load connected devices.');
    }
    setAuthSession((prev) =>
      prev
        ? {
            ...prev,
            user: res.data.user,
            currentDevice: res.data.currentDevice,
            devices: res.data.devices,
          }
        : null
    );
  }, [authSession, handleSessionExpired]);

  const removeOtherDevice = useCallback(
    async (targetDeviceId: string) => {
      if (!authSession) return;
      const res = await apiFetchJson<{
        error?: string;
        devices: AuthSessionState['devices'];
      }>(`/api/devices/${encodeURIComponent(targetDeviceId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authSession.token}` },
      });
      if (res.status === 401) {
        handleSessionExpired(res.data?.error);
        return;
      }
      if (!res.ok) {
        throw new Error(res.data?.error || 'Unable to remove mobile.');
      }
      setAuthSession((prev) => (prev ? { ...prev, devices: res.data.devices } : null));
    },
    [authSession, handleSessionExpired]
  );

  const handleLogout = useCallback(async () => {
    if (!authSession) return;
    try {
      await apiFetchJson('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authSession.token}` },
      });
    } finally {
      setAuthSession(null);
      setPendingPostLoginSetup(false);
      setPendingWelcomeSplash(false);
      setSavedReports([]);
      setHasRegisteredAccount(true);
      setSessionNotice('Signed out from this mobile.');
    }
  }, [authSession]);

  const mergeEnrolledPlantsIntoCatalog = useCallback((enrolled: EnrolledPlantRecord[]) => {
    const initialIds = new Set(INITIAL_PLANTS.map((p) => p.id));
    const customList = enrolled
      .map((e) => e.plant)
      .filter((p) => !initialIds.has(p.id));
    setPlants([...customList, ...INITIAL_PLANTS]);
  }, []);

  const persistRecentActions = useCallback((userId: string | undefined, list: PlantActionEntry[]) => {
    if (!userId) return;
    try {
      window.localStorage.setItem(`agrosmart_recent_actions_v1_${userId}`, JSON.stringify(list));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const recordPlantAction = useCallback(
    (entry: {
      id?: string;
      plantId: string;
      plantName: string;
      category: PlantActionCategory;
      title: string;
      detail: string;
      timestamp?: number;
      time?: string;
    }) => {
      const ts = entry.timestamp ?? Date.now();
      const nextItem: PlantActionEntry = {
        id: entry.id ?? `act-${ts}-${Math.random().toString(36).slice(2, 7)}`,
        plantId: entry.plantId,
        plantName: entry.plantName,
        category: entry.category,
        title: entry.title,
        detail: entry.detail,
        time: entry.time ?? formatTime(new Date(ts)),
        timestamp: ts,
      };
      setRecentPlantActions((prev) => {
        if (entry.id && prev.some((item) => item.id === entry.id)) {
          return prev;
        }
        const updated = [nextItem, ...prev]
          .sort((a, b) => b.timestamp - a.timestamp)
          .slice(0, 50);
        persistRecentActions(actionsUserIdRef.current ?? undefined, updated);
        return updated;
      });
    },
    [persistRecentActions]
  );

  const clearRecentPlantActions = useCallback(() => {
    const userId = authSession?.user.id ?? 'guest';
    setRecentPlantActions([]);
    try {
      window.localStorage.setItem(`agrosmart_recent_actions_v1_${userId}`, JSON.stringify([]));
      window.localStorage.setItem(`agrosmart_recent_actions_cleared_${userId}`, String(Date.now()));
    } catch {
      // Ignore storage errors
    }
  }, [authSession?.user.id]);

  // Load saved PDF reports, recent plant actions & AgroCard state whenever session changes
  useEffect(() => {
    if (!authSession?.token) {
      actionsUserIdRef.current = 'guest';
      try {
        const guestPhoto = window.localStorage.getItem('agrosmart_guest_photo_v1');
        setUserProfileImage(guestPhoto || null);

        const guestReportsRaw = window.localStorage.getItem('agrosmart_guest_reports_v1');
        setSavedReports(guestReportsRaw ? (JSON.parse(guestReportsRaw) as SavedHealthReport[]) : []);

        const guestAgroRaw = window.localStorage.getItem('agrosmart_guest_agrocard_v1');
        if (guestAgroRaw) {
          const parsedAgro = JSON.parse(guestAgroRaw) as AgroCardState;
          setAgroCardState(parsedAgro);
          mergeEnrolledPlantsIntoCatalog(parsedAgro.enrolledPlants);
        } else {
          const now = new Date();
          const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
          setAgroCardState({
            monthKey: todayKey.slice(0, 7),
            todayKey,
            monthlyAgroCard: 0,
            lifetimeAgroCard: 0,
            monthlyPlantsAdded: 0,
            totalEnrolledPlants: 0,
            plantLimit: 20,
            limitUnlocked: false,
            agroCardToUnlock: 300,
            enrolledPlants: [],
            ledger: [],
            monthlyArchive: [],
          });
          setPlants(INITIAL_PLANTS);
        }

        const savedRaw = window.localStorage.getItem('agrosmart_recent_actions_v1_guest');
        setRecentPlantActions(savedRaw ? (JSON.parse(savedRaw) as PlantActionEntry[]) : []);
      } catch {
        setSavedReports([]);
        setAgroCardState(null);
        setPlants(INITIAL_PLANTS);
        setRecentPlantActions([]);
      }
      return;
    }
    const userId = authSession.user.id;
    actionsUserIdRef.current = userId;
    let clearedAt = 0;
    try {
      const clearedRaw = window.localStorage.getItem(`agrosmart_recent_actions_cleared_${userId}`);
      if (clearedRaw) clearedAt = Number(clearedRaw) || 0;
      const savedRaw = window.localStorage.getItem(`agrosmart_recent_actions_v1_${userId}`);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw) as unknown;
        if (Array.isArray(parsed)) {
          setRecentPlantActions(parsed as PlantActionEntry[]);
        }
      } else {
        setRecentPlantActions([]);
      }
    } catch {
      setRecentPlantActions([]);
    }

    let active = true;
    apiFetchJson<{ error?: string; reports?: SavedHealthReport[] }>('/api/reports', {
      headers: { Authorization: `Bearer ${authSession.token}` },
    })
      .then((res) => {
        if (res.status === 401) {
          if (active) handleSessionExpired(res.data?.error);
          return;
        }
        if (active && res.ok && Array.isArray(res.data?.reports)) {
          setSavedReports(res.data.reports);
        }
      })
      .catch(() => {
        // Ignore transient network errors when loading reports
      });

    apiFetchJson<{ error?: string; agroCard?: AgroCardState }>('/api/agrocard', {
      headers: { Authorization: `Bearer ${authSession.token}` },
    })
      .then((res) => {
        if (res.status === 401) {
          if (active) handleSessionExpired(res.data?.error);
          return;
        }
        if (active && res.ok && res.data?.agroCard) {
          const nextState = res.data.agroCard;
          setAgroCardState(nextState);
          mergeEnrolledPlantsIntoCatalog(nextState.enrolledPlants);
          if (Array.isArray(nextState.ledger) && nextState.ledger.length > 0) {
            setRecentPlantActions((prev) => {
              const existingIds = new Set(prev.map((a) => a.id));
              const seeded: PlantActionEntry[] = [];
              for (const tx of nextState.ledger) {
                const ledgerActionId = `ledger-${tx.id}`;
                const ts = Date.parse(tx.createdAt) || Date.now();
                if (ts <= clearedAt || existingIds.has(ledgerActionId)) continue;
                seeded.push({
                  id: ledgerActionId,
                  plantId: tx.plantId,
                  plantName: tx.plantName,
                  category: tx.type === 'enrollment' ? 'enrollment' : 'growth',
                  title:
                    tx.type === 'enrollment'
                      ? `Enrolled ${tx.plantName}`
                      : `Daily Growth Logged (${tx.plantName})`,
                  detail:
                    tx.type === 'enrollment'
                      ? `Enrolled plant in garden profile (+${tx.amount} AgroCard).`
                      : `Recorded daily plant growth (+${tx.amount} AgroCard).`,
                  time: formatTime(new Date(ts)),
                  timestamp: ts,
                });
              }
              if (seeded.length === 0) return prev;
              const merged = [...prev, ...seeded]
                .sort((a, b) => b.timestamp - a.timestamp)
                .slice(0, 50);
              persistRecentActions(userId, merged);
              return merged;
            });
          }
        }
      })
      .catch(() => {
        // Ignore transient network errors when loading AgroCard
      });

    return () => {
      active = false;
    };
  }, [authSession?.token, authSession?.user.id, handleSessionExpired, mergeEnrolledPlantsIntoCatalog, persistRecentActions]);

  const handleEnrollPlant = useCallback(
    async (plant: PlantProfile, isCustomPlant = false) => {
      setAgroCardError('');
      setAgroCardNotice('');
      if (!authSession) {
        const now = new Date();
        const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const monthKey = todayKey.slice(0, 7);
        const nowIso = now.toISOString();
        setAgroCardState((prev) => {
          const base: AgroCardState = prev ?? {
            monthKey,
            todayKey,
            monthlyAgroCard: 0,
            lifetimeAgroCard: 0,
            monthlyPlantsAdded: 0,
            totalEnrolledPlants: 0,
            plantLimit: 20,
            limitUnlocked: false,
            agroCardToUnlock: 300,
            enrolledPlants: [],
            ledger: [],
            monthlyArchive: [],
          };
          if (base.enrolledPlants.some((ep) => ep.plant.id === plant.id)) return base;
          const nextMonthly = base.monthlyAgroCard + 20;
          const nextLimit = nextMonthly >= 300 ? 20 + Math.floor(nextMonthly / 300) * 15 : 20;
          const nextState: AgroCardState = {
            ...base,
            monthlyAgroCard: nextMonthly,
            lifetimeAgroCard: base.lifetimeAgroCard + 20,
            monthlyPlantsAdded: base.monthlyPlantsAdded + 1,
            totalEnrolledPlants: base.totalEnrolledPlants + 1,
            plantLimit: nextLimit,
            limitUnlocked: nextLimit > 20,
            agroCardToUnlock: Math.max(0, 300 - nextMonthly),
            enrolledPlants: [
              { id: `enr-${Date.now()}`, plant, enrolledAt: nowIso, enrolledMonth: monthKey, creditedGrowthDays: [] },
              ...base.enrolledPlants,
            ],
            ledger: [
              {
                id: `ac-${Date.now()}`,
                monthKey,
                dateKey: todayKey,
                type: 'enrollment',
                amount: 20,
                plantId: plant.id,
                plantName: plant.name,
                createdAt: nowIso,
              },
              ...base.ledger,
            ],
          };
          try {
            window.localStorage.setItem('agrosmart_guest_agrocard_v1', JSON.stringify(nextState));
          } catch {
            // Ignore storage errors
          }
          mergeEnrolledPlantsIntoCatalog(nextState.enrolledPlants);
          return nextState;
        });
        setAgroCardNotice(t('agroCardEnrolledNotice', { plant: plant.name }));
        recordPlantAction({
          plantId: plant.id,
          plantName: plant.name,
          category: 'enrollment',
          title: isCustomPlant ? `Added & Enrolled ${plant.name}` : `Enrolled ${plant.name}`,
          detail: isCustomPlant
            ? `Added custom profile (${plant.scientific}) and earned +20 AgroCard.`
            : `Enrolled plant into monthly garden tracking (+20 AgroCard).`,
        });
        return;
      }

      const res = await apiFetchJson<{ error?: string; agroCard?: AgroCardState }>('/api/plants/enroll', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authSession.token}`,
        },
        body: JSON.stringify({ plant }),
      });
      if (res.status === 401) {
        handleSessionExpired(res.data?.error);
        throw new Error(res.data?.error || 'Session expired.');
      }
      if (!res.ok) {
        throw new Error(res.data?.error || 'Unable to enroll plant.');
      }
      if (res.data?.agroCard) {
        const nextState = res.data.agroCard;
        setAgroCardState(nextState);
        mergeEnrolledPlantsIntoCatalog(nextState.enrolledPlants);
      }
      setAgroCardNotice(t('agroCardEnrolledNotice', { plant: plant.name }));
      recordPlantAction({
        plantId: plant.id,
        plantName: plant.name,
        category: 'enrollment',
        title: isCustomPlant ? `Added & Enrolled ${plant.name}` : `Enrolled ${plant.name}`,
        detail: isCustomPlant
          ? `Added custom profile (${plant.scientific}) and earned +20 AgroCard.`
          : `Enrolled plant into monthly garden tracking (+20 AgroCard).`,
      });
    },
    [authSession, handleSessionExpired, mergeEnrolledPlantsIntoCatalog, recordPlantAction, t]
  );

  const handleLogPlantGrowth = useCallback(
    async (enrolledPlantId?: string) => {
      setAgroCardError('');
      setAgroCardNotice('');
      if (!authSession) {
        let credited = 0;
        setAgroCardState((prev) => {
          if (!prev) return prev;
          const nowIso = new Date().toISOString();
          const todayKey = prev.todayKey;
          const newLedger = [...prev.ledger];
          const updatedEnrolled = prev.enrolledPlants.map((ep) => {
            const match = !enrolledPlantId || ep.id === enrolledPlantId || ep.plant.id === enrolledPlantId;
            if (match && !ep.creditedGrowthDays.includes(todayKey)) {
              credited += 10;
              newLedger.unshift({
                id: `ac-${Date.now()}-${ep.plant.id}`,
                monthKey: prev.monthKey,
                dateKey: todayKey,
                type: 'growth',
                amount: 10,
                plantId: ep.plant.id,
                plantName: ep.plant.name,
                createdAt: nowIso,
              });
              return { ...ep, creditedGrowthDays: [...ep.creditedGrowthDays, todayKey] };
            }
            return ep;
          });
          const nextMonthly = prev.monthlyAgroCard + credited;
          const nextLimit = nextMonthly >= 300 ? 20 + Math.floor(nextMonthly / 300) * 15 : 20;
          const nextState: AgroCardState = {
            ...prev,
            monthlyAgroCard: nextMonthly,
            lifetimeAgroCard: prev.lifetimeAgroCard + credited,
            plantLimit: nextLimit,
            limitUnlocked: nextLimit > 20,
            agroCardToUnlock: Math.max(0, 300 - nextMonthly),
            enrolledPlants: updatedEnrolled,
            ledger: newLedger,
          };
          try {
            window.localStorage.setItem('agrosmart_guest_agrocard_v1', JSON.stringify(nextState));
          } catch {
            // Ignore storage errors
          }
          return nextState;
        });
        if (credited > 0) {
          setAgroCardNotice(t('agroCardGrowthNotice', { amount: credited }));
          recordPlantAction({
            plantId: enrolledPlantId ?? 'all-enrolled',
            plantName: 'Enrolled Plants',
            category: 'growth',
            title: 'Daily Growth Recorded',
            detail: `Logged daily plant growth and credited +${credited} AgroCard.`,
          });
        }
        return;
      }

      const res = await apiFetchJson<{
        error?: string;
        agroCard?: AgroCardState;
        amountCredited?: number;
      }>('/api/agrocard/growth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authSession.token}`,
        },
        body: JSON.stringify(enrolledPlantId ? { enrolledPlantId } : {}),
      });
      if (res.status === 401) {
        handleSessionExpired(res.data?.error);
        return;
      }
      if (!res.ok) {
        setAgroCardError(res.data?.error || 'Failed to record daily growth.');
        return;
      }
      if (res.data?.agroCard) {
        setAgroCardState(res.data.agroCard);
      }
      if (typeof res.data?.amountCredited === 'number' && res.data.amountCredited > 0) {
        setAgroCardNotice(t('agroCardGrowthNotice', { amount: res.data.amountCredited }));
        const matched = enrolledPlantId
          ? agroCardState?.enrolledPlants.find((ep) => ep.id === enrolledPlantId)?.plant
          : undefined;
        recordPlantAction({
          plantId: matched?.id ?? 'all-enrolled',
          plantName: matched?.name ?? 'Enrolled Plants',
          category: 'growth',
          title: matched ? `Growth Recorded (${matched.name})` : 'Daily Growth Recorded',
          detail: `Logged daily plant growth and credited +${res.data.amountCredited} AgroCard.`,
        });
      }
    },
    [authSession, handleSessionExpired, agroCardState?.enrolledPlants, recordPlantAction, t]
  );

  const handleSaveProfilePatch = useCallback(
    async (patch: { profileImage?: string | null; preferredLang?: string }) => {
      if (!authSession) {
        if (patch.profileImage !== undefined) {
          setUserProfileImage(patch.profileImage ?? null);
          try {
            if (patch.profileImage) {
              window.localStorage.setItem('agrosmart_guest_photo_v1', patch.profileImage);
            } else {
              window.localStorage.removeItem('agrosmart_guest_photo_v1');
            }
          } catch {
            // Ignore storage errors
          }
        }
        return;
      }
      const res = await apiFetchJson<{ error?: string; user: AuthSessionState['user'] }>(
        '/api/auth/profile',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authSession.token}`,
          },
          body: JSON.stringify(patch),
        }
      );
      if (res.status === 401) {
        handleSessionExpired(res.data?.error);
        return;
      }
      if (!res.ok) {
        throw new Error(res.data?.error || 'Failed to save profile settings.');
      }
      if (patch.profileImage !== undefined) {
        setUserProfileImage(res.data.user?.profileImage ?? null);
      }
      setAuthSession((prev) => (prev ? { ...prev, user: res.data.user } : null));
    },
    [authSession, handleSessionExpired]
  );

  const handleChangePhoneNumber = useCallback(
    async (currentPassword: string, newPhone: string) => {
      if (!authSession) return;
      const res = await apiFetchJson<{ error?: string; user: AuthSessionState['user'] }>(
        '/api/auth/phone',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authSession.token}`,
          },
          body: JSON.stringify({ currentPassword, newPhone }),
        }
      );
      if (res.status === 401) {
        handleSessionExpired(res.data?.error);
        throw new Error(res.data?.error || 'Session expired.');
      }
      if (!res.ok) {
        throw new Error(res.data?.error || 'Failed to update phone number.');
      }
      setAuthSession((prev) => (prev ? { ...prev, user: res.data.user } : null));
    },
    [authSession, handleSessionExpired]
  );

  const handleSaveReport = useCallback(
    async (payload: ReturnType<typeof createReportSnapshotPayload>): Promise<SavedHealthReport | null> => {
      if (!authSession) {
        const localReport: SavedHealthReport = {
          id: `rep-${Date.now()}`,
          title: `${payload.plantName} (${payload.period.toUpperCase()}) Health Report`,
          plantName: payload.plantName,
          scientific: payload.scientific,
          period: payload.period,
          healthScore: payload.healthScore,
          grade: payload.grade,
          sensors: payload.sensors,
          factorScores: payload.factorScores,
          litersSaved: payload.litersSaved,
          createdAt: new Date().toISOString(),
          chartPoints: payload.chartPoints,
        };
        setSavedReports((prev) => {
          const next = [localReport, ...prev].slice(0, 50);
          try {
            window.localStorage.setItem('agrosmart_guest_reports_v1', JSON.stringify(next));
          } catch {
            // Ignore storage errors
          }
          return next;
        });
        recordPlantAction({
          plantId: activePlant.id,
          plantName: payload.plantName,
          category: 'report',
          title: `Saved ${payload.period.toUpperCase()} Health Report`,
          detail: `Health Index ${payload.healthScore}/100 (Grade ${payload.grade}) saved & downloaded as PDF.`,
        });
        return localReport;
      }
      try {
        const res = await apiFetchJson<{
          error?: string;
          reports?: SavedHealthReport[];
          report?: SavedHealthReport;
        }>('/api/reports', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authSession.token}`,
          },
          body: JSON.stringify(payload),
        });
        if (res.status === 401) {
          handleSessionExpired(res.data?.error);
          return null;
        }
        if (res.ok && Array.isArray(res.data?.reports)) {
          setSavedReports(res.data.reports);
          recordPlantAction({
            plantId: activePlant.id,
            plantName: payload.plantName,
            category: 'report',
            title: `Saved ${payload.period.toUpperCase()} Health Report`,
            detail: `Health Index ${payload.healthScore}/100 (Grade ${payload.grade}) saved & downloaded as PDF.`,
          });
          return res.data.report ?? null;
        }
      } catch {
        // Fallback so PDF download still completes even if offline
      }
      return null;
    },
    [authSession, handleSessionExpired, activePlant.id, recordPlantAction]
  );

  const handleDeleteReport = useCallback(
    async (reportId: string) => {
      if (!authSession) {
        setSavedReports((prev) => {
          const next = prev.filter((r) => r.id !== reportId);
          try {
            window.localStorage.setItem('agrosmart_guest_reports_v1', JSON.stringify(next));
          } catch {
            // Ignore storage errors
          }
          return next;
        });
        return;
      }
      const res = await apiFetchJson<{ error?: string; reports?: SavedHealthReport[] }>(
        `/api/reports/${encodeURIComponent(reportId)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authSession.token}` },
        }
      );
      if (res.status === 401) {
        handleSessionExpired(res.data?.error);
        return;
      }
      if (res.ok && Array.isArray(res.data?.reports)) {
        setSavedReports(res.data.reports);
      }
    },
    [authSession, handleSessionExpired]
  );

  // Periodically verify this mobile is still authorized (e.g., if Main Mobile removed it)
  useEffect(() => {
    if (!authSession) return;
    const timer = setInterval(() => {
      void refreshDevices();
    }, 12000);
    return () => clearInterval(timer);
  }, [authSession, refreshDevices]);

  const handleChangeLanguage = useCallback(
    async (nextCode: string) => {
      setLangCode(nextCode);
      activeLangRef.current = nextCode;

      if (authSession?.token) {
        void handleSaveProfilePatch({ preferredLang: nextCode }).catch(() => {
          // Non-blocking language persistence
        });
      }

      if (nextCode === 'en-IN') {
        setUiStrings({});
        setTranslatingUi(false);
        return;
      }

    const preloaded = PRELOADED_TRANSLATIONS[nextCode] || {};
    let cachedStrings: Partial<TranslationMap> = {};
    try {
      const raw = window.localStorage.getItem(`agrosmart_ui_i18n_v1_${nextCode}`);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          cachedStrings = parsed as Partial<TranslationMap>;
        }
      }
    } catch {
      // Ignore storage errors
    }

    const mergedImmediate = { ...preloaded, ...cachedStrings };
    setUiStrings(mergedImmediate);

    const requiredKeys = Object.keys(EN_UI_STRINGS);
    const hasAllKeys = requiredKeys.every(
      (k) => typeof mergedImmediate[k] === 'string' && mergedImmediate[k]!.trim().length > 0
    );
    if (hasAllKeys) {
      setTranslatingUi(false);
      return;
    }

    setTranslatingUi(true);
    try {
      const res = await apiFetchJson<{ translations?: TranslationMap }>('/api/translate-ui', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ langCode: nextCode, strings: EN_UI_STRINGS }),
      });
      if (!res.ok) return;
      const data = res.data;
      if (activeLangRef.current !== nextCode) return;
      if (data?.translations && typeof data.translations === 'object') {
        const finalMap = { ...data.translations, ...preloaded };
        setUiStrings(finalMap);
        try {
          window.localStorage.setItem(`agrosmart_ui_i18n_v1_${nextCode}`, JSON.stringify(finalMap));
        } catch {
          // Ignore storage quota errors
        }
      }
    } catch {
      // Fallback safely to preloaded / English strings
    } finally {
      if (activeLangRef.current === nextCode) {
        setTranslatingUi(false);
      }
    }
  }, [authSession?.token, handleSaveProfilePatch]);

  const effectiveSensors = activeTab === 'simulation' ? simSensors : sensors;

  const healthMetrics = useMemo(() => {
    const moisture = scoreParameter(effectiveSensors.moisture, activePlant.moisture);
    const lux = scoreParameter(effectiveSensors.lux, activePlant.lux);
    const temp = scoreParameter(effectiveSensors.temp, activePlant.temp);
    const humidity = scoreParameter(effectiveSensors.humidity, activePlant.humidity);
    const ph = scoreParameter(effectiveSensors.ph, activePlant.ph);
    const ec = scoreParameter(effectiveSensors.ec, activePlant.ec);
    const total = Math.round(moisture * 0.3 + lux * 0.25 + temp * 0.2 + humidity * 0.15 + ph * 0.1);
    return { total, moisture, lux, temp, humidity, ph, ec };
  }, [effectiveSensors, activePlant]);

  const grade = getGrade(healthMetrics.total);

  const diagnostics = useMemo<DiagnosticItem[]>(() => {
    const checks = [
      {
        key: 'moisture' as const,
        label: t('metricMoisture'),
        value: `${effectiveSensors.moisture.toFixed(1)}%`,
        target: `${activePlant.moisture[0]}–${activePlant.moisture[1]}%`,
        low: effectiveSensors.moisture < activePlant.moisture[0],
        high: effectiveSensors.moisture > activePlant.moisture[1],
        lowTip: t('lowTipMoisture', { plant: activePlant.name }),
        highTip: t('highTipMoisture'),
      },
      {
        key: 'temp' as const,
        label: t('metricTemp'),
        value: `${effectiveSensors.temp.toFixed(1)}°C`,
        target: `${activePlant.temp[0]}–${activePlant.temp[1]}°C`,
        low: effectiveSensors.temp < activePlant.temp[0],
        high: effectiveSensors.temp > activePlant.temp[1],
        lowTip: t('lowTipTemp'),
        highTip: t('highTipTemp'),
      },
      {
        key: 'humidity' as const,
        label: t('metricHumidity'),
        value: `${effectiveSensors.humidity.toFixed(0)}%`,
        target: `${activePlant.humidity[0]}–${activePlant.humidity[1]}%`,
        low: effectiveSensors.humidity < activePlant.humidity[0],
        high: effectiveSensors.humidity > activePlant.humidity[1],
        lowTip: t('lowTipHumidity'),
        highTip: t('highTipHumidity'),
      },
      {
        key: 'lux' as const,
        label: t('metricLux'),
        value: `${Math.round(effectiveSensors.lux).toLocaleString()} Lux`,
        target: `${activePlant.lux[0].toLocaleString()}–${activePlant.lux[1].toLocaleString()} Lux`,
        low: effectiveSensors.lux < activePlant.lux[0],
        high: effectiveSensors.lux > activePlant.lux[1],
        lowTip: t('lowTipLux'),
        highTip: t('highTipLux'),
      },
      {
        key: 'ph' as const,
        label: t('metricPh'),
        value: effectiveSensors.ph.toFixed(1),
        target: `${activePlant.ph[0]}–${activePlant.ph[1]}`,
        low: effectiveSensors.ph < activePlant.ph[0],
        high: effectiveSensors.ph > activePlant.ph[1],
        lowTip: t('lowTipPh'),
        highTip: t('highTipPh'),
      },
      {
        key: 'ec' as const,
        label: t('metricEc'),
        value: `${effectiveSensors.ec.toFixed(1)} mS/cm`,
        target: `${activePlant.ec[0]}–${activePlant.ec[1]} mS/cm`,
        low: effectiveSensors.ec < activePlant.ec[0],
        high: effectiveSensors.ec > activePlant.ec[1],
        lowTip: t('lowTipEc'),
        highTip: t('highTipEc'),
      },
    ];

    return checks.map((c) => {
      const ok = !c.low && !c.high;
      return {
        ...c,
        ok,
        advice: c.low
          ? c.lowTip
          : c.high
          ? c.highTip
          : t('optimalRangeMsg', { metric: c.label, plant: activePlant.name }),
      };
    });
  }, [effectiveSensors, activePlant, t]);

  const issueList = diagnostics.filter((d) => !d.ok);
  const overallNormal = issueList.length === 0;

  const appendLog = useCallback((dir: TerminalLogEntry['dir'], text: string) => {
    setTerminalLogs((prev) => [
      ...prev.slice(-199),
      { id: `${Date.now()}-${Math.random()}`, time: formatTime(), dir, text },
    ]);
  }, []);

  const pushPlantNotification = useCallback(
    (
      item: Omit<PlantNotificationItem, 'id' | 'time' | 'createdAt' | 'read'>,
      forceNotify = false
    ) => {
      const nowMs = Date.now();
      if (!forceNotify && item.dedupKey) {
        const lastMs = lastAlertEmitRef.current[item.dedupKey] ?? 0;
        if (nowMs - lastMs < 90000) {
          return;
        }
        lastAlertEmitRef.current[item.dedupKey] = nowMs;
      }

      const entry: PlantNotificationItem = {
        ...item,
        id: `${nowMs}-${Math.random().toString(36).slice(2, 7)}`,
        time: formatTime(),
        createdAt: nowMs,
        read: false,
      };
      setNotifications((prev) => [entry, ...prev].slice(0, 40));

      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        window.Notification.permission === 'granted'
      ) {
        try {
          new window.Notification(entry.title, {
            body: entry.message,
            tag: item.dedupKey || entry.id,
          });
        } catch {
          // Ignore browser Notification exceptions inside restricted frames
        }
      }
    },
    []
  );

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifPermission('unsupported');
      return;
    }
    try {
      const result = await window.Notification.requestPermission();
      setNotifPermission(result);
      setNotifBannerDismissed(true);
      if (result === 'granted') {
        try {
          new window.Notification('AGROSMART V2.5', {
            body: `${activePlant.name} plant alerts are now enabled.`,
            tag: 'agrosmart-permission-granted',
          });
        } catch {
          // Ignore sandboxed frame restrictions
        }
      }
    } catch {
      setNotifPermission('denied');
    }
  }, [activePlant.name]);

  const selectMonitoredPlant = useCallback(
    (plantId: string, sourceLabel: string) => {
      const nextPlant = plants.find((p) => p.id === plantId);
      if (!nextPlant) return;
      if (nextPlant.id !== selectedPlantId) {
        setSelectedPlantId(nextPlant.id);
        recordPlantAction({
          plantId: nextPlant.id,
          plantName: nextPlant.name,
          category: 'monitoring',
          title: `Switched Monitoring to ${nextPlant.name}`,
          detail: `Active targets calibrated for ${nextPlant.scientific} (${sourceLabel}).`,
        });
      }
    },
    [plants, selectedPlantId, recordPlantAction]
  );

  const parseSensorLine = useCallback(
    (line: string) => {
      const clean = line.trim();
      if (!clean) return;
      appendLog('RX', clean);

      const update: Partial<SensorReadings> = {};
      clean.split(',').forEach((part) => {
        const [rawKey, rawVal] = part.split(':');
        if (!rawKey || rawVal === undefined) return;
        const key = rawKey.trim().toUpperCase();
        const valText = rawVal.trim();
        const num = parseFloat(valText);
        if (!Number.isNaN(num)) {
          if (key === 'MOIST') update.moisture = Math.min(100, Math.max(0, num));
          if (key === 'TEMP') update.temp = num;
          if (key === 'HUM') update.humidity = Math.min(100, Math.max(0, num));
          if (key === 'LUX') update.lux = Math.max(0, num);
          if (key === 'PH') update.ph = Math.min(14, Math.max(0, num));
          if (key === 'EC') update.ec = Math.max(0, num);
          if (key === 'RESERVOIR') setReservoirLiters(Math.min(200, Math.max(0, num)));
        }
        if (key === 'PUMP') {
          const isOn = valText.toUpperCase() === 'ON' || valText === '1';
          setPumpActive(isOn);
          if (!isOn) setPulseSecondsLeft(0);
        }
        if (key === 'MODE') {
          const modeUpper = valText.toUpperCase();
          if (modeUpper === 'AUTO') setIrrigationMode('auto');
          if (modeUpper === 'MANUAL') setIrrigationMode('manual');
        }
        if (key === 'PLANT') {
          const targetLower = valText.toLowerCase();
          const matchedPlant = plants.find(
            (p) => p.id.toLowerCase() === targetLower || p.name.toLowerCase() === targetLower
          );
          if (matchedPlant) {
            selectMonitoredPlant(matchedPlant.id, 'Bluetooth sensor frame');
          }
        }
      });

      if (Object.keys(update).length > 0) {
        setSensors((prev) => ({ ...prev, ...update }));
      }
    },
    [appendLog, plants, selectMonitoredPlant]
  );

  const pushRxChunk = useCallback(
    (chunk: string) => {
      if (!chunk) return;
      rxBufferRef.current += chunk;
      if (rxFlushTimerRef.current !== null) {
        window.clearTimeout(rxFlushTimerRef.current);
        rxFlushTimerRef.current = null;
      }
      const lines = rxBufferRef.current.split(/\r?\n/);
      rxBufferRef.current = lines.pop() || '';
      lines.forEach(parseSensorLine);

      // Flush partial lines after 120ms if firmware uses Serial.print without newline
      if (rxBufferRef.current.trim().length > 0) {
        rxFlushTimerRef.current = window.setTimeout(() => {
          const remainder = rxBufferRef.current.trim();
          rxBufferRef.current = '';
          rxFlushTimerRef.current = null;
          if (remainder) {
            parseSensorLine(remainder);
          }
        }, 120);
      }
    },
    [parseSensorLine]
  );

  const sendBluetoothCommand = useCallback(
    async (cmd: string) => {
      const clean = cmd.trim();
      if (!clean) return;
      if (localEcho) {
        appendLog('TX', clean);
      }

      const suffix =
        btLineEnding === 'CRLF'
          ? '\r\n'
          : btLineEnding === 'LF'
          ? '\n'
          : btLineEnding === 'CR'
          ? '\r'
          : '';
      const encoder = new TextEncoder();
      const bytes = encoder.encode(`${clean}${suffix}`);

      if (btTransportRef.current === 'serial' && serialWriterRef.current) {
        try {
          await serialWriterRef.current.write(bytes);
        } catch (err) {
          appendLog('ERR', `Serial TX failed: ${err instanceof Error ? err.message : 'Write error'}`);
        }
      } else if (btTransportRef.current === 'ble' && bleWriteCharRef.current) {
        try {
          await writeBleCharacteristicBytes(bleWriteCharRef.current, bytes);
        } catch (err) {
          appendLog('ERR', `BLE TX failed: ${err instanceof Error ? err.message : 'Write error'}`);
        }
      } else if (btStatus === 'connected') {
        appendLog('ERR', 'Connected device is receive-only (no writable TX characteristic exposed).');
      } else if (appMode === 'demo') {
        setTimeout(() => {
          if (clean === 'STATUS') {
            parseSensorLine(
              `PLANT:${activePlant.name},MOIST:${sensors.moisture},TEMP:${sensors.temp},HUM:${sensors.humidity},LUX:${sensors.lux},PH:${sensors.ph},EC:${sensors.ec},PUMP:${pumpActive ? 'ON' : 'OFF'}`
            );
          } else if (clean === 'PUMP_ON') {
            setPumpActive(true);
            appendLog('RX', 'ACK:PUMP_ON,RELAY:HIGH');
          } else if (clean === 'PUMP_OFF') {
            setPumpActive(false);
            setPulseSecondsLeft(0);
            appendLog('RX', 'ACK:PUMP_OFF,RELAY:LOW');
          } else if (clean === 'AUTO') {
            setIrrigationMode('auto');
            appendLog('RX', 'ACK:MODE_SMART_AUTO');
          } else if (clean === 'MANUAL') {
            setIrrigationMode('manual');
            appendLog('RX', 'ACK:MODE_MANUAL');
          } else {
            appendLog('RX', `ECHO:${clean}`);
          }
        }, 200);
      }
    },
    [appendLog, appMode, btLineEnding, btStatus, localEcho, parseSensorLine, sensors, activePlant.name, pumpActive]
  );

  const handlePumpOn = useCallback(() => {
    if (reservoirLiters < 1) {
      appendLog('ERR', 'Reservoir empty. Refill tank before turning Pump ON.');
      pushPlantNotification(
        {
          dedupKey: 'reservoir-empty',
          plantId: activePlant.id,
          plantName: activePlant.name,
          metricKey: 'reservoir',
          severity: 'critical',
          title: t('reservoirTank'),
          message: `${activePlant.name} needs water, but the reservoir tank is empty (${reservoirLiters.toFixed(1)} L).`,
          actionType: 'refill_tank',
        },
        true
      );
      return;
    }
    setPumpActive(true);
    void sendBluetoothCommand('PUMP_ON');
    recordPlantAction({
      plantId: activePlant.id,
      plantName: activePlant.name,
      category: 'irrigation',
      title: 'Irrigation Pump Turned ON',
      detail: `Started water flow for ${activePlant.name} (Soil moisture ${sensors.moisture.toFixed(1)}%).`,
    });
  }, [reservoirLiters, appendLog, pushPlantNotification, activePlant.id, activePlant.name, t, sendBluetoothCommand, recordPlantAction, sensors.moisture]);

  const handlePumpOff = useCallback(() => {
    setPumpActive(false);
    setPulseSecondsLeft(0);
    void sendBluetoothCommand('PUMP_OFF');
    recordPlantAction({
      plantId: activePlant.id,
      plantName: activePlant.name,
      category: 'irrigation',
      title: 'Irrigation Pump Turned OFF',
      detail: `Stopped water supply for ${activePlant.name} (Soil moisture ${sensors.moisture.toFixed(1)}%).`,
    });
  }, [sendBluetoothCommand, recordPlantAction, activePlant.id, activePlant.name, sensors.moisture]);

  const triggerWaterPulse = useCallback(() => {
    if (reservoirLiters < 2) {
      appendLog('ERR', 'Reservoir too low. Refill tank before pumping.');
      pushPlantNotification(
        {
          dedupKey: 'reservoir-low-pulse',
          plantId: activePlant.id,
          plantName: activePlant.name,
          metricKey: 'reservoir',
          severity: 'critical',
          title: t('reservoirTank'),
          message: `Water tank too low (${reservoirLiters.toFixed(1)} L). Refill tank before watering ${activePlant.name}.`,
          actionType: 'refill_tank',
        },
        true
      );
      return;
    }
    setPumpActive(true);
    setPulseSecondsLeft(15);
    void sendBluetoothCommand('PUMP_ON');
    recordPlantAction({
      plantId: activePlant.id,
      plantName: activePlant.name,
      category: 'irrigation',
      title: '15s Smart Water Pulse Started',
      detail: `Triggered precision irrigation pulse for ${activePlant.name} (Soil moisture ${sensors.moisture.toFixed(1)}%).`,
    });
  }, [reservoirLiters, appendLog, pushPlantNotification, activePlant.id, activePlant.name, t, sendBluetoothCommand, recordPlantAction, sensors.moisture]);

  // Demo Mode gentle telemetry drift around selected plant profile
  useEffect(() => {
    if (appMode !== 'demo' || btStatus === 'connected') return;
    const interval = setInterval(() => {
      setSensors((prev) => {
        const midM = (activePlant.moisture[0] + activePlant.moisture[1]) / 2;
        const midT = (activePlant.temp[0] + activePlant.temp[1]) / 2;
        const midH = (activePlant.humidity[0] + activePlant.humidity[1]) / 2;
        const midL = (activePlant.lux[0] + activePlant.lux[1]) / 2;
        const midP = (activePlant.ph[0] + activePlant.ph[1]) / 2;
        const midE = (activePlant.ec[0] + activePlant.ec[1]) / 2;

        return {
          moisture: Number((prev.moisture + (midM - prev.moisture) * 0.1 + (Math.random() - 0.5) * 0.5).toFixed(1)),
          temp: Number((prev.temp + (midT - prev.temp) * 0.1 + (Math.random() - 0.5) * 0.2).toFixed(1)),
          humidity: Number((prev.humidity + (midH - prev.humidity) * 0.1 + (Math.random() - 0.5) * 0.5).toFixed(1)),
          lux: Math.round(prev.lux + (midL - prev.lux) * 0.1 + (Math.random() - 0.5) * 200),
          ph: Number((prev.ph + (midP - prev.ph) * 0.1 + (Math.random() - 0.5) * 0.04).toFixed(1)),
          ec: Number((prev.ec + (midE - prev.ec) * 0.1 + (Math.random() - 0.5) * 0.04).toFixed(1)),
        };
      });
    }, 4000);
    return () => clearInterval(interval);
  }, [appMode, btStatus, activePlant]);

  // Active Pump Engine: works whenever Pump ON or Smart Water Pulse is active in both Auto & Manual modes
  useEffect(() => {
    if (!pumpActive) return;
    const timer = setInterval(() => {
      setReservoirLiters((liters) => {
        const nextLiters = Math.max(0, Number((liters - 0.15).toFixed(1)));
        if (nextLiters <= 0) {
          setPumpActive(false);
          setPulseSecondsLeft(0);
          appendLog('ERR', 'Reservoir empty. Pump stopped automatically.');
          void sendBluetoothCommand('PUMP_OFF');
        }
        return nextLiters;
      });
      if (appMode === 'demo') {
        setSensors((s) => ({ ...s, moisture: Math.min(95, Number((s.moisture + 0.4).toFixed(1))) }));
      }
      setLitersSaved((saved) => Number((saved + 0.12).toFixed(1)));
      setPulseSecondsLeft((sec) => {
        if (sec <= 0) return 0;
        const next = sec - 1;
        if (next === 0) {
          setPumpActive(false);
          void sendBluetoothCommand('PUMP_OFF');
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [pumpActive, appMode, appendLog, sendBluetoothCommand]);

  // Auto-irrigation trigger when moisture drops below plant minimum
  useEffect(() => {
    if (irrigationMode !== 'auto') return;
    if (sensors.moisture < activePlant.moisture[0] && !pumpActive && reservoirLiters > 5 && pulseSecondsLeft === 0) {
      triggerWaterPulse();
    }
  }, [sensors.moisture, irrigationMode, activePlant, pumpActive, reservoirLiters, pulseSecondsLeft, triggerWaterPulse]);

  const emitPlantNeedNotifications = useCallback(
    (forceNotify = false) => {
      const needMap: Record<keyof SensorReadings, { low: string; high: string }> = {
        moisture: { low: 'water', high: 'less water (drainage check)' },
        lux: { low: 'more sunlight', high: 'shade protection' },
        temp: { low: 'warmer temperature', high: 'cooling / shade' },
        humidity: { low: 'more humidity', high: 'better airflow' },
        ph: { low: 'pH increase (garden lime)', high: 'pH balance (compost/sulfur)' },
        ec: { low: 'nutrients / fertilizer', high: 'freshwater salt flush' },
      };

      diagnostics.forEach((d) => {
        if (d.ok) return;
        const needText = d.low ? needMap[d.key].low : needMap[d.key].high;
        const actionType: PlantNotificationItem['actionType'] =
          d.key === 'moisture' && d.low
            ? 'pump_on'
            : d.key === 'moisture' && d.high
            ? 'open_irrigation'
            : 'open_detector';
        pushPlantNotification(
          {
            dedupKey: `${activePlant.id}:${d.key}:${d.low ? 'low' : 'high'}`,
            plantId: activePlant.id,
            plantName: activePlant.name,
            metricKey: d.key,
            severity: d.key === 'moisture' && d.low ? 'critical' : 'warning',
            title: t('plantWantsPrefix', { plant: activePlant.name, need: needText }),
            message: `${d.label}: ${d.value} (${t('targetLabel')}: ${d.target}). ${d.advice}`,
            actionType,
          },
          forceNotify
        );
      });

      if (reservoirLiters < 15) {
        pushPlantNotification(
          {
            dedupKey: `reservoir-low:${activePlant.id}`,
            plantId: activePlant.id,
            plantName: activePlant.name,
            metricKey: 'reservoir',
            severity: reservoirLiters < 5 ? 'critical' : 'warning',
            title: t('reservoirTank'),
            message: `Water reservoir is down to ${reservoirLiters.toFixed(1)} L. Refill soon for ${activePlant.name}.`,
            actionType: 'refill_tank',
          },
          forceNotify
        );
      }
    },
    [diagnostics, activePlant.id, activePlant.name, reservoirLiters, pushPlantNotification, t]
  );

  // Automatically alert in the Notification Section whenever plant needs something
  useEffect(() => {
    if (showLoginPage || pendingPostLoginSetup || pendingWelcomeSplash) return;
    emitPlantNeedNotifications(false);
  }, [showLoginPage, pendingPostLoginSetup, pendingWelcomeSplash, emitPlantNeedNotifications]);

  const handleNotificationAction = useCallback(
    (item: PlantNotificationItem) => {
      if (item.actionType === 'pump_on') {
        handlePumpOn();
        setActiveTab('irrigation');
      } else if (item.actionType === 'refill_tank') {
        setReservoirLiters(200);
        recordPlantAction({
          plantId: activePlant.id,
          plantName: activePlant.name,
          category: 'irrigation',
          title: 'Refilled Water Reservoir (200 L)',
          detail: `Refilled tank from notification alert for ${activePlant.name}.`,
        });
        setActiveTab('irrigation');
      } else if (item.actionType === 'open_irrigation') {
        setActiveTab('irrigation');
      } else {
        setActiveTab('detector');
      }
    },
    [handlePumpOn, recordPlantAction, activePlant.id, activePlant.name]
  );

  const cleanupConnectionRefs = useCallback(async () => {
    if (rxFlushTimerRef.current !== null) {
      window.clearTimeout(rxFlushTimerRef.current);
      rxFlushTimerRef.current = null;
    }
    rxBufferRef.current = '';

    if (bleDeviceRef.current?.gatt?.connected) {
      try {
        bleDeviceRef.current.gatt.disconnect();
      } catch {
        // Ignore GATT disconnect error
      }
    }
    bleDeviceRef.current = null;
    bleWriteCharRef.current = null;

    if (serialReaderRef.current) {
      try {
        await serialReaderRef.current.cancel();
      } catch {
        // Ignore cancel errors
      }
      try {
        serialReaderRef.current.releaseLock();
      } catch {
        // Ignore lock release errors
      }
      serialReaderRef.current = null;
    }

    if (serialWriterRef.current) {
      try {
        await serialWriterRef.current.close();
      } catch {
        // Ignore writer close errors
      }
      try {
        serialWriterRef.current.releaseLock();
      } catch {
        // Ignore lock release errors
      }
      serialWriterRef.current = null;
    }

    if (serialPortRef.current) {
      try {
        await serialPortRef.current.close();
      } catch {
        // Ignore port close errors
      }
      serialPortRef.current = null;
    }

    btTransportRef.current = 'none';
    setBtTransport('none');
  }, []);

  const disconnectBluetooth = useCallback(async () => {
    const prevName = btDeviceName || 'Bluetooth Device';
    await cleanupConnectionRefs();
    setBtStatus('disconnected');
    setBtDeviceName('');
    setBtError(null);
    appendLog('SYS', `Disconnected ${prevName}.`);
    recordPlantAction({
      plantId: activePlant.id,
      plantName: activePlant.name,
      category: 'bluetooth',
      title: 'Bluetooth Disconnected',
      detail: `Disconnected ${prevName} from ${activePlant.name} telemetry.`,
    });
  }, [btDeviceName, cleanupConnectionRefs, appendLog, recordPlantAction, activePlant.id, activePlant.name]);

  const connectBluetooth = async () => {
    if (btStatus === 'connected') {
      await disconnectBluetooth();
      return;
    }
    if (btStatus === 'connecting') return;

    setBtError(null);
    const nav = navigator as WebBluetoothNavigator;
    const inIframe = typeof window !== 'undefined' && window.self !== window.top;
    if (!nav.bluetooth) {
      const msg = inIframe
        ? 'Web Bluetooth is unavailable inside this embedded preview iframe. Open the app in a new Chrome or Edge tab, or use "Connect HC-05 / USB Serial".'
        : 'Web Bluetooth requires Google Chrome or Microsoft Edge over HTTPS / localhost. For HC-05/HC-06 or USB boards, click "Connect HC-05 / USB Serial".';
      setBtError({ message: msg, isIframeBlocked: inIframe });
      appendLog('ERR', msg);
      return;
    }

    try {
      setBtStatus('connecting');
      appendLog('SYS', 'Scanning for BLE modules (ESP32, HM-10, JDY-08, Micro:bit, Bluno)...');
      const device = await nav.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ALL_BLE_OPTIONAL_SERVICES,
      });

      await cleanupConnectionRefs();
      bleDeviceRef.current = device;

      device.addEventListener('gattserverdisconnected', () => {
        if (btTransportRef.current !== 'ble') return;
        btTransportRef.current = 'none';
        setBtTransport('none');
        setBtStatus('disconnected');
        setBtDeviceName('');
        bleWriteCharRef.current = null;
        appendLog('SYS', `Disconnected from ${device.name || 'Bluetooth Device'}.`);
      });

      if (!device.gatt) {
        throw new Error('Selected device does not expose a BLE GATT server.');
      }

      let server: BleGattServer;
      try {
        server = await device.gatt.connect();
      } catch (firstErr) {
        if (firstErr instanceof Error && firstErr.name === 'NetworkError') {
          await new Promise((resolve) => window.setTimeout(resolve, 250));
          server = await device.gatt.connect();
        } else {
          throw firstErr;
        }
      }

      const { rxChar, txChar } = await resolveBleUartCharacteristics(server);
      if (!rxChar && !txChar) {
        try {
          server.disconnect();
        } catch {
          // Ignore disconnect error
        }
        throw new Error(
          `Connected to "${device.name || 'Device'}", but it did not expose a BLE UART service. Classic HC-05/HC-06 modules must use "Connect HC-05 / USB Serial".`
        );
      }

      bleWriteCharRef.current = txChar;
      if (rxChar) {
        await rxChar.startNotifications();
        const decoder = new TextDecoder('utf-8');
        rxChar.addEventListener('characteristicvaluechanged', (event) => {
          const chunk = decoder.decode(event.target.value, { stream: true });
          pushRxChunk(chunk);
        });
      } else {
        appendLog('SYS', 'Connected in write-only BLE mode (no notify RX characteristic found).');
      }

      if (!txChar) {
        appendLog('SYS', 'Connected in read-only BLE mode (no writable TX characteristic found).');
      }

      const connectedName = device.name || 'ESP32 / BLE Module';
      btTransportRef.current = 'ble';
      setBtTransport('ble');
      setBtDeviceName(connectedName);
      setBtStatus('connected');
      setAppMode('live');
      setBtError(null);
      appendLog('SYS', `Connected to ${connectedName} via BLE GATT. Streaming live telemetry.`);
      recordPlantAction({
        plantId: activePlant.id,
        plantName: activePlant.name,
        category: 'bluetooth',
        title: `Bluetooth Connected (${connectedName})`,
        detail: `Streaming live BLE telemetry for ${activePlant.name}.`,
      });
    } catch (err) {
      await cleanupConnectionRefs();
      setBtStatus('disconnected');
      const formatted = formatBluetoothFailure(err, 'ble');
      setBtError(formatted);
      appendLog('ERR', `Bluetooth connection failed: ${formatted.message}`);
    }
  };

  const connectSerialPort = async () => {
    if (btStatus === 'connected') {
      await disconnectBluetooth();
      return;
    }
    if (btStatus === 'connecting') return;

    setBtError(null);
    const nav = navigator as WebSerialNavigator;
    const inIframe = typeof window !== 'undefined' && window.self !== window.top;
    if (!nav.serial) {
      const msg = inIframe
        ? 'Web Serial is unavailable inside this embedded preview iframe. Open the app in a new desktop Chrome/Edge tab to connect HC-05/HC-06 COM ports or USB.'
        : 'Web Serial COM port connection requires desktop Chrome or Microsoft Edge over HTTPS / localhost.';
      setBtError({ message: msg, isIframeBlocked: inIframe });
      appendLog('ERR', msg);
      return;
    }

    try {
      setBtStatus('connecting');
      appendLog('SYS', `Select your paired HC-05/HC-06 Bluetooth COM port or USB board (${serialBaudRate} baud)...`);
      const port = await nav.serial.requestPort();
      await port.open({ baudRate: serialBaudRate });

      await cleanupConnectionRefs();
      serialPortRef.current = port;
      btTransportRef.current = 'serial';
      setBtTransport('serial');

      const info = typeof port.getInfo === 'function' ? port.getInfo() : undefined;
      const serialLabel = info?.usbVendorId
        ? `USB Serial (${serialBaudRate})`
        : `BT Serial COM (${serialBaudRate})`;

      if (port.writable) {
        serialWriterRef.current = port.writable.getWriter();
      }

      setBtDeviceName(serialLabel);
      setBtStatus('connected');
      setAppMode('live');
      setBtError(null);
      appendLog('SYS', `Connected to ${serialLabel}. Listening for sensor packets...`);
      recordPlantAction({
        plantId: activePlant.id,
        plantName: activePlant.name,
        category: 'bluetooth',
        title: `Serial Port Connected (${serialLabel})`,
        detail: `Streaming live hardware serial telemetry for ${activePlant.name}.`,
      });

      if (port.readable) {
        const reader = port.readable.getReader();
        serialReaderRef.current = reader;
        const decoder = new TextDecoder('utf-8');
        void (async () => {
          try {
            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              if (value) {
                pushRxChunk(decoder.decode(value, { stream: true }));
              }
            }
          } catch (readErr) {
            if (btTransportRef.current === 'serial') {
              appendLog(
                'ERR',
                `Serial connection lost: ${readErr instanceof Error ? readErr.message : 'Disconnected'}`
              );
            }
          } finally {
            if (btTransportRef.current === 'serial') {
              await cleanupConnectionRefs();
              setBtStatus('disconnected');
              setBtDeviceName('');
            }
          }
        })();
      }
    } catch (err) {
      await cleanupConnectionRefs();
      setBtStatus('disconnected');
      const formatted = formatBluetoothFailure(err, 'serial');
      setBtError(formatted);
      appendLog('ERR', `Serial connection failed: ${formatted.message}`);
    }
  };

  const exportLogs = (format: 'csv' | 'txt') => {
    const content =
      format === 'csv'
        ? ['Time,Direction,Payload', ...terminalLogs.map((l) => `${l.time},${l.dir},"${l.text.replace(/"/g, '""')}"`)].join('\n')
        : terminalLogs.map((l) => `[${l.time}] [${l.dir}] ${l.text}`).join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agrosmart-serial-log.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredPlants = useMemo(() => {
    return plants.filter((p) => {
      const catMatch = plantCategory === 'All' || p.category === plantCategory;
      const query = plantSearch.toLowerCase();
      const searchMatch =
        p.name.toLowerCase().includes(query) || p.scientific.toLowerCase().includes(query);
      return catMatch && searchMatch;
    });
  }, [plants, plantCategory, plantSearch]);

  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const navItems: Array<{
    id: NavTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    badgeCls?: string;
  }> = [
    {
      id: 'profile',
      label: t('navProfile'),
      icon: User,
      badge: savedReports.length > 0 ? String(savedReports.length) : undefined,
      badgeCls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30',
    },
    { id: 'dashboard', label: t('navDashboard'), icon: LayoutDashboard },
    {
      id: 'notifications',
      label: t('navNotifications'),
      icon: BellRing,
      badge: unreadNotifCount > 0 ? String(unreadNotifCount) : undefined,
      badgeCls: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/35',
    },
    { id: 'plants', label: t('navPlants'), icon: Leaf },
    {
      id: 'detector',
      label: t('navDetector'),
      icon: Activity,
      badge: t('badgeCore'),
      badgeCls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30',
    },
    { id: 'simulation', label: t('navSimulation'), icon: Sliders },
    {
      id: 'irrigation',
      label: t('navIrrigation'),
      icon: Droplets,
      badge: t('badgeNew'),
      badgeCls: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border border-cyan-500/30',
    },
    { id: 'terminal', label: t('navTerminal'), icon: Terminal },
    {
      id: 'sensors',
      label: t('navSensors'),
      icon: ShoppingBag,
      badge: t('badgeNew'),
      badgeCls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30',
    },
    { id: 'report', label: t('navReport'), icon: FileBarChart2 },
    { id: 'assistant', label: t('navAssistant'), icon: Bot },
    { id: 'learn', label: t('navLearn'), icon: GraduationCap },
    { id: 'innovators', label: t('navInnovators'), icon: Users },
    {
      id: 'phones',
      label: t('navPhones'),
      icon: Smartphone,
      badge: `${authSession?.devices.length ?? 0}`,
      badgeCls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30',
    },
    { id: 'about', label: t('navAbout'), icon: Info },
  ];

  const metricCards = [
    {
      label: t('metricMoisture'),
      value: `${effectiveSensors.moisture.toFixed(1)}%`,
      target: `${activePlant.moisture[0]}–${activePlant.moisture[1]}%`,
      score: healthMetrics.moisture,
      icon: Droplets,
      iconColor: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: t('metricTemp'),
      value: `${effectiveSensors.temp.toFixed(1)}°C`,
      target: `${activePlant.temp[0]}–${activePlant.temp[1]}°C`,
      score: healthMetrics.temp,
      icon: Thermometer,
      iconColor: 'text-amber-600 dark:text-amber-400',
    },
    {
      label: t('metricHumidity'),
      value: `${effectiveSensors.humidity.toFixed(0)}%`,
      target: `${activePlant.humidity[0]}–${activePlant.humidity[1]}%`,
      score: healthMetrics.humidity,
      icon: Wind,
      iconColor: 'text-cyan-600 dark:text-cyan-400',
    },
    {
      label: t('metricLux'),
      value: `${Math.round(effectiveSensors.lux).toLocaleString()} Lux`,
      target: `${(activePlant.lux[0] / 1000).toFixed(0)}k–${(activePlant.lux[1] / 1000).toFixed(0)}k Lux`,
      score: healthMetrics.lux,
      icon: Sun,
      iconColor: 'text-yellow-600 dark:text-yellow-400',
    },
    {
      label: t('metricPh'),
      value: effectiveSensors.ph.toFixed(1),
      target: `${activePlant.ph[0]}–${activePlant.ph[1]}`,
      score: healthMetrics.ph,
      icon: FlaskConical,
      iconColor: 'text-purple-600 dark:text-purple-400',
    },
    {
      label: t('metricEc'),
      value: `${effectiveSensors.ec.toFixed(1)} mS/cm`,
      target: `${activePlant.ec[0]}–${activePlant.ec[1]} mS/cm`,
      score: healthMetrics.ec,
      icon: Zap,
      iconColor: 'text-teal-600 dark:text-teal-400',
    },
  ];

  if (showLoginPage) {
    return (
      <AuthStartingPage
        deviceId={hardwareDeviceId}
        initialHasAccount={hasRegisteredAccount}
        sessionNotice={sessionNotice}
        langCode={langCode}
        onChangeLanguage={(code) => void handleChangeLanguage(code)}
        onBackToApp={closeLoginPage}
        t={t}
        onAuthenticated={(session) => {
          setShuffledStudents((prev) => shuffleTeamMembers(undefined, prev));
          setAuthSession(session);
          setUserProfileImage(session.user.profileImage ?? null);
          if (session.user.preferredLang && session.user.preferredLang !== langCode) {
            void handleChangeLanguage(session.user.preferredLang);
          }
          closeLoginPage();
          setPendingPostLoginSetup(false);
          setPendingWelcomeSplash(false);
          setHasRegisteredAccount(true);
          setSessionNotice('');
          setActiveTab('dashboard');
        }}
      />
    );
  }

  if (authSession && pendingPostLoginSetup) {
    return (
      <PostLoginSetupScreen
        userName={displayUser.name}
        langCode={langCode}
        onChangeLanguage={(code) => void handleChangeLanguage(code)}
        translating={translatingUi}
        userImage={userProfileImage}
        onChangeUserImage={(img) => {
          setUserProfileImage(img);
          void handleSaveProfilePatch({ profileImage: img }).catch(() => {
            // Non-blocking profile photo sync
          });
        }}
        t={t}
        onProceed={() => {
          void handleSaveProfilePatch({
            preferredLang: langCode,
            profileImage: userProfileImage,
          }).catch(() => {
            // Non-blocking sync
          });
          setPendingPostLoginSetup(false);
          setPendingWelcomeSplash(true);
        }}
      />
    );
  }

  if (authSession && pendingWelcomeSplash) {
    return (
      <WelcomeTransitionScreen
        userName={displayUser.name}
        userImage={userProfileImage}
        t={t}
        onComplete={() => {
          setPendingWelcomeSplash(false);
          setActiveTab('dashboard');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F4F8F6] dark:bg-[#0A0F0D] text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-72 border-r border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#0D1411] flex flex-col transform transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 border-b border-emerald-100 dark:border-emerald-900/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AppLogo sizeClass="w-10 h-10" />
            <div>
              <div className="font-bold tracking-tight text-base whitespace-nowrap">
                AGROSMART <span className="text-[#10B981]">V2.5</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                <CheckCircle2 className="w-3 h-3" /> {t('installedApp')}
              </span>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-slate-500 dark:text-slate-400 cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Real-time Plant Health Progress */}
        <div className="mx-4 mt-4 p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#121A16]">
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span className="text-slate-600 dark:text-slate-400">{t('plantHealth')}</span>
            <span className="text-[#10B981] font-mono tabular-nums">{healthMetrics.total} / 100</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 overflow-hidden">
            <div
              className="h-full bg-[#10B981] rounded-full transition-all duration-300"
              style={{ width: `${healthMetrics.total}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-slate-600 dark:text-slate-400 truncate">{activePlant.name}</span>
            <span className={`font-bold ${grade.color}`}>{grade.label}</span>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === 'innovators') {
                    setShuffledStudents((prev) => shuffleTeamMembers(undefined, prev));
                  }
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#10B981]/15 text-emerald-700 dark:text-[#10B981] border border-[#10B981]/30'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${item.badgeCls}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-5 py-3.5 border-t border-emerald-100 dark:border-emerald-900/40 text-xs flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('profile');
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-85 cursor-pointer"
          >
            {userProfileImage ? (
              <img
                src={userProfileImage}
                alt={displayUser.name}
                className="w-8 h-8 rounded-full object-cover border border-[#10B981] shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-[#10B981] shrink-0">
                <User className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">{displayUser.name}</p>
              <p className="text-slate-500 dark:text-slate-400 truncate">
                {authSession
                  ? `${authSession.currentDevice.isMain ? t('mainMobile') : t('linkedMobile')} · ${authSession.devices.length}`
                  : t('directAccessTitle')}
              </p>
            </div>
          </button>
          {authSession ? (
            <button
              onClick={() => {
                setActiveTab('phones');
                setMobileMenuOpen(false);
              }}
              className="text-xs font-semibold text-[#10B981] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('manage')}
            </button>
          ) : (
            <a
              href={loginUrl}
              onClick={(e) => {
                e.preventDefault();
                setMobileMenuOpen(false);
                openLoginPage();
              }}
              className="text-xs font-semibold text-[#10B981] hover:underline whitespace-nowrap shrink-0 inline-flex items-center gap-1"
            >
              <ExternalLink className="w-3 h-3" />
              <span>{t('signIn')}</span>
            </a>
          )}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 border-b border-emerald-200 dark:border-emerald-900/40 bg-white/95 dark:bg-[#0D1411]/95 backdrop-blur px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#121A16] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#121A16]">
              <Leaf className="w-4 h-4 text-[#10B981] shrink-0" />
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                {currentLang.monitoring}:
              </span>
              <select
                value={selectedPlantId}
                onChange={(e) => selectMonitoredPlant(e.target.value, 'Top monitoring selector')}
                aria-label="Active monitored plant"
                className="bg-transparent text-sm font-semibold focus:outline-none cursor-pointer"
              >
                {plants.map((p) => (
                  <option key={p.id} value={p.id} className="bg-white dark:bg-[#121A16] text-slate-900 dark:text-white">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* AgroCard Balance Right Next to Monitoring (Top of Dashboard & All Sections) */}
            <button
              onClick={() => setActiveTab('profile')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/15 hover:border-[#10B981] text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
              title={`${t('agroCardMonthlyLabel')}: ${agroCardState?.monthlyAgroCard ?? 0} · ${t('agroCardAllTimeLabel')}: ${agroCardState?.lifetimeAgroCard ?? 0}`}
              aria-label={`AgroCard: ${agroCardState?.monthlyAgroCard ?? 0}`}
            >
              <Coins className="w-4 h-4 text-[#10B981] shrink-0" />
              <span className="text-emerald-700 dark:text-emerald-400">AgroCard:</span>
              <span className="font-mono tabular-nums text-sm font-bold text-[#10B981]">
                {agroCardState?.monthlyAgroCard ?? 0}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* 22 Scheduled Languages of India + English */}
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#121A16] text-xs">
              {translatingUi ? (
                <Loader2 className="w-3.5 h-3.5 text-[#10B981] animate-spin shrink-0" />
              ) : (
                <Globe className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
              )}
              <select
                value={langCode}
                onChange={(e) => void handleChangeLanguage(e.target.value)}
                aria-label="Select Language"
                className="bg-transparent font-medium focus:outline-none max-w-[148px] cursor-pointer"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-white dark:bg-[#121A16] text-slate-900 dark:text-white">
                    {l.name} ({l.native})
                  </option>
                ))}
              </select>
            </div>

            {/* Bluetooth Connection Pill */}
            <button
              onClick={() => void connectBluetooth()}
              disabled={btStatus === 'connecting'}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70 transition-colors ${
                btStatus === 'connected'
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
                  : btStatus === 'connecting'
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-700 dark:text-amber-300'
                  : 'border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#121A16] hover:border-[#10B981]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  btStatus === 'connected'
                    ? 'bg-emerald-500 animate-pulse'
                    : btStatus === 'connecting'
                    ? 'bg-amber-400 animate-ping'
                    : 'bg-rose-500'
                }`}
              />
              {btStatus === 'connected' ? (
                <>
                  <BluetoothConnected className="w-3.5 h-3.5" />
                  <span>{t('connectedTo')} {btDeviceName}</span>
                </>
              ) : btStatus === 'connecting' ? (
                <>
                  <Bluetooth className="w-3.5 h-3.5" />
                  <span>{t('connecting')}</span>
                </>
              ) : (
                <>
                  <BluetoothOff className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  <span>{t('connectBluetooth')}</span>
                </>
              )}
            </button>

            {/* Demo vs Live Mode Toggle */}
            <button
              onClick={() => setAppMode((m) => (m === 'demo' ? 'live' : 'demo'))}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                appMode === 'demo'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-400'
                  : 'bg-cyan-500/15 border-cyan-500/40 text-cyan-700 dark:text-cyan-400'
              }`}
            >
              {appMode === 'demo' ? t('demoMode') : t('liveBluetooth')}
            </button>

            {/* Notification Bell Shortcut */}
            <button
              onClick={() => setActiveTab('notifications')}
              className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                activeTab === 'notifications'
                  ? 'border-[#10B981] bg-[#10B981]/15 text-emerald-700 dark:text-[#10B981]'
                  : 'border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#121A16] hover:border-[#10B981]'
              }`}
              title={t('notificationsTitle')}
              aria-label={t('notificationsTitle')}
            >
              <Bell className="w-3.5 h-3.5 text-[#10B981]" />
              {unreadNotifCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white font-mono tabular-nums text-[10px] font-bold">
                  {unreadNotifCount}
                </span>
              )}
            </button>

            {/* Separate Account Login Link (when not signed in) */}
            {!authSession && (
              <a
                href={loginUrl}
                onClick={(e) => {
                  e.preventDefault();
                  openLoginPage();
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-[#10B981] text-xs font-semibold whitespace-nowrap shrink-0"
                title={t('openLoginLinkBtn')}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('accountLoginLinkBtn')}</span>
              </a>
            )}

            {/* Profile Shortcut */}
            <button
              onClick={() => setActiveTab('profile')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                activeTab === 'profile'
                  ? 'border-[#10B981] bg-[#10B981]/15 text-emerald-700 dark:text-[#10B981]'
                  : 'border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#121A16] hover:border-[#10B981]'
              }`}
              title={t('navProfile')}
              aria-label={t('navProfile')}
            >
              {userProfileImage ? (
                <img
                  src={userProfileImage}
                  alt={displayUser.name}
                  className="w-4 h-4 rounded-full object-cover"
                />
              ) : (
                <User className="w-3.5 h-3.5 text-[#10B981]" />
              )}
              <span className="hidden sm:inline">{t('navProfile')}</span>
            </button>

            {/* Hardware Wiring Modal Trigger */}
            <button
              onClick={() => setShowWiringModal(true)}
              className="p-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#121A16] hover:border-[#10B981] cursor-pointer"
              title="Hardware Wiring Diagram"
              aria-label="Hardware Wiring Diagram"
            >
              <Cpu className="w-4 h-4 text-[#10B981]" />
            </button>

            {/* Dark/Light Theme Toggle */}
            <button
              onClick={() => setDarkMode((d) => !d)}
              className="p-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#121A16] hover:border-[#10B981] cursor-pointer"
              title="Toggle Dark / Light Theme"
              aria-label="Toggle Dark or Light Theme"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
            </button>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto space-y-6">
          {/* Ask for Browser Notification Permission */}
          {notifPermission === 'default' && !notifBannerDismissed && (
            <section className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <BellRing className="w-5 h-5 text-[#10B981] shrink-0" />
                <div>
                  <p className="text-xs font-bold text-emerald-800 dark:text-[#10B981]">
                    {t('notifPermissionTitle')}
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    {t('notifPermissionPrompt')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void requestNotificationPermission()}
                  className="px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-slate-950 font-bold text-xs cursor-pointer whitespace-nowrap"
                >
                  {t('allowNotificationsBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => setNotifBannerDismissed(true)}
                  className="px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#121A16] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  {t('laterBtn')}
                </button>
              </div>
            </section>
          )}

          {/* Live BT Terminal Plant Readings & Stream visible across all app sections */}
          {activeTab !== 'terminal' && (
            <SharedBtTerminalStrip
              btStatus={btStatus}
              btDeviceName={btDeviceName}
              btError={btError}
              activePlant={activePlant}
              sensors={sensors}
              pumpActive={pumpActive}
              terminalLogs={terminalLogs}
              onConnectBluetooth={() => void connectBluetooth()}
              onConnectSerial={() => void connectSerialPort()}
              onDismissBtError={() => setBtError(null)}
              onRequestStatus={() => void sendBluetoothCommand('STATUS')}
              onOpenTerminal={() => setActiveTab('terminal')}
              t={t}
            />
          )}

          {/* 1. HOME DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="flex items-start gap-4">
                    {userProfileImage && (
                      <img
                        src={userProfileImage}
                        alt={displayUser.name}
                        className="w-14 h-14 rounded-full object-cover border-2 border-[#10B981] shrink-0"
                      />
                    )}
                    <div>
                      <p className="text-xs font-semibold text-emerald-700 dark:text-[#10B981]">
                        {activePlant.name} ({activePlant.scientific}) · {t('statusLabel')}:{' '}
                        {overallNormal ? currentLang.normal : currentLang.attention}
                      </p>
                      <h1 className="text-2xl md:text-3xl font-bold tracking-tight mt-1 text-balance">
                        {t('welcomeUserTitle', { name: displayUser.name })}
                      </h1>
                      <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 mt-0.5">
                        {currentLang.welcome}
                      </p>
                      <p className="mt-1.5 text-sm max-w-2xl text-slate-600 dark:text-slate-400">
                        {t('dashboardDesc', { plant: activePlant.name })}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2.5 shrink-0">
                    <button
                      onClick={() => setActiveTab('detector')}
                      className="px-4 py-2.5 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-slate-950 font-semibold text-sm flex items-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <Activity className="w-4 h-4" /> {t('checkDetectorBtn')}
                    </button>
                    <button
                      onClick={() => setActiveTab('irrigation')}
                      className="px-4 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981] font-semibold text-sm flex items-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <Droplets className="w-4 h-4 text-cyan-600 dark:text-cyan-400" /> {t('waterSupplyBtn')}
                    </button>
                    <button
                      onClick={() => setActiveTab('plants')}
                      className="px-4 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981] font-semibold text-sm flex items-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <Leaf className="w-4 h-4 text-[#10B981]" /> {t('changePlantBtn')}
                    </button>
                  </div>
                </div>
              </section>

              {/* Dashboard BT Terminal Plant Reading + Quick Pump ON/OFF Card */}
              <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold flex items-center gap-2 text-emerald-700 dark:text-[#10B981]">
                      <Terminal className="w-4 h-4" />
                      <span>{t('btLiveFeedTitle')} — {activePlant.name}</span>
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      {pumpActive ? t('pumpStatusOn') : t('pumpStatusOff')} · {t('reservoirTank')}:{' '}
                      <span className="font-mono tabular-nums font-semibold">{reservoirLiters.toFixed(1)} L</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePumpOn}
                      disabled={pumpActive || reservoirLiters < 1}
                      className="px-3.5 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Power className="w-3.5 h-3.5" /> {t('startPump')}
                    </button>
                    <button
                      type="button"
                      onClick={handlePumpOff}
                      disabled={!pumpActive}
                      className="px-3.5 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-50 text-rose-700 dark:text-rose-300 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Square className="w-3.5 h-3.5" /> {t('stopPump')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('terminal')}
                      className="px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981] text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      {t('openFullTerminal')}
                    </button>
                  </div>
                </div>

                <div className="rounded-lg bg-[#060908] p-3 font-mono text-xs text-slate-200 space-y-1 max-h-28 overflow-y-auto">
                  {terminalLogs.slice(-4).map((log) => (
                    <div key={log.id} className="flex gap-2">
                      <span className="text-slate-500 tabular-nums shrink-0">[{log.time}]</span>
                      <span
                        className={`font-semibold shrink-0 w-7 ${
                          log.dir === 'RX'
                            ? 'text-emerald-400'
                            : log.dir === 'TX'
                            ? 'text-cyan-400'
                            : log.dir === 'ERR'
                            ? 'text-rose-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {log.dir}
                      </span>
                      <span className="break-all">{log.text}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* 6 Live Sensor Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {metricCards.map((m) => {
                  const Icon = m.icon;
                  const ok = m.score === 100;
                  return (
                    <article
                      key={m.label}
                      className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className={`p-2.5 rounded-lg bg-[#F4F8F6] dark:bg-[#0A0F0D] ${m.iconColor}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{m.label}</p>
                            <p className="text-2xl font-bold font-mono tabular-nums tracking-tight mt-0.5">
                              {m.value}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`text-xs font-semibold ${
                            ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {ok ? t('optimalTag') : t('checkTag')}
                        </span>
                      </div>

                      <div className="mt-4">
                        <div className="flex justify-between text-xs mb-1.5">
                          <span className="text-slate-500 dark:text-slate-400">{t('targetLabel')}: {m.target}</span>
                          <span className="font-mono tabular-nums font-semibold text-[#10B981]">{m.score}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              ok ? 'bg-[#10B981]' : 'bg-amber-500'
                            }`}
                            style={{ width: `${m.score}%` }}
                          />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* AgroCard & Monthly Garden Status Card */}
              {agroCardState && (
                <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#10B981]">
                        <Coins className="w-4 h-4" />
                        {t('agroCardTitle')}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        · {t('agroCardPlantSlotsLabel')}: {agroCardState.monthlyPlantsAdded}/{agroCardState.plantLimit}
                      </span>
                      {agroCardState.limitUnlocked && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-[#10B981] border border-emerald-500/30">
                          {t('agroCardUnlockReached', { limit: agroCardState.plantLimit })}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {t('agroCardRuleEnroll')} · {t('agroCardRuleGrowth')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="px-3.5 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-xs">
                      <span className="text-slate-500 dark:text-slate-400">{t('agroCardMonthlyLabel')}: </span>
                      <strong className="font-mono tabular-nums text-[#10B981] text-sm">
                        {agroCardState.monthlyAgroCard}
                      </strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('profile')}
                      className="px-3.5 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981] text-xs font-semibold cursor-pointer"
                    >
                      {t('agroCardAllTimeLabel')}:{' '}
                      <span className="font-mono tabular-nums text-[#10B981]">{agroCardState.lifetimeAgroCard}</span>
                    </button>
                    {agroCardState.enrolledPlants.some(
                      (ep) => !ep.creditedGrowthDays.includes(agroCardState.todayKey)
                    ) && (
                      <button
                        type="button"
                        disabled={loggingGrowthId !== null}
                        onClick={async () => {
                          setLoggingGrowthId('all');
                          try {
                            await handleLogPlantGrowth();
                          } finally {
                            setLoggingGrowthId(null);
                          }
                        }}
                        className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 disabled:opacity-55 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {loggingGrowthId === 'all' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        {t('logAllGrowthBtn', {
                          amount:
                            agroCardState.enrolledPlants.filter(
                              (ep) => !ep.creditedGrowthDays.includes(agroCardState.todayKey)
                            ).length * 10,
                        })}
                      </button>
                    )}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* 2. SELECT YOUR PLANT */}
          {activeTab === 'plants' && (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">{t('selectPlantTitle')}</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {t('selectPlantDesc', { count: plants.length })}
                  </p>
                </div>
                <button
                  onClick={() => setShowAddPlantModal(true)}
                  className="px-4 py-2.5 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-slate-950 font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> {t('addCustomPlant')}
                </button>
              </div>

              {/* AgroCard Enrollment & Plant Limit Status */}
              {agroCardState && (
                <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-4 space-y-3">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <div className="flex items-center gap-1.5 font-bold text-[#10B981]">
                        <Coins className="w-4 h-4" />
                        <span>{t('agroCardMonthlyLabel')}:</span>
                        <span className="font-mono tabular-nums text-base">
                          {agroCardState.monthlyAgroCard}
                        </span>
                      </div>
                      <div className="text-slate-600 dark:text-slate-300">
                        {t('agroCardPlantSlotsLabel')}:{' '}
                        <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                          {agroCardState.monthlyPlantsAdded} / {agroCardState.plantLimit}
                        </strong>
                      </div>
                      <div className="text-emerald-700 dark:text-[#10B981] font-semibold flex items-center gap-1">
                        <Award className="w-3.5 h-3.5" />
                        {agroCardState.limitUnlocked
                          ? t('agroCardUnlockReached', { limit: agroCardState.plantLimit })
                          : t('agroCardUnlockRemaining', { remaining: agroCardState.agroCardToUnlock })}
                      </div>
                    </div>

                    {agroCardState.enrolledPlants.some(
                      (ep) => !ep.creditedGrowthDays.includes(agroCardState.todayKey)
                    ) && (
                      <button
                        type="button"
                        disabled={loggingGrowthId !== null}
                        onClick={async () => {
                          setLoggingGrowthId('all');
                          try {
                            await handleLogPlantGrowth();
                          } finally {
                            setLoggingGrowthId(null);
                          }
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 disabled:opacity-55 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 self-start cursor-pointer"
                      >
                        {loggingGrowthId === 'all' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        {t('logAllGrowthBtn', {
                          amount:
                            agroCardState.enrolledPlants.filter(
                              (ep) => !ep.creditedGrowthDays.includes(agroCardState.todayKey)
                            ).length * 10,
                        })}
                      </button>
                    )}
                  </div>

                  <div className="w-full h-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 overflow-hidden">
                    <div
                      className="h-full bg-[#10B981] rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.round((agroCardState.monthlyAgroCard / 300) * 100))}%`,
                      }}
                    />
                  </div>

                  {agroCardNotice && (
                    <p className="text-xs font-semibold text-emerald-700 dark:text-[#10B981]">
                      {agroCardNotice}
                    </p>
                  )}
                  {agroCardError && (
                    <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                      {agroCardError}
                    </p>
                  )}
                </section>
              )}

              {/* Recent Actions Done Across Plants */}
              <RecentPlantActionsCard
                actions={recentPlantActions}
                activePlant={activePlant}
                onClearActions={clearRecentPlantActions}
                onSelectPlant={(plantId) => selectMonitoredPlant(plantId, 'Recent actions log')}
                t={t}
              />

              <div className="flex flex-col lg:flex-row gap-3">
                <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] flex-1">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={plantSearch}
                    onChange={(e) => setPlantSearch(e.target.value)}
                    placeholder={t('searchPlantsPlaceholder')}
                    className="bg-transparent w-full text-sm focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PLANT_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setPlantCategory(cat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                        plantCategory === cat
                          ? 'bg-[#10B981] text-slate-950 border-[#10B981]'
                          : 'border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] text-slate-600 dark:text-slate-400 hover:border-[#10B981]'
                      }`}
                    >
                      {translateCategory(cat)}
                    </button>
                  ))}
                </div>
              </div>

              {filteredPlants.length === 0 ? (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-8 text-center">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {t('noPlantsMatch', { query: plantSearch })}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredPlants.map((plant) => {
                    const isSelected = plant.id === selectedPlantId;
                    const enrolledRecord = agroCardState?.enrolledPlants.find(
                      (ep) => ep.plant.id === plant.id
                    );
                    const loggedToday = Boolean(
                      enrolledRecord &&
                        agroCardState &&
                        enrolledRecord.creditedGrowthDays.includes(agroCardState.todayKey)
                    );
                    const limitReached = Boolean(
                      agroCardState && agroCardState.monthlyPlantsAdded >= agroCardState.plantLimit
                    );
                    return (
                      <article
                        key={plant.id}
                        className={`rounded-xl border p-5 flex flex-col justify-between bg-white dark:bg-[#121A16] ${
                          isSelected
                            ? 'border-[#10B981] ring-1 ring-[#10B981]/40'
                            : 'border-emerald-200 dark:border-emerald-900/40'
                        }`}
                      >
                        <div>
                          {plant.imageUrl && (
                            <div className="mb-3 rounded-lg overflow-hidden border border-emerald-200 dark:border-emerald-900/40 aspect-[16/9] bg-[#0A0F0D]">
                              <img
                                src={plant.imageUrl}
                                alt={plant.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div className="flex items-center justify-between gap-2 text-xs text-emerald-700 dark:text-[#10B981] font-medium">
                            <div className="truncate">
                              {translateCategory(plant.category)} ·{' '}
                              <span className="italic text-slate-500 dark:text-slate-400">{plant.scientific}</span>
                            </div>
                            {enrolledRecord && (
                              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold shrink-0">
                                {t('enrolledBadge')}
                              </span>
                            )}
                          </div>
                          <h3 className="text-lg font-bold mt-1">{plant.name}</h3>

                          <div className="grid grid-cols-2 gap-y-1.5 gap-x-3 mt-4 py-3 border-y border-emerald-100 dark:border-emerald-900/40 text-xs font-mono tabular-nums">
                            <div>
                              <span className="text-slate-500 dark:text-slate-400">{t('idealMoisture')}:</span>{' '}
                              <strong>{plant.moisture[0]}–{plant.moisture[1]}%</strong>
                            </div>
                            <div>
                              <span className="text-slate-500 dark:text-slate-400">{t('idealTemp')}:</span>{' '}
                              <strong>{plant.temp[0]}–{plant.temp[1]}°C</strong>
                            </div>
                            <div>
                              <span className="text-slate-500 dark:text-slate-400">{t('idealSunlight')}:</span>{' '}
                              <strong>{(plant.lux[0] / 1000).toFixed(0)}k–{(plant.lux[1] / 1000).toFixed(0)}k Lux</strong>
                            </div>
                            <div>
                              <span className="text-slate-500 dark:text-slate-400">{t('idealSoilPh')}:</span>{' '}
                              <strong>{plant.ph[0]}–{plant.ph[1]}</strong>
                            </div>
                          </div>

                          <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            <strong className="text-emerald-700 dark:text-[#10B981]">{t('botanicalFactLabel')}:</strong> {plant.fact}
                          </p>
                        </div>

                        <div className="mt-4 space-y-2">
                          <button
                            onClick={() => {
                              selectMonitoredPlant(plant.id, 'Plant catalog');
                              setActiveTab('dashboard');
                            }}
                            className={`w-full py-2.5 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-[#10B981] border border-[#10B981]/40'
                                : 'bg-[#10B981] hover:bg-emerald-600 text-slate-950'
                            }`}
                          >
                            {isSelected ? <Check className="w-4 h-4" /> : <Sprout className="w-4 h-4" />}
                            {isSelected ? t('currentlyMonitoring') : t('monitorPlantBtn', { plant: plant.name })}
                          </button>

                          {!enrolledRecord ? (
                            <button
                              type="button"
                              disabled={enrollingPlantId === plant.id || limitReached}
                              onClick={async () => {
                                setEnrollingPlantId(plant.id);
                                try {
                                  await handleEnrollPlant(plant);
                                } catch (err) {
                                  setAgroCardError(
                                    err instanceof Error ? err.message : 'Unable to enroll plant.'
                                  );
                                } finally {
                                  setEnrollingPlantId(null);
                                }
                              }}
                              className="w-full py-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981] disabled:opacity-50 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              {enrollingPlantId === plant.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10B981]" />
                              ) : (
                                <Coins className="w-3.5 h-3.5 text-[#10B981]" />
                              )}
                              <span>{t('enrollPlantBtn')}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={loggedToday || loggingGrowthId === enrolledRecord.id}
                              onClick={async () => {
                                setLoggingGrowthId(enrolledRecord.id);
                                try {
                                  await handleLogPlantGrowth(enrolledRecord.id);
                                } finally {
                                  setLoggingGrowthId(null);
                                }
                              }}
                              className="w-full py-2 rounded-lg border border-cyan-300 dark:border-cyan-900/60 bg-cyan-500/10 text-cyan-800 dark:text-cyan-300 disabled:opacity-60 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              {loggingGrowthId === enrolledRecord.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Sparkles className="w-3.5 h-3.5" />
                              )}
                              <span>{loggedToday ? t('growthLoggedToday') : t('logGrowthBtn')}</span>
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 3. REQUIREMENT DETECTOR */}
          {activeTab === 'detector' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 text-xs font-semibold">
                    <span className="text-emerald-700 dark:text-[#10B981]">{t('coreDetector')}</span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span
                      className={
                        overallNormal
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }
                    >
                      {t('statusLabel')}: {overallNormal ? currentLang.normal : currentLang.attention}
                    </span>
                  </div>
                  <h2 className="text-2xl font-bold mt-1">{t('detectorTitle', { plant: activePlant.name })}</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {t('detectorSubtitle', { plant: activePlant.name })}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setSimSensors({ ...sensors });
                    setActiveTab('simulation');
                  }}
                  className="px-4 py-2.5 rounded-lg text-sm font-semibold border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981] flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sliders className="w-4 h-4 text-[#10B981]" />
                  {t('openSimLabBtn')}
                </button>
              </section>

              {/* Actionable Diagnostic Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {diagnostics.map((d) => {
                  const done = !!completedAdvice[d.key];
                  return (
                    <article
                      key={d.key}
                      className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            {d.ok ? (
                              <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0" />
                            ) : (
                              <AlertTriangle className="w-5 h-5 text-amber-500 dark:text-amber-400 shrink-0" />
                            )}
                            <h3 className="font-bold">{d.label}</h3>
                          </div>
                          <p className="text-xs mt-1 text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                            {t('readingLabel')}: <strong className="text-slate-900 dark:text-slate-100">{d.value}</strong> · {t('targetLabel')}:{' '}
                            {d.target}
                          </p>
                        </div>

                        <span
                          className={`text-xs font-bold whitespace-nowrap ${
                            d.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {d.ok ? t('normalTag') : d.low ? t('tooLow') : t('tooHigh')}
                        </span>
                      </div>

                      <p className={`mt-3 text-sm leading-relaxed ${done ? 'line-through opacity-50' : ''}`}>
                        {d.advice}
                      </p>

                      {!d.ok && (
                        <label className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-[#10B981] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={done}
                            onChange={() => {
                              const nextDone = !done;
                              setCompletedAdvice((prev) => ({ ...prev, [d.key]: nextDone }));
                              recordPlantAction({
                                plantId: activePlant.id,
                                plantName: activePlant.name,
                                category: 'detector',
                                title: nextDone
                                  ? `Completed ${d.label} Care Action`
                                  : `Reopened ${d.label} Care Action`,
                                detail: `${d.label}: ${d.value} (Target: ${d.target}).`,
                              });
                            }}
                            className="rounded accent-[#10B981]"
                          />
                          {t('markCompleted')}
                        </label>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3B. STUDENT SIMULATION LAB (Dedicated Section) */}
          {activeTab === 'simulation' && (
            <StudentSimulationLabView
              activePlant={activePlant}
              liveSensors={sensors}
              simSensors={simSensors}
              setSimSensors={setSimSensors}
              healthMetrics={healthMetrics}
              diagnostics={diagnostics}
              currentLang={currentLang}
              t={t}
            />
          )}

          {/* 4. WATER SUPPLY & IRRIGATION */}
          {activeTab === 'irrigation' && (
            <IrrigationView
              activePlant={activePlant}
              sensors={sensors}
              irrigationMode={irrigationMode}
              setIrrigationMode={(mode) => {
                setIrrigationMode(mode);
                recordPlantAction({
                  plantId: activePlant.id,
                  plantName: activePlant.name,
                  category: 'irrigation',
                  title: `Switched to ${mode === 'auto' ? 'Smart Auto' : 'Manual'} Irrigation`,
                  detail: `Updated watering mode for ${activePlant.name}.`,
                });
              }}
              reservoirLiters={reservoirLiters}
              onRefillReservoir={() => {
                setReservoirLiters(200);
                recordPlantAction({
                  plantId: activePlant.id,
                  plantName: activePlant.name,
                  category: 'irrigation',
                  title: 'Refilled Water Reservoir (200 L)',
                  detail: `Water tank restored to 100% capacity for ${activePlant.name}.`,
                });
              }}
              waterSource={waterSource}
              setWaterSource={(src) => {
                setWaterSource(src);
                recordPlantAction({
                  plantId: activePlant.id,
                  plantName: activePlant.name,
                  category: 'irrigation',
                  title: `Changed Water Source to ${src}`,
                  detail: `Updated supply source for ${activePlant.name}.`,
                });
              }}
              pumpActive={pumpActive}
              onPumpOn={handlePumpOn}
              onPumpOff={handlePumpOff}
              pulseSecondsLeft={pulseSecondsLeft}
              onTriggerWaterPulse={triggerWaterPulse}
              litersSaved={litersSaved}
              terminalLogs={terminalLogs}
              onSendCommand={(cmd) => void sendBluetoothCommand(cmd)}
              t={t}
            />
          )}

          {/* 4B. PLANT NOTIFICATIONS & ALERTS */}
          {activeTab === 'notifications' && (
            <NotificationsView
              activePlant={activePlant}
              notifications={notifications}
              permission={notifPermission}
              onRequestPermission={requestNotificationPermission}
              onSendTestNotification={() =>
                pushPlantNotification(
                  {
                    plantId: activePlant.id,
                    plantName: activePlant.name,
                    metricKey: 'bt',
                    severity: 'info',
                    title: `${activePlant.name} — AGROSMART Alert Test`,
                    message: `Live check: Soil moisture ${sensors.moisture.toFixed(1)}%, Temp ${sensors.temp.toFixed(1)}°C, Sunlight ${Math.round(sensors.lux).toLocaleString()} Lux.`,
                    actionType: 'open_detector',
                  },
                  true
                )
              }
              onScanPlantNeeds={() => emitPlantNeedNotifications(true)}
              onMarkAllRead={() =>
                setNotifications((prev) => prev.map((item) => ({ ...item, read: true })))
              }
              onMarkRead={(id) =>
                setNotifications((prev) =>
                  prev.map((item) => (item.id === id ? { ...item, read: true } : item))
                )
              }
              onClearAll={() => setNotifications([])}
              onNotificationAction={handleNotificationAction}
              t={t}
            />
          )}

          {/* 5. SENSOR MONITORING & BLUETOOTH SERIAL TERMINAL */}
          {activeTab === 'terminal' && (
            <BluetoothTerminalView
              btStatus={btStatus}
              btTransport={btTransport}
              btDeviceName={btDeviceName}
              btError={btError}
              serialBaudRate={serialBaudRate}
              btLineEnding={btLineEnding}
              localEcho={localEcho}
              onChangeSerialBaudRate={setSerialBaudRate}
              onChangeBtLineEnding={setBtLineEnding}
              onChangeLocalEcho={setLocalEcho}
              onConnectBluetooth={() => void connectBluetooth()}
              onConnectSerial={() => void connectSerialPort()}
              onDismissBtError={() => setBtError(null)}
              sensors={sensors}
              terminalLogs={terminalLogs}
              onClearLogs={() => setTerminalLogs([])}
              onExportLogs={exportLogs}
              onSendCommand={(cmd) => void sendBluetoothCommand(cmd)}
              onSimulatePacket={parseSensorLine}
              t={t}
            />
          )}

          {/* 5B. SENSORS & THEIR PRICE */}
          {activeTab === 'sensors' && (
            <SensorsCatalogView t={t} onOpenWiringModal={() => setShowWiringModal(true)} />
          )}

          {/* 6. PLANT HEALTH REPORT */}
          {activeTab === 'report' && (
            <HealthReportView
              activePlant={activePlant}
              sensors={effectiveSensors}
              healthMetrics={healthMetrics}
              litersSaved={litersSaved}
              ownerName={displayUser.name}
              ownerPhone={displayUser.phone}
              onSaveReport={handleSaveReport}
              t={t}
            />
          )}

          {/* 7. PLANT CARE ASSISTANT */}
          {activeTab === 'assistant' && (
            <PlantCareAssistantView
              authToken={authSession?.token ?? ''}
              onSessionExpired={handleSessionExpired}
              activePlant={activePlant}
              sensors={effectiveSensors}
              healthScore={healthMetrics.total}
              currentLang={currentLang}
              issueLabels={issueList.map((i) => `${i.label} (${i.low ? 'low' : 'high'})`)}
              t={t}
            />
          )}

          {/* 8. LEARN TO GROW */}
          {activeTab === 'learn' && <LearnToGrowView t={t} />}

          {/* 9. STUDENT INNOVATORS */}
          {activeTab === 'innovators' && <StudentInnovatorsView students={shuffledStudents} t={t} />}

          {/* 9B. PROFILE & SAVED PDF REPORTS */}
          {activeTab === 'profile' && (
            <ProfileView
              user={displayUser}
              isGuest={!authSession}
              loginUrl={loginUrl}
              onOpenLogin={openLoginPage}
              isMainMobile={authSession ? authSession.currentDevice.isMain : true}
              userImage={userProfileImage}
              langCode={langCode}
              translatingUi={translatingUi}
              activePlant={activePlant}
              sensors={effectiveSensors}
              healthMetrics={healthMetrics}
              litersSaved={litersSaved}
              savedReports={savedReports}
              agroCardState={agroCardState}
              onLogPlantGrowth={handleLogPlantGrowth}
              onChangeLanguage={(code) => void handleChangeLanguage(code)}
              onUpdateProfilePhoto={async (dataUrl) => {
                await handleSaveProfilePatch({ profileImage: dataUrl });
              }}
              onChangePhoneNumber={handleChangePhoneNumber}
              onSaveReport={handleSaveReport}
              onDeleteReport={handleDeleteReport}
              t={t}
            />
          )}

          {/* 10. PHONE MANAGEMENT */}
          {activeTab === 'phones' && (
            <PhoneManagementView
              user={authSession?.user ?? null}
              currentDevice={authSession?.currentDevice ?? null}
              devices={authSession?.devices ?? []}
              loginUrl={loginUrl}
              onOpenLogin={openLoginPage}
              onRefreshDevices={refreshDevices}
              onRemoveDevice={removeOtherDevice}
              onLogout={handleLogout}
              t={t}
            />
          )}

          {/* 11. ABOUT OUR PROJECT */}
          {activeTab === 'about' && <AboutProjectView t={t} />}
        </main>
      </div>

      {/* Modals */}
      <HardwareWiringModal open={showWiringModal} t={t} onClose={() => setShowWiringModal(false)} />
      <AddCustomPlantModal
        open={showAddPlantModal}
        authToken={authSession?.token ?? ''}
        monthlyPlantsAdded={agroCardState?.monthlyPlantsAdded ?? 0}
        plantLimit={agroCardState?.plantLimit ?? 20}
        monthlyAgroCard={agroCardState?.monthlyAgroCard ?? 0}
        t={t}
        onClose={() => setShowAddPlantModal(false)}
        onAddPlant={async (newPlant) => {
          await handleEnrollPlant(newPlant, true);
          setSelectedPlantId(newPlant.id);
        }}
      />
    </div>
  );
}
