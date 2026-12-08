import type {
  AgroCardMonthlySummary,
  AgroCardState,
  AgroCardTransaction,
  EnrolledPlantRecord,
  MobileDeviceInfo,
  PlantProfile,
  ReportPeriod,
  SavedHealthReport,
  SensorReadings,
} from '../types/agrosmart';
import { CATEGORY_DEFAULT_RANGES, lookupBotanicalByName } from '../data/agrosmart';
import { EN_UI_STRINGS, PRELOADED_TRANSLATIONS } from '../data/translations';

export interface SafeJsonResult<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data: T;
  fromLocalFallback?: boolean;
}

const LOCAL_STORE_KEY = 'agrosmart_local_store_v1';
const MAX_STORED_DEVICE_HISTORY = 50;
const AGROCARD_PER_PLANT_ENROLL = 20;
const AGROCARD_PER_PLANT_DAY_GROWTH = 10;
const BASE_PLANT_LIMIT = 20;
const AGROCARD_UNLOCK_THRESHOLD = 300;
const VALID_CATEGORIES = new Set<PlantProfile['category']>([
  'Vegetable',
  'Herb',
  'Flowering',
  'Indoor Foliage',
  'Medicinal',
  'Succulent',
]);
const VALID_REPORT_PERIODS = new Set<ReportPeriod>(['24h', '7d', 'monthly', 'yearly']);

interface LocalDeviceRecord {
  id: string;
  name: string;
  isMain: boolean;
  tokenHash: string;
  createdAt: string;
  lastActiveAt: string;
}

interface LocalUserRecord {
  id: string;
  name: string;
  phone: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
  profileImage?: string | null;
  preferredLang?: string;
  reports?: SavedHealthReport[];
  agroCardMonthKey?: string;
  monthlyAgroCard?: number;
  lifetimeAgroCard?: number;
  monthlyPlantsAdded?: number;
  enrolledPlants?: EnrolledPlantRecord[];
  agroCardLedger?: AgroCardTransaction[];
  agroCardMonthlyArchive?: AgroCardMonthlySummary[];
  devices: LocalDeviceRecord[];
}

interface LocalStore {
  users: LocalUserRecord[];
}

function loadLocalStore(): LocalStore {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORE_KEY);
    if (!raw) return { users: [] };
    const parsed = JSON.parse(raw) as LocalStore;
    if (Array.isArray(parsed?.users)) return parsed;
  } catch {
    // Ignore corrupt local store
  }
  return { users: [] };
}

function saveLocalStore(store: LocalStore): void {
  try {
    window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota errors
  }
}

function randomId(prefix = ''): string {
  const core =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return prefix ? `${prefix}-${core}` : core;
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback when subtle crypto is unavailable in non-secure contexts
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.includes('@')) return null;
  const digits = raw.replace(/[^\d]/g, '');
  if (digits.length < 7 || digits.length > 15) return null;
  return digits;
}

function sanitizeDevices(devices: LocalDeviceRecord[]): MobileDeviceInfo[] {
  return devices.map((d) => ({
    id: d.id,
    name: d.name,
    isMain: d.isMain,
    createdAt: d.createdAt,
    lastActiveAt: d.lastActiveAt,
    activeSession: Boolean(d.tokenHash),
  }));
}

function sanitizeUser(user: LocalUserRecord) {
  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    profileImage: user.profileImage || null,
    preferredLang: user.preferredLang || 'en-IN',
  };
}

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function calculatePlantLimit(monthlyAgroCard: number): number {
  if (monthlyAgroCard < AGROCARD_UNLOCK_THRESHOLD) return BASE_PLANT_LIMIT;
  return BASE_PLANT_LIMIT + Math.floor(monthlyAgroCard / AGROCARD_UNLOCK_THRESHOLD) * 15;
}

function syncUserAgroCard(user: LocalUserRecord): { changed: boolean; state: AgroCardState } {
  let changed = false;
  const now = new Date();
  const todayKey = toDateKey(now);
  const monthKey = todayKey.slice(0, 7);

  if (!Array.isArray(user.enrolledPlants)) {
    user.enrolledPlants = [];
    changed = true;
  }
  if (!Array.isArray(user.agroCardLedger)) {
    user.agroCardLedger = [];
    changed = true;
  }
  if (!Array.isArray(user.agroCardMonthlyArchive)) {
    user.agroCardMonthlyArchive = [];
    changed = true;
  }
  if (typeof user.lifetimeAgroCard !== 'number') {
    user.lifetimeAgroCard = user.agroCardLedger.reduce((sum, tx) => sum + tx.amount, 0);
    changed = true;
  }
  if (typeof user.monthlyAgroCard !== 'number') {
    user.monthlyAgroCard = 0;
    changed = true;
  }
  if (typeof user.monthlyPlantsAdded !== 'number') {
    user.monthlyPlantsAdded = 0;
    changed = true;
  }

  if (!user.agroCardMonthKey) {
    user.agroCardMonthKey = monthKey;
    changed = true;
  } else if (user.agroCardMonthKey !== monthKey) {
    const prevMonth = user.agroCardMonthKey;
    if (!user.agroCardMonthlyArchive.some((a) => a.monthKey === prevMonth)) {
      const growthDays = user.agroCardLedger.filter(
        (tx) => tx.monthKey === prevMonth && tx.type === 'growth'
      ).length;
      user.agroCardMonthlyArchive.unshift({
        monthKey: prevMonth,
        agroCardEarned: user.monthlyAgroCard,
        plantsEnrolledCount: user.monthlyPlantsAdded,
        growthDaysLogged: growthDays,
        peakLimit: calculatePlantLimit(user.monthlyAgroCard),
      });
      user.agroCardMonthlyArchive = user.agroCardMonthlyArchive.slice(0, 36);
    }
    user.agroCardMonthKey = monthKey;
    user.monthlyAgroCard = 0;
    user.monthlyPlantsAdded = 0;
    changed = true;
  }

  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterdayKey = toDateKey(yesterday);
  for (const enrolled of user.enrolledPlants) {
    if (!Array.isArray(enrolled.creditedGrowthDays)) {
      enrolled.creditedGrowthDays = [];
      changed = true;
    }
    const startKey = enrolled.enrolledAt.slice(0, 10);
    if (startKey <= yesterdayKey) {
      const startDate = new Date(`${startKey}T00:00:00`);
      if (!Number.isNaN(startDate.getTime())) {
        const minDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 60);
        const cursor = startDate > minDate ? new Date(startDate) : new Date(minDate);
        let guard = 0;
        while (toDateKey(cursor) <= yesterdayKey && guard < 62) {
          guard += 1;
          const dKey = toDateKey(cursor);
          const mKey = dKey.slice(0, 7);
          if (!enrolled.creditedGrowthDays.includes(dKey)) {
            enrolled.creditedGrowthDays.push(dKey);
            user.lifetimeAgroCard += AGROCARD_PER_PLANT_DAY_GROWTH;
            if (mKey === monthKey) {
              user.monthlyAgroCard += AGROCARD_PER_PLANT_DAY_GROWTH;
            } else {
              const archived = user.agroCardMonthlyArchive.find((a) => a.monthKey === mKey);
              if (archived) {
                archived.agroCardEarned += AGROCARD_PER_PLANT_DAY_GROWTH;
                archived.growthDaysLogged += 1;
              }
            }
            user.agroCardLedger.unshift({
              id: randomId('ac'),
              monthKey: mKey,
              dateKey: dKey,
              type: 'growth',
              amount: AGROCARD_PER_PLANT_DAY_GROWTH,
              plantId: enrolled.plant.id,
              plantName: enrolled.plant.name,
              createdAt: new Date().toISOString(),
            });
            changed = true;
          }
          cursor.setDate(cursor.getDate() + 1);
        }
      }
    }
  }

  if (user.agroCardLedger.length > 400) {
    user.agroCardLedger = user.agroCardLedger.slice(0, 400);
    changed = true;
  }

  const plantLimit = calculatePlantLimit(user.monthlyAgroCard);
  return {
    changed,
    state: {
      monthKey,
      todayKey,
      monthlyAgroCard: user.monthlyAgroCard,
      lifetimeAgroCard: user.lifetimeAgroCard,
      monthlyPlantsAdded: user.monthlyPlantsAdded,
      totalEnrolledPlants: user.enrolledPlants.length,
      plantLimit,
      limitUnlocked: plantLimit > BASE_PLANT_LIMIT,
      agroCardToUnlock: Math.max(0, AGROCARD_UNLOCK_THRESHOLD - user.monthlyAgroCard),
      enrolledPlants: user.enrolledPlants,
      ledger: user.agroCardLedger,
      monthlyArchive: user.agroCardMonthlyArchive,
    },
  };
}

function sanitizeRange(raw: unknown, fallback: [number, number]): [number, number] {
  if (!Array.isArray(raw) || raw.length < 2) return fallback;
  const a = Number(raw[0]);
  const b = Number(raw[1]);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return fallback;
  return [Math.min(a, b), Math.max(a, b)];
}

async function resolveAuth(headers?: HeadersInit) {
  let authHeader = '';
  if (headers instanceof Headers) {
    authHeader = headers.get('Authorization') || headers.get('authorization') || '';
  } else if (Array.isArray(headers)) {
    const match = headers.find(([k]) => k.toLowerCase() === 'authorization');
    authHeader = match?.[1] || '';
  } else if (headers) {
    const rec = headers as Record<string, string>;
    authHeader = rec.Authorization || rec.authorization || '';
  }
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const store = loadLocalStore();
  for (const user of store.users) {
    const device = user.devices.find((d) => d.tokenHash && d.tokenHash === tokenHash);
    if (device) {
      return { user, currentDevice: device, store };
    }
  }
  return null;
}

function parseBody(init?: RequestInit): Record<string, unknown> {
  if (typeof init?.body !== 'string') return {};
  try {
    const parsed = JSON.parse(init.body);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function handleLocalApiFallback<T>(
  url: string,
  init?: RequestInit
): Promise<SafeJsonResult<T>> {
  const method = (init?.method || 'GET').toUpperCase();
  const pathname = url.split('?')[0];
  const body = parseBody(init);
  const reply = (status: number, payload: Record<string, unknown>): SafeJsonResult<T> => ({
    ok: status >= 200 && status < 300,
    status,
    data: payload as T,
    fromLocalFallback: true,
  });

  if (pathname === '/api/auth/status' && method === 'GET') {
    const store = loadLocalStore();
    return reply(200, {
      hasRegisteredAccount: store.users.length > 0,
      registeredCount: store.users.length,
    });
  }

  if (pathname === '/api/auth/register' && method === 'POST') {
    const { name, phone, password, deviceId, deviceName } = body;
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) {
      return reply(400, { error: 'Please enter your full name (2 to 60 characters).' });
    }
    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone) {
      return reply(400, { error: 'Please enter a valid phone number (7 to 15 digits).' });
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      return reply(400, { error: 'Password must be at least 6 characters.' });
    }
    if (typeof deviceId !== 'string' || !deviceId.trim()) {
      return reply(400, { error: 'Missing valid device identifier.' });
    }
    const cleanDeviceId = deviceId.trim();
    const cleanDeviceName =
      typeof deviceName === 'string' && deviceName.trim() ? deviceName.trim().slice(0, 60) : 'Main Mobile';
    const store = loadLocalStore();
    const existingUser = store.users.find((u) => u.phone === cleanPhone);
    if (existingUser) {
      const checkHash = await sha256Hex(`${existingUser.salt}:${password}`);
      if (checkHash === existingUser.passwordHash) {
        const now = new Date().toISOString();
        const token = randomId('tok') + randomId();
        const tokenHash = await sha256Hex(token);
        let device = existingUser.devices.find((d) => d.id === cleanDeviceId);
        if (device) {
          device.tokenHash = tokenHash;
          device.name = cleanDeviceName;
          device.lastActiveAt = now;
        } else {
          device = {
            id: cleanDeviceId,
            name: cleanDeviceName,
            isMain: existingUser.devices.length === 0,
            tokenHash,
            createdAt: now,
            lastActiveAt: now,
          };
          existingUser.devices.push(device);
        }
        if (existingUser.devices.length > MAX_STORED_DEVICE_HISTORY) {
          existingUser.devices = existingUser.devices
            .sort((a, b) => (a.isMain !== b.isMain ? (a.isMain ? -1 : 1) : b.lastActiveAt.localeCompare(a.lastActiveAt)))
            .slice(0, MAX_STORED_DEVICE_HISTORY);
        }
        saveLocalStore(store);
        return reply(200, {
          token,
          user: sanitizeUser(existingUser),
          currentDevice: sanitizeDevices([device])[0],
          devices: sanitizeDevices(existingUser.devices),
        });
      }
      return reply(409, {
        error: 'This phone number is already registered. Please sign in with your password.',
      });
    }

    const salt = randomId('salt');
    const passwordHash = await sha256Hex(`${salt}:${password}`);
    const token = randomId('tok') + randomId();
    const tokenHash = await sha256Hex(token);
    const now = new Date().toISOString();

    const mainDevice: LocalDeviceRecord = {
      id: deviceId.trim(),
      name: typeof deviceName === 'string' && deviceName.trim() ? deviceName.trim().slice(0, 60) : 'Main Mobile',
      isMain: true,
      tokenHash,
      createdAt: now,
      lastActiveAt: now,
    };

    const newUser: LocalUserRecord = {
      id: randomId('usr'),
      name: name.trim(),
      phone: cleanPhone,
      salt,
      passwordHash,
      createdAt: now,
      devices: [mainDevice],
    };

    store.users.push(newUser);
    saveLocalStore(store);

    return reply(201, {
      token,
      user: sanitizeUser(newUser),
      currentDevice: sanitizeDevices([mainDevice])[0],
      devices: sanitizeDevices(newUser.devices),
    });
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const { phone, password, deviceId, deviceName } = body;
    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone || typeof password !== 'string') {
      return reply(400, { error: 'Phone number and password are required.' });
    }
    if (typeof deviceId !== 'string' || !deviceId.trim()) {
      return reply(400, { error: 'Missing valid device identifier.' });
    }
    const store = loadLocalStore();
    const user = store.users.find((u) => u.phone === cleanPhone);
    if (!user) {
      return reply(401, { error: 'Invalid phone number or password.' });
    }
    const checkHash = await sha256Hex(`${user.salt}:${password}`);
    if (checkHash !== user.passwordHash) {
      return reply(401, { error: 'Invalid phone number or password.' });
    }

    const cleanDeviceId = deviceId.trim();
    const cleanDeviceName =
      typeof deviceName === 'string' && deviceName.trim() ? deviceName.trim().slice(0, 60) : 'Mobile Device';
    const now = new Date().toISOString();
    const token = randomId('tok') + randomId();
    const tokenHash = await sha256Hex(token);

    let device = user.devices.find((d) => d.id === cleanDeviceId);
    if (device) {
      device.tokenHash = tokenHash;
      device.name = cleanDeviceName;
      device.lastActiveAt = now;
    } else {
      device = {
        id: cleanDeviceId,
        name: cleanDeviceName,
        isMain: user.devices.length === 0,
        tokenHash,
        createdAt: now,
        lastActiveAt: now,
      };
      user.devices.push(device);
    }
    if (user.devices.length > MAX_STORED_DEVICE_HISTORY) {
      user.devices = user.devices
        .sort((a, b) => (a.isMain !== b.isMain ? (a.isMain ? -1 : 1) : b.lastActiveAt.localeCompare(a.lastActiveAt)))
        .slice(0, MAX_STORED_DEVICE_HISTORY);
    }
    saveLocalStore(store);

    return reply(200, {
      token,
      user: sanitizeUser(user),
      currentDevice: sanitizeDevices([device])[0],
      devices: sanitizeDevices(user.devices),
    });
  }

  if (pathname === '/api/auth/forgot-password' && method === 'POST') {
    const { name, phone, newPassword, confirmPassword } = body;
    const cleanPhone = normalizePhone(phone);
    if (typeof name !== 'string' || name.trim().length < 2) {
      return reply(400, { error: 'Please enter your registered full name.' });
    }
    if (!cleanPhone) {
      return reply(400, { error: 'Please enter a valid registered phone number (7 to 15 digits).' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return reply(400, { error: 'New password must be at least 6 characters.' });
    }
    if (newPassword !== confirmPassword) {
      return reply(400, { error: 'New password and confirmation password do not match.' });
    }
    const store = loadLocalStore();
    const user = store.users.find((u) => u.phone === cleanPhone);
    if (!user || user.name.trim().toLowerCase() !== name.trim().toLowerCase()) {
      return reply(401, {
        error: 'Could not verify account details. Check your registered full name and phone number.',
      });
    }
    const newSalt = randomId('salt');
    user.salt = newSalt;
    user.passwordHash = await sha256Hex(`${newSalt}:${newPassword}`);
    for (const d of user.devices) {
      d.tokenHash = '';
    }
    saveLocalStore(store);
    return reply(200, {
      ok: true,
      message: 'Password reset successfully. Please sign in with your new password.',
    });
  }

  if (pathname === '/api/plant-lookup' && method === 'POST') {
    const query = typeof body.plantName === 'string' ? body.plantName.trim() : '';
    const match = query ? lookupBotanicalByName(query) : null;
    if (match) {
      return reply(200, {
        scientific: match.scientific,
        category: match.category,
        fact: match.fact,
        moistureMin: match.moisture[0],
        moistureMax: match.moisture[1],
        tempMin: match.temp[0],
        tempMax: match.temp[1],
        humidityMin: match.humidity[0],
        humidityMax: match.humidity[1],
        luxMin: match.lux[0],
        luxMax: match.lux[1],
        phMin: match.ph[0],
        phMax: match.ph[1],
        ecMin: match.ec[0],
        ecMax: match.ec[1],
      });
    }
    const cat = CATEGORY_DEFAULT_RANGES.Vegetable;
    return reply(200, {
      scientific: query ? `${query} (Botanical Cultivar)` : 'Custom botanical cultivar',
      category: 'Vegetable',
      fact: 'Calibrated optimal ranges applied automatically.',
      moistureMin: cat.moisture[0],
      moistureMax: cat.moisture[1],
      tempMin: cat.temp[0],
      tempMax: cat.temp[1],
      humidityMin: cat.humidity[0],
      humidityMax: cat.humidity[1],
      luxMin: cat.lux[0],
      luxMax: cat.lux[1],
      phMin: cat.ph[0],
      phMax: cat.ph[1],
      ecMin: cat.ec[0],
      ecMax: cat.ec[1],
    });
  }

  if (pathname === '/api/translate-ui' && method === 'POST') {
    const code = typeof body.langCode === 'string' ? body.langCode.trim() : 'en-IN';
    const preloaded = PRELOADED_TRANSLATIONS[code] || {};
    const merged: Record<string, string> = { ...EN_UI_STRINGS };
    for (const [k, v] of Object.entries(preloaded)) {
      if (typeof v === 'string' && v.trim()) merged[k] = v;
    }
    return reply(200, { translations: merged });
  }

  if (pathname === '/api/assistant' && method === 'POST') {
    const plant = (body.plant ?? {}) as Partial<PlantProfile>;
    const sensors = (body.sensors ?? {}) as Partial<SensorReadings>;
    const issues = Array.isArray(body.issues) ? body.issues.filter((x): x is string => typeof x === 'string') : [];
    const plantName = typeof plant.name === 'string' ? plant.name : 'your plant';
    const score = typeof body.healthScore === 'number' ? body.healthScore : 80;
    const moisture = typeof sensors.moisture === 'number' ? `${sensors.moisture.toFixed(1)}%` : '--';
    const temp = typeof sensors.temp === 'number' ? `${sensors.temp.toFixed(1)}°C` : '--';
    const ph = typeof sensors.ph === 'number' ? sensors.ph.toFixed(1) : '--';
    const issueSummary =
      issues.length > 0
        ? `Attention needed on: ${issues.join(', ')}.`
        : 'All 6 monitored parameters are currently within optimal botanical bounds.';
    return reply(200, {
      reply: `${plantName} Health Index is ${score}/100 (Moisture ${moisture}, Temp ${temp}, Soil pH ${ph}). ${issueSummary}`,
    });
  }

  // Remaining routes require bearer auth
  const auth = await resolveAuth(init?.headers);
  if (!auth) {
    return reply(401, { error: 'Authentication required. Please sign in.' });
  }

  if (pathname === '/api/auth/me' && method === 'GET') {
    auth.currentDevice.lastActiveAt = new Date().toISOString();
    saveLocalStore(auth.store);
    return reply(200, {
      user: sanitizeUser(auth.user),
      currentDevice: sanitizeDevices([auth.currentDevice])[0],
      devices: sanitizeDevices(auth.user.devices),
    });
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    if (auth.currentDevice.isMain) {
      auth.currentDevice.tokenHash = '';
    } else {
      auth.user.devices = auth.user.devices.filter((d) => d.id !== auth.currentDevice.id);
    }
    saveLocalStore(auth.store);
    return reply(200, { ok: true });
  }

  if (pathname.startsWith('/api/devices/') && method === 'DELETE') {
    if (!auth.currentDevice.isMain) {
      return reply(403, { error: 'Only the Main Mobile can remove other connected mobiles.' });
    }
    const targetId = decodeURIComponent(pathname.slice('/api/devices/'.length));
    if (!targetId || targetId === auth.currentDevice.id) {
      return reply(400, { error: 'Invalid device selection.' });
    }
    auth.user.devices = auth.user.devices.filter((d) => d.id !== targetId);
    saveLocalStore(auth.store);
    return reply(200, { devices: sanitizeDevices(auth.user.devices) });
  }

  if (pathname === '/api/auth/phone' && method === 'PUT') {
    const { currentPassword, newPhone } = body;
    if (typeof currentPassword !== 'string' || !currentPassword) {
      return reply(400, { error: 'Current password is required to change your phone number.' });
    }
    const cleanNewPhone = normalizePhone(newPhone);
    if (!cleanNewPhone) {
      return reply(400, { error: 'Please enter a valid new phone number (7 to 15 digits).' });
    }
    const checkHash = await sha256Hex(`${auth.user.salt}:${currentPassword}`);
    if (checkHash !== auth.user.passwordHash) {
      return reply(401, { error: 'Current password is incorrect.' });
    }
    if (auth.store.users.some((u) => u.id !== auth.user.id && u.phone === cleanNewPhone)) {
      return reply(409, { error: 'That phone number is already linked to another account.' });
    }
    auth.user.phone = cleanNewPhone;
    saveLocalStore(auth.store);
    return reply(200, { user: sanitizeUser(auth.user) });
  }

  if (pathname === '/api/auth/profile' && method === 'PUT') {
    const { name, profileImage, preferredLang } = body;
    if (typeof name === 'string' && name.trim().length >= 2) {
      auth.user.name = name.trim().slice(0, 60);
    }
    if (profileImage !== undefined) {
      auth.user.profileImage = typeof profileImage === 'string' && profileImage ? profileImage : null;
    }
    if (typeof preferredLang === 'string' && preferredLang) {
      auth.user.preferredLang = preferredLang;
    }
    saveLocalStore(auth.store);
    return reply(200, { user: sanitizeUser(auth.user) });
  }

  if (pathname === '/api/reports' && method === 'GET') {
    return reply(200, { reports: auth.user.reports ?? [] });
  }

  if (pathname === '/api/reports' && method === 'POST') {
    const period =
      typeof body.period === 'string' && VALID_REPORT_PERIODS.has(body.period as ReportPeriod)
        ? (body.period as ReportPeriod)
        : '24h';
    const plantName = typeof body.plantName === 'string' ? body.plantName.trim().slice(0, 80) : '';
    if (!plantName) return reply(400, { error: 'Plant name is required to save a report.' });
    const s = (body.sensors ?? {}) as Partial<SensorReadings>;
    const f = (body.factorScores ?? {}) as Record<string, unknown>;
    const report: SavedHealthReport = {
      id: randomId('rep'),
      title:
        typeof body.title === 'string' && body.title.trim()
          ? body.title.trim().slice(0, 140)
          : `${plantName} (${period.toUpperCase()}) Health Report`,
      plantName,
      scientific: typeof body.scientific === 'string' ? body.scientific.trim().slice(0, 120) : '',
      period,
      healthScore: Math.round(Math.min(100, Math.max(0, Number(body.healthScore) || 0))),
      grade: typeof body.grade === 'string' ? body.grade.trim().slice(0, 32) : 'Optimal',
      sensors: {
        moisture: Number(s.moisture) || 0,
        temp: Number(s.temp) || 0,
        humidity: Number(s.humidity) || 0,
        lux: Number(s.lux) || 0,
        ph: Number(s.ph) || 0,
        ec: Number(s.ec) || 0,
      },
      factorScores: {
        moisture: Math.round(Number(f.moisture) || 0),
        lux: Math.round(Number(f.lux) || 0),
        temp: Math.round(Number(f.temp) || 0),
        humidity: Math.round(Number(f.humidity) || 0),
        ph: Math.round(Number(f.ph) || 0),
      },
      litersSaved: Number(body.litersSaved) || 0,
      createdAt: new Date().toISOString(),
      chartPoints: Array.isArray(body.chartPoints) ? (body.chartPoints as SavedHealthReport['chartPoints']) : [],
    };
    const existing = Array.isArray(auth.user.reports) ? auth.user.reports : [];
    auth.user.reports = [report, ...existing].slice(0, 50);
    saveLocalStore(auth.store);
    return reply(201, { report, reports: auth.user.reports });
  }

  if (pathname.startsWith('/api/reports/') && method === 'DELETE') {
    const targetId = decodeURIComponent(pathname.slice('/api/reports/'.length));
    auth.user.reports = (auth.user.reports ?? []).filter((r) => r.id !== targetId);
    saveLocalStore(auth.store);
    return reply(200, { reports: auth.user.reports });
  }

  if (pathname === '/api/agrocard' && method === 'GET') {
    const synced = syncUserAgroCard(auth.user);
    if (synced.changed) saveLocalStore(auth.store);
    return reply(200, { agroCard: synced.state });
  }

  if (pathname === '/api/plants/enroll' && method === 'POST') {
    const syncedBefore = syncUserAgroCard(auth.user);
    const plant = body.plant as Partial<PlantProfile> | undefined;
    if (!plant || typeof plant !== 'object') {
      return reply(400, { error: 'Plant details are required to enroll.' });
    }
    const rawName = typeof plant.name === 'string' ? plant.name.trim().slice(0, 80) : '';
    if (rawName.length < 2) {
      return reply(400, { error: 'Please enter a valid plant name (at least 2 characters).' });
    }
    if (syncedBefore.state.monthlyPlantsAdded >= syncedBefore.state.plantLimit) {
      return reply(403, {
        error: `Monthly limit of ${syncedBefore.state.plantLimit} plants reached. Reach 300 AgroCard this month to exceed the 20-plant limit.`,
      });
    }
    const rawId =
      typeof plant.id === 'string' && plant.id.trim()
        ? plant.id.trim().slice(0, 80)
        : `${rawName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;
    if ((auth.user.enrolledPlants ?? []).some((e) => e.plant.id === rawId)) {
      return reply(409, { error: `${rawName} is already enrolled in your garden.` });
    }
    const category =
      plant.category && VALID_CATEGORIES.has(plant.category) ? plant.category : 'Vegetable';
    const cleanPlant: PlantProfile = {
      id: rawId,
      name: rawName,
      scientific:
        typeof plant.scientific === 'string' && plant.scientific.trim()
          ? plant.scientific.trim().slice(0, 120)
          : 'Custom botanical cultivar',
      category,
      moisture: sanitizeRange(plant.moisture, [45, 70]),
      temp: sanitizeRange(plant.temp, [18, 28]),
      humidity: sanitizeRange(plant.humidity, [45, 70]),
      lux: sanitizeRange(plant.lux, [15000, 40000]),
      ph: sanitizeRange(plant.ph, [6.0, 7.0]),
      ec: sanitizeRange(plant.ec, [1.0, 2.0]),
      fact:
        typeof plant.fact === 'string' && plant.fact.trim()
          ? plant.fact.trim().slice(0, 320)
          : 'Enrolled plant monitored via AGROSMART V2.5.',
      ...(typeof plant.imageUrl === 'string' && plant.imageUrl.trim() ? { imageUrl: plant.imageUrl.trim() } : {}),
    };
    const nowIso = new Date().toISOString();
    const enrolledRecord: EnrolledPlantRecord = {
      id: randomId('enr'),
      plant: cleanPlant,
      enrolledAt: nowIso,
      enrolledMonth: syncedBefore.state.monthKey,
      creditedGrowthDays: [],
    };
    auth.user.enrolledPlants!.unshift(enrolledRecord);
    auth.user.monthlyPlantsAdded = (auth.user.monthlyPlantsAdded ?? 0) + 1;
    auth.user.monthlyAgroCard = (auth.user.monthlyAgroCard ?? 0) + AGROCARD_PER_PLANT_ENROLL;
    auth.user.lifetimeAgroCard = (auth.user.lifetimeAgroCard ?? 0) + AGROCARD_PER_PLANT_ENROLL;
    auth.user.agroCardLedger!.unshift({
      id: randomId('ac'),
      monthKey: syncedBefore.state.monthKey,
      dateKey: syncedBefore.state.todayKey,
      type: 'enrollment',
      amount: AGROCARD_PER_PLANT_ENROLL,
      plantId: cleanPlant.id,
      plantName: cleanPlant.name,
      createdAt: nowIso,
    });
    const syncedAfter = syncUserAgroCard(auth.user);
    saveLocalStore(auth.store);
    return reply(201, { enrolledPlant: enrolledRecord, agroCard: syncedAfter.state });
  }

  if (pathname === '/api/agrocard/growth' && method === 'POST') {
    const synced = syncUserAgroCard(auth.user);
    const todayKey = synced.state.todayKey;
    const monthKey = synced.state.monthKey;
    const targetId =
      typeof body.enrolledPlantId === 'string' && body.enrolledPlantId.trim()
        ? body.enrolledPlantId.trim()
        : null;
    const candidates = (auth.user.enrolledPlants ?? []).filter((e) =>
      targetId ? e.id === targetId || e.plant.id === targetId : true
    );
    if (targetId && candidates.length === 0) {
      return reply(404, { error: 'Enrolled plant not found.' });
    }
    let creditedCount = 0;
    const nowIso = new Date().toISOString();
    for (const enrolled of candidates) {
      if (!enrolled.creditedGrowthDays.includes(todayKey)) {
        enrolled.creditedGrowthDays.push(todayKey);
        auth.user.monthlyAgroCard = (auth.user.monthlyAgroCard ?? 0) + AGROCARD_PER_PLANT_DAY_GROWTH;
        auth.user.lifetimeAgroCard = (auth.user.lifetimeAgroCard ?? 0) + AGROCARD_PER_PLANT_DAY_GROWTH;
        auth.user.agroCardLedger!.unshift({
          id: randomId('ac'),
          monthKey,
          dateKey: todayKey,
          type: 'growth',
          amount: AGROCARD_PER_PLANT_DAY_GROWTH,
          plantId: enrolled.plant.id,
          plantName: enrolled.plant.name,
          createdAt: nowIso,
        });
        creditedCount += 1;
      }
    }
    const syncedAfter = syncUserAgroCard(auth.user);
    if (creditedCount > 0 || synced.changed || syncedAfter.changed) {
      saveLocalStore(auth.store);
    }
    return reply(200, {
      creditedCount,
      amountCredited: creditedCount * AGROCARD_PER_PLANT_DAY_GROWTH,
      agroCard: syncedAfter.state,
    });
  }

  return reply(404, { error: 'API endpoint is unavailable in static preview.' });
}

export async function apiFetchJson<T = Record<string, unknown>>(
  url: string,
  init?: RequestInit
): Promise<SafeJsonResult<T>> {
  const safeLocalFallback = async (): Promise<SafeJsonResult<T>> => {
    try {
      return await handleLocalApiFallback<T>(url, init);
    } catch {
      return {
        ok: false,
        status: 500,
        data: { error: 'Unable to process request locally.' } as T,
        fromLocalFallback: true,
      };
    }
  };

  try {
    const response = await fetch(url, init);
    const rawText = await response.text();
    const trimmed = rawText.trim();
    const contentType = (response.headers.get('content-type') || '').toLowerCase();

    if (trimmed) {
      try {
        const parsed = JSON.parse(trimmed) as T;
        if (parsed && typeof parsed === 'object') {
          return {
            ok: response.ok,
            status: response.status,
            data: parsed,
          };
        }
      } catch {
        // Non-JSON response (e.g., static host 404 "The page could not be found" or HTML fallback)
      }
    }

    if (
      url.startsWith('/api/') ||
      response.status === 404 ||
      response.status === 405 ||
      response.status >= 500 ||
      !contentType.includes('application/json')
    ) {
      return await safeLocalFallback();
    }

    return {
      ok: response.ok,
      status: response.status,
      data: { error: 'Unexpected non-JSON server response.' } as T,
    };
  } catch {
    return await safeLocalFallback();
  }
}
