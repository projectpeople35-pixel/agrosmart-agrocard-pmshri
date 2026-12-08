import 'dotenv/config';
import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const STORE_PATH = path.resolve(__dirname, '.agrosmart-users.json');
const MAX_STORED_DEVICE_HISTORY = 50;

interface DeviceRecord {
  id: string;
  name: string;
  isMain: boolean;
  tokenHash: string;
  createdAt: string;
  lastActiveAt: string;
}

interface SavedReportRecord {
  id: string;
  title: string;
  plantName: string;
  scientific: string;
  period: '24h' | '7d' | 'monthly' | 'yearly';
  healthScore: number;
  grade: string;
  sensors: {
    moisture: number;
    temp: number;
    humidity: number;
    lux: number;
    ph: number;
    ec: number;
  };
  factorScores: {
    moisture: number;
    lux: number;
    temp: number;
    humidity: number;
    ph: number;
  };
  litersSaved: number;
  createdAt: string;
  chartPoints: Array<{ label: string; health: number; moisture: number }>;
}

interface ServerPlantProfile {
  id: string;
  name: string;
  scientific: string;
  category: 'Vegetable' | 'Herb' | 'Flowering' | 'Indoor Foliage' | 'Medicinal' | 'Succulent';
  moisture: [number, number];
  temp: [number, number];
  humidity: [number, number];
  lux: [number, number];
  ph: [number, number];
  ec: [number, number];
  fact: string;
  imageUrl?: string;
}

interface ServerAgroCardTransaction {
  id: string;
  monthKey: string;
  dateKey: string;
  type: 'enrollment' | 'growth';
  amount: number;
  plantId: string;
  plantName: string;
  createdAt: string;
}

interface ServerAgroCardMonthlySummary {
  monthKey: string;
  agroCardEarned: number;
  plantsEnrolledCount: number;
  growthDaysLogged: number;
  peakLimit: number;
}

interface ServerEnrolledPlant {
  id: string;
  plant: ServerPlantProfile;
  enrolledAt: string;
  enrolledMonth: string;
  creditedGrowthDays: string[];
}

interface UserRecord {
  id: string;
  name: string;
  phone: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
  profileImage?: string | null;
  preferredLang?: string;
  reports?: SavedReportRecord[];
  agroCardMonthKey?: string;
  monthlyAgroCard?: number;
  lifetimeAgroCard?: number;
  monthlyPlantsAdded?: number;
  enrolledPlants?: ServerEnrolledPlant[];
  agroCardLedger?: ServerAgroCardTransaction[];
  agroCardMonthlyArchive?: ServerAgroCardMonthlySummary[];
  devices: DeviceRecord[];
}

interface AuthStore {
  users: UserRecord[];
}

interface AuthenticatedRequest extends Request {
  auth?: {
    user: UserRecord;
    currentDevice: DeviceRecord;
    store: AuthStore;
  };
}

function loadStore(): AuthStore {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { users: [] };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as AuthStore;
    if (Array.isArray(parsed?.users)) {
      return parsed;
    }
  } catch {
    // Fallback to clean store if unreadable
  }
  return { users: [] };
}

function saveStore(store: AuthStore): void {
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), { encoding: 'utf-8', mode: 0o600 });
}

function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  if (raw.includes('@')) return null;
  const digits = raw.replace(/[^\d]/g, '');
  if (digits.length < 7 || digits.length > 15) return null;
  return digits;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const actualBuf = Buffer.from(hashPassword(password, salt), 'hex');
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function issueToken(): { token: string; tokenHash: string } {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, tokenHash: hashToken(token) };
}

function sanitizeDevices(devices: DeviceRecord[]) {
  return devices.map((d) => ({
    id: d.id,
    name: d.name,
    isMain: d.isMain,
    createdAt: d.createdAt,
    lastActiveAt: d.lastActiveAt,
    activeSession: Boolean(d.tokenHash),
  }));
}

function sanitizeUser(user: UserRecord) {
  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    profileImage: user.profileImage || null,
    preferredLang: user.preferredLang || 'en-IN',
  };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Invalid session token.' });
    return;
  }

  const tokenHash = hashToken(token);
  const store = loadStore();

  for (const user of store.users) {
    const device = user.devices.find((d) => d.tokenHash && d.tokenHash === tokenHash);
    if (device) {
      req.auth = { user, currentDevice: device, store };
      next();
      return;
    }
  }

  res.status(401).json({ error: 'Session expired or this mobile was removed by the Main Mobile.' });
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  const ALLOWED_UI_LANGS: Record<string, string> = {
    'en-IN': 'English',
    'hi-IN': 'Hindi',
    'bn-IN': 'Bengali',
    'te-IN': 'Telugu',
    'mr-IN': 'Marathi',
    'ta-IN': 'Tamil',
    'ur-IN': 'Urdu',
    'gu-IN': 'Gujarati',
    'kn-IN': 'Kannada',
    'ml-IN': 'Malayalam',
    'or-IN': 'Odia',
    'pa-IN': 'Punjabi',
    'as-IN': 'Assamese',
    'mai-IN': 'Maithili',
    'sat-IN': 'Santali',
    'ks-IN': 'Kashmiri',
    'ne-IN': 'Nepali',
    'kok-IN': 'Konkani',
    'sd-IN': 'Sindhi',
    'doi-IN': 'Dogri',
    'mni-IN': 'Manipuri',
    'brx-IN': 'Bodo',
    'sa-IN': 'Sanskrit',
  };
  const SAFE_IMAGE_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;
  const VALID_REPORT_PERIODS = new Set(['24h', '7d', 'monthly', 'yearly']);

  app.get('/api/auth/status', (_req, res) => {
    const store = loadStore();
    res.json({
      hasRegisteredAccount: store.users.length > 0,
      registeredCount: store.users.length,
    });
  });

  // One-time registration per phone number; registers first mobile as Main Mobile
  app.post('/api/auth/register', (req, res) => {
    const { name, phone, password, deviceId, deviceName } = req.body ?? {};

    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) {
      res.status(400).json({ error: 'Please enter your full name (2 to 60 characters).' });
      return;
    }
    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone) {
      res.status(400).json({ error: 'Please enter a valid phone number (7 to 15 digits).' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    if (typeof deviceId !== 'string' || !deviceId.trim() || deviceId.length > 80) {
      res.status(400).json({ error: 'Missing valid device identifier.' });
      return;
    }
    const cleanDeviceName =
      typeof deviceName === 'string' && deviceName.trim()
        ? deviceName.trim().slice(0, 60)
        : 'Main Mobile';

    const cleanDeviceId = deviceId.trim();
    const store = loadStore();
    const existingUser = store.users.find((u) => u.phone === cleanPhone);
    if (existingUser) {
      if (verifyPassword(password, existingUser.salt, existingUser.passwordHash)) {
        const now = new Date().toISOString();
        const { token, tokenHash } = issueToken();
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
        saveStore(store);
        res.json({
          token,
          user: sanitizeUser(existingUser),
          currentDevice: sanitizeDevices([device])[0],
          devices: sanitizeDevices(existingUser.devices),
        });
        return;
      }
      res.status(409).json({
        error: 'This phone number is already registered. Please sign in with your password.',
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);
    const { token, tokenHash } = issueToken();
    const now = new Date().toISOString();

    const mainDevice: DeviceRecord = {
      id: deviceId.trim(),
      name: cleanDeviceName,
      isMain: true,
      tokenHash,
      createdAt: now,
      lastActiveAt: now,
    };

    const newUser: UserRecord = {
      id: crypto.randomUUID(),
      name: name.trim(),
      phone: cleanPhone,
      salt,
      passwordHash,
      createdAt: now,
      devices: [mainDevice],
    };

    store.users.push(newUser);
    saveStore(store);

    res.status(201).json({
      token,
      user: sanitizeUser(newUser),
      currentDevice: sanitizeDevices([mainDevice])[0],
      devices: sanitizeDevices(newUser.devices),
    });
  });

  // Sign in using phone number + password (unlimited devices/sessions allowed)
  app.post('/api/auth/login', (req, res) => {
    const { phone, password, deviceId, deviceName } = req.body ?? {};
    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone || typeof password !== 'string') {
      res.status(400).json({ error: 'Phone number and password are required.' });
      return;
    }
    if (typeof deviceId !== 'string' || !deviceId.trim() || deviceId.length > 80) {
      res.status(400).json({ error: 'Missing valid device identifier.' });
      return;
    }

    const store = loadStore();
    const user = store.users.find((u) => u.phone === cleanPhone);
    if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid phone number or password.' });
      return;
    }

    const cleanDeviceId = deviceId.trim();
    const cleanDeviceName =
      typeof deviceName === 'string' && deviceName.trim()
        ? deviceName.trim().slice(0, 60)
        : 'Mobile Device';
    const now = new Date().toISOString();
    const { token, tokenHash } = issueToken();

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

    saveStore(store);

    res.json({
      token,
      user: sanitizeUser(user),
      currentDevice: sanitizeDevices([device])[0],
      devices: sanitizeDevices(user.devices),
    });
  });

  const resetAttemptMap = new Map<string, { count: number; resetAt: number }>();
  const RESET_WINDOW_MS = 15 * 60 * 1000;
  const MAX_RESET_ATTEMPTS = 5;

  // Forgot Password: verify registered full name + phone number, rotate salt/hash, and invalidate active sessions
  app.post('/api/auth/forgot-password', (req, res) => {
    const { name, phone, newPassword, confirmPassword } = req.body ?? {};
    const cleanPhone = normalizePhone(phone);
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) {
      res.status(400).json({ error: 'Please enter your registered full name.' });
      return;
    }
    if (!cleanPhone) {
      res.status(400).json({ error: 'Please enter a valid registered phone number (7 to 15 digits).' });
      return;
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 6 and 128 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'New password and confirmation password do not match.' });
      return;
    }

    const attemptKey = `${req.ip || 'unknown'}:${cleanPhone}`;
    const nowMs = Date.now();
    if (resetAttemptMap.size > 500) {
      for (const [k, v] of resetAttemptMap.entries()) {
        if (nowMs >= v.resetAt) resetAttemptMap.delete(k);
      }
    }
    const record = resetAttemptMap.get(attemptKey);
    if (record && nowMs < record.resetAt && record.count >= MAX_RESET_ATTEMPTS) {
      res.status(429).json({ error: 'Too many failed reset attempts. Please try again in 15 minutes.' });
      return;
    }

    const store = loadStore();
    const user = store.users.find((u) => u.phone === cleanPhone);
    const nameMatches = Boolean(user && user.name.trim().toLowerCase() === name.trim().toLowerCase());

    if (!user || !nameMatches) {
      const nextCount = record && nowMs < record.resetAt ? record.count + 1 : 1;
      const nextResetAt = record && nowMs < record.resetAt ? record.resetAt : nowMs + RESET_WINDOW_MS;
      resetAttemptMap.set(attemptKey, { count: nextCount, resetAt: nextResetAt });
      res.status(401).json({
        error: 'Could not verify account details. Check your registered full name and phone number.',
      });
      return;
    }

    resetAttemptMap.delete(attemptKey);

    const newSalt = crypto.randomBytes(16).toString('hex');
    user.salt = newSalt;
    user.passwordHash = hashPassword(newPassword, newSalt);
    // Invalidate all existing session tokens across devices after a password reset
    for (const d of user.devices) {
      d.tokenHash = '';
    }
    saveStore(store);

    res.json({
      ok: true,
      message: 'Password reset successfully. Please sign in with your new password.',
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const auth = req.auth!;
    auth.currentDevice.lastActiveAt = new Date().toISOString();
    saveStore(auth.store);

    res.json({
      user: sanitizeUser(auth.user),
      currentDevice: sanitizeDevices([auth.currentDevice])[0],
      devices: sanitizeDevices(auth.user.devices),
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    const auth = req.auth!;
    if (auth.currentDevice.isMain) {
      auth.currentDevice.tokenHash = '';
    } else {
      auth.user.devices = auth.user.devices.filter((d) => d.id !== auth.currentDevice.id);
    }
    saveStore(auth.store);
    res.json({ ok: true });
  });

  // Main Mobile can remove any other mobile device
  app.delete('/api/devices/:deviceId', requireAuth, (req: AuthenticatedRequest, res) => {
    const auth = req.auth!;
    if (!auth.currentDevice.isMain) {
      res.status(403).json({ error: 'Only the Main Mobile can remove other connected mobiles.' });
      return;
    }

    const targetId = String(req.params.deviceId || '').trim();
    if (!targetId) {
      res.status(400).json({ error: 'Target device ID is required.' });
      return;
    }
    if (targetId === auth.currentDevice.id) {
      res.status(400).json({ error: 'You cannot remove the Main Mobile.' });
      return;
    }

    const exists = auth.user.devices.some((d) => d.id === targetId);
    if (!exists) {
      res.status(404).json({ error: 'Mobile device not found.' });
      return;
    }

    auth.user.devices = auth.user.devices.filter((d) => d.id !== targetId);
    saveStore(auth.store);

    res.json({
      devices: sanitizeDevices(auth.user.devices),
    });
  });

  // Update registered phone number (requires current password verification)
  app.put('/api/auth/phone', requireAuth, (req: AuthenticatedRequest, res) => {
    const auth = req.auth!;
    const { currentPassword, newPhone } = req.body ?? {};
    if (typeof currentPassword !== 'string' || !currentPassword) {
      res.status(400).json({ error: 'Current password is required to change your phone number.' });
      return;
    }
    const cleanNewPhone = normalizePhone(newPhone);
    if (!cleanNewPhone) {
      res.status(400).json({ error: 'Please enter a valid new phone number (7 to 15 digits).' });
      return;
    }
    if (!verifyPassword(currentPassword, auth.user.salt, auth.user.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    if (auth.store.users.some((u) => u.id !== auth.user.id && u.phone === cleanNewPhone)) {
      res.status(409).json({ error: 'That phone number is already linked to another account.' });
      return;
    }

    auth.user.phone = cleanNewPhone;
    saveStore(auth.store);
    res.json({ user: sanitizeUser(auth.user) });
  });

  // Update user profile photo, preferred language, or display name
  app.put('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const auth = req.auth!;
    const { name, profileImage, preferredLang } = req.body ?? {};

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) {
        res.status(400).json({ error: 'Name must be between 2 and 60 characters.' });
        return;
      }
      auth.user.name = name.trim();
    }

    if (profileImage !== undefined) {
      if (profileImage === null || profileImage === '') {
        auth.user.profileImage = null;
      } else if (
        typeof profileImage === 'string' &&
        profileImage.length <= 350000 &&
        SAFE_IMAGE_DATA_URL_RE.test(profileImage)
      ) {
        auth.user.profileImage = profileImage;
      } else {
        res.status(400).json({ error: 'Profile photo must be a valid JPEG, PNG, or WebP image under 350KB.' });
        return;
      }
    }

    if (preferredLang !== undefined) {
      if (typeof preferredLang !== 'string' || !ALLOWED_UI_LANGS[preferredLang]) {
        res.status(400).json({ error: 'Unsupported language selection.' });
        return;
      }
      auth.user.preferredLang = preferredLang;
    }

    saveStore(auth.store);
    res.json({ user: sanitizeUser(auth.user) });
  });

  // Saved PDF Health Reports Archive (24h, 7d, Monthly, Yearly)
  app.get('/api/reports', requireAuth, (req: AuthenticatedRequest, res) => {
    const auth = req.auth!;
    res.json({ reports: auth.user.reports ?? [] });
  });

  app.post('/api/reports', requireAuth, (req: AuthenticatedRequest, res) => {
    const auth = req.auth!;
    const body = req.body ?? {};
    const period = typeof body.period === 'string' && VALID_REPORT_PERIODS.has(body.period)
      ? (body.period as SavedReportRecord['period'])
      : '24h';
    const plantName = typeof body.plantName === 'string' ? body.plantName.trim().slice(0, 80) : '';
    const scientific = typeof body.scientific === 'string' ? body.scientific.trim().slice(0, 120) : '';
    const title = typeof body.title === 'string' && body.title.trim()
      ? body.title.trim().slice(0, 140)
      : `${plantName || 'Plant'} (${period.toUpperCase()}) Health Report`;

    if (!plantName) {
      res.status(400).json({ error: 'Plant name is required to save a report.' });
      return;
    }

    const s = body.sensors ?? {};
    const f = body.factorScores ?? {};
    const chartPoints = Array.isArray(body.chartPoints)
      ? body.chartPoints
          .slice(0, 31)
          .filter(
            (p: unknown): p is { label: string; health: number; moisture: number } =>
              Boolean(p) &&
              typeof (p as { label?: unknown }).label === 'string' &&
              typeof (p as { health?: unknown }).health === 'number' &&
              typeof (p as { moisture?: unknown }).moisture === 'number'
          )
          .map((p: { label: string; health: number; moisture: number }) => ({
            label: p.label.slice(0, 24),
            health: Math.round(Math.min(100, Math.max(0, p.health))),
            moisture: Math.round(Math.min(100, Math.max(0, p.moisture))),
          }))
      : [];

    const report: SavedReportRecord = {
      id: `rep-${crypto.randomUUID()}`,
      title,
      plantName,
      scientific,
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
      chartPoints,
    };

    const existing = Array.isArray(auth.user.reports) ? auth.user.reports : [];
    auth.user.reports = [report, ...existing].slice(0, 50);
    saveStore(auth.store);

    res.status(201).json({ report, reports: auth.user.reports });
  });

  app.delete('/api/reports/:reportId', requireAuth, (req: AuthenticatedRequest, res) => {
    const auth = req.auth!;
    const targetId = String(req.params.reportId || '').trim();
    const existing = Array.isArray(auth.user.reports) ? auth.user.reports : [];
    auth.user.reports = existing.filter((r) => r.id !== targetId);
    saveStore(auth.store);
    res.json({ reports: auth.user.reports });
  });

  // =========================================================================
  // AGROCARD CREDITS ENGINE (1 Plant = 20, 10 Plants = 200, 1 Plant-Day = 10)
  // Base limit = 20 plants; 300+ AgroCard exceeds 20; resets monthly; Profile keeps all
  // =========================================================================
  const AGROCARD_PER_PLANT_ENROLL = 20;
  const AGROCARD_PER_PLANT_DAY_GROWTH = 10;
  const BASE_PLANT_LIMIT = 20;
  const AGROCARD_UNLOCK_THRESHOLD = 300;
  const VALID_PLANT_CATEGORIES = new Set<ServerPlantProfile['category']>([
    'Vegetable',
    'Herb',
    'Flowering',
    'Indoor Foliage',
    'Medicinal',
    'Succulent',
  ]);

  function toDateKey(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function calculatePlantLimit(monthlyAgroCard: number): number {
    if (monthlyAgroCard < AGROCARD_UNLOCK_THRESHOLD) {
      return BASE_PLANT_LIMIT;
    }
    return BASE_PLANT_LIMIT + Math.floor(monthlyAgroCard / AGROCARD_UNLOCK_THRESHOLD) * 15;
  }

  function syncUserAgroCard(user: UserRecord) {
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

    // Monthly reset: archive completed month, then start fresh for new calendar month
    if (!user.agroCardMonthKey) {
      user.agroCardMonthKey = monthKey;
      changed = true;
    } else if (user.agroCardMonthKey !== monthKey) {
      const prevMonth = user.agroCardMonthKey;
      const alreadyArchived = user.agroCardMonthlyArchive.some((a) => a.monthKey === prevMonth);
      if (!alreadyArchived) {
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

    // Auto-accrue +10 AgroCard per plant for each completed calendar day since enrollment (up to yesterday)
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
          // Bound lookback to 60 days so old accounts stay fast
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
                id: `ac-${crypto.randomUUID()}`,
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

  app.get('/api/agrocard', requireAuth, (req: AuthenticatedRequest, res) => {
    const auth = req.auth!;
    const synced = syncUserAgroCard(auth.user);
    if (synced.changed) {
      saveStore(auth.store);
    }
    res.json({ agroCard: synced.state });
  });

  app.post('/api/plants/enroll', requireAuth, (req: AuthenticatedRequest, res) => {
    const auth = req.auth!;
    const syncedBefore = syncUserAgroCard(auth.user);
    const { plant } = req.body ?? {};
    if (!plant || typeof plant !== 'object') {
      res.status(400).json({ error: 'Plant details are required to enroll.' });
      return;
    }

    const rawName = typeof plant.name === 'string' ? plant.name.trim().slice(0, 80) : '';
    if (rawName.length < 2) {
      res.status(400).json({ error: 'Please enter a valid plant name (at least 2 characters).' });
      return;
    }

    if (syncedBefore.state.monthlyPlantsAdded >= syncedBefore.state.plantLimit) {
      res.status(403).json({
        error: `Monthly limit of ${syncedBefore.state.plantLimit} plants reached. Reach 300 AgroCard this month (+20/plant & +10/day growth) to exceed the 20-plant limit.`,
      });
      return;
    }

    const rawId =
      typeof plant.id === 'string' && plant.id.trim()
        ? plant.id.trim().slice(0, 80)
        : `${rawName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;

    const alreadyEnrolled = (auth.user.enrolledPlants ?? []).some((e) => e.plant.id === rawId);
    if (alreadyEnrolled) {
      res.status(409).json({ error: `${rawName} is already enrolled in your garden.` });
      return;
    }

    const category = VALID_PLANT_CATEGORIES.has(plant.category)
      ? (plant.category as ServerPlantProfile['category'])
      : 'Vegetable';

    let safeImageUrl: string | undefined;
    if (typeof plant.imageUrl === 'string' && plant.imageUrl.trim()) {
      const candidate = plant.imageUrl.trim();
      if (candidate.length <= 450000 && SAFE_IMAGE_DATA_URL_RE.test(candidate)) {
        safeImageUrl = candidate;
      } else {
        res.status(400).json({ error: 'Plant photo must be a valid JPEG, PNG, or WebP image under 450KB.' });
        return;
      }
    }

    const cleanPlant: ServerPlantProfile = {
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
      ...(safeImageUrl ? { imageUrl: safeImageUrl } : {}),
    };

    const nowIso = new Date().toISOString();
    const enrolledRecord: ServerEnrolledPlant = {
      id: `enr-${crypto.randomUUID()}`,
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
      id: `ac-${crypto.randomUUID()}`,
      monthKey: syncedBefore.state.monthKey,
      dateKey: syncedBefore.state.todayKey,
      type: 'enrollment',
      amount: AGROCARD_PER_PLANT_ENROLL,
      plantId: cleanPlant.id,
      plantName: cleanPlant.name,
      createdAt: nowIso,
    });

    const syncedAfter = syncUserAgroCard(auth.user);
    saveStore(auth.store);

    res.status(201).json({
      enrolledPlant: enrolledRecord,
      agroCard: syncedAfter.state,
    });
  });

  app.post('/api/agrocard/growth', requireAuth, (req: AuthenticatedRequest, res) => {
    const auth = req.auth!;
    const synced = syncUserAgroCard(auth.user);
    const todayKey = synced.state.todayKey;
    const monthKey = synced.state.monthKey;
    const targetId =
      typeof req.body?.enrolledPlantId === 'string' && req.body.enrolledPlantId.trim()
        ? req.body.enrolledPlantId.trim()
        : null;

    const candidates = (auth.user.enrolledPlants ?? []).filter((e) =>
      targetId ? e.id === targetId || e.plant.id === targetId : true
    );

    if (targetId && candidates.length === 0) {
      res.status(404).json({ error: 'Enrolled plant not found.' });
      return;
    }

    let creditedCount = 0;
    const nowIso = new Date().toISOString();

    for (const enrolled of candidates) {
      if (!enrolled.creditedGrowthDays.includes(todayKey)) {
        enrolled.creditedGrowthDays.push(todayKey);
        auth.user.monthlyAgroCard = (auth.user.monthlyAgroCard ?? 0) + AGROCARD_PER_PLANT_DAY_GROWTH;
        auth.user.lifetimeAgroCard = (auth.user.lifetimeAgroCard ?? 0) + AGROCARD_PER_PLANT_DAY_GROWTH;
        auth.user.agroCardLedger!.unshift({
          id: `ac-${crypto.randomUUID()}`,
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
      saveStore(auth.store);
    }

    res.json({
      creditedCount,
      amountCredited: creditedCount * AGROCARD_PER_PLANT_DAY_GROWTH,
      agroCard: syncedAfter.state,
    });
  });

  app.post('/api/assistant', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add your key in Settings > Secrets to enable AI plant care replies.',
      });
      return;
    }

    const { message, plant, sensors, healthScore, languageName, languageCode, issues } = req.body ?? {};
    if (typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Please enter a question for the Plant Care Assistant.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = [
        'You are the AGROSMART Plant Care Assistant, a concise, practical agronomist and botany tutor.',
        `Always reply naturally in ${typeof languageName === 'string' ? languageName : 'English'} (${typeof languageCode === 'string' ? languageCode : 'en-IN'}).`,
        'Use the live sensor context provided to give specific, actionable advice in 2 to 4 clear sentences (no markdown headers or code blocks).',
        'If a parameter is out of range, explain why it affects the plant (e.g., yellow leaves, root oxygenation, nutrient lockout) and give one immediate fix.',
      ].join(' ');

      const contextBlock = [
        `Active Plant: ${plant?.name ?? 'Unknown'} (${plant?.scientific ?? ''})`,
        `Ideal Ranges -> Moisture: ${plant?.moisture?.join('–')}%, Temp: ${plant?.temp?.join('–')}°C, Humidity: ${plant?.humidity?.join('–')}%, Sunlight: ${plant?.lux?.join('–')} Lux, pH: ${plant?.ph?.join('–')}, EC: ${plant?.ec?.join('–')} mS/cm`,
        `Live Sensor Readings -> Moisture: ${sensors?.moisture}%, Temp: ${sensors?.temp}°C, Humidity: ${sensors?.humidity}%, Sunlight: ${sensors?.lux} Lux, pH: ${sensors?.ph}, EC: ${sensors?.ec} mS/cm`,
        `Calculated Plant Health Score: ${healthScore ?? 0}/100`,
        `Active Alerts: ${Array.isArray(issues) && issues.length > 0 ? issues.join(', ') : 'None (all parameters normal)'}`,
        `User Question: ${message.trim()}`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: contextBlock,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Empty response received from assistant model.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to generate plant care response.';
      res.status(500).json({ error: errorMessage });
    }
  });

  app.post('/api/plant-lookup', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({ error: 'Gemini botanical lookup unavailable without GEMINI_API_KEY.' });
      return;
    }

    const plantName = typeof req.body?.plantName === 'string' ? req.body.plantName.trim() : '';
    if (plantName.length < 2 || plantName.length > 80) {
      res.status(400).json({ error: 'Please enter a valid plant name (2 to 80 characters).' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Return the accurate botanical scientific binomial name, category, ideal growing ranges, and a 1-sentence scientific fact for the plant: "${plantName}".`,
        config: {
          systemInstruction:
            'You are a botanical taxonomy assistant. Return exact Latin binomial nomenclature in "scientific", pick category strictly from ["Vegetable", "Herb", "Flowering", "Indoor Foliage", "Medicinal", "Succulent"], and provide realistic sensor ranges.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              scientific: { type: Type.STRING },
              category: { type: Type.STRING },
              fact: { type: Type.STRING },
              moistureMin: { type: Type.NUMBER },
              moistureMax: { type: Type.NUMBER },
              tempMin: { type: Type.NUMBER },
              tempMax: { type: Type.NUMBER },
              humidityMin: { type: Type.NUMBER },
              humidityMax: { type: Type.NUMBER },
              luxMin: { type: Type.NUMBER },
              luxMax: { type: Type.NUMBER },
              phMin: { type: Type.NUMBER },
              phMax: { type: Type.NUMBER },
              ecMin: { type: Type.NUMBER },
              ecMax: { type: Type.NUMBER },
            },
          },
        },
      });

      const rawPlantText = (response.text ?? '{}')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '');
      const parsed = JSON.parse(rawPlantText);
      if (!parsed?.scientific) {
        res.status(404).json({ error: 'Could not identify botanical scientific name.' });
        return;
      }

      res.json(parsed);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Plant lookup failed.';
      res.status(500).json({ error: errorMessage });
    }
  });

  const uiTranslationCache = new Map<string, Record<string, string>>();

  app.post('/api/translate-ui', async (req, res) => {
    const langCode = typeof req.body?.langCode === 'string' ? req.body.langCode.trim() : '';
    const langName = ALLOWED_UI_LANGS[langCode];
    if (!langName) {
      res.status(400).json({ error: 'Unsupported language code.' });
      return;
    }

    const inputStrings = req.body?.strings;
    if (!inputStrings || typeof inputStrings !== 'object' || Array.isArray(inputStrings)) {
      res.status(400).json({ error: 'Translation strings map is required.' });
      return;
    }

    if (langCode === 'en-IN') {
      res.json({ translations: inputStrings });
      return;
    }

    const cached = uiTranslationCache.get(langCode);
    if (cached) {
      res.json({ translations: cached });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({ error: 'Translation API key not configured.' });
      return;
    }

    const entries = Object.entries(inputStrings as Record<string, unknown>)
      .filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].length <= 400)
      .slice(0, 260);

    if (entries.length === 0) {
      res.status(400).json({ error: 'No valid strings to translate.' });
      return;
    }

    const cleanSource = Object.fromEntries(entries);

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Translate every JSON value below into ${langName} (${langCode}). Return a single flat JSON object with the exact same keys.\n\n${JSON.stringify(cleanSource)}`,
        config: {
          systemInstruction:
            `You are a native ${langName} software localization translator for AGROSMART, an agricultural smart-plant monitoring web app. Preserve exact JSON keys, keep placeholders like {plant}, {count}, {sec}, {range}, {school} unchanged, keep technical terms like AGROSMART, pH, EC, Lux, BLE, ESP32, Arduino UNO, Amazon India clear, and return ONLY valid JSON mapping every key to its natural ${langName} translation.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
        },
      });

      const raw = (response.text ?? '{}')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '');
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const sanitized: Record<string, string> = {};
      for (const [key, fallbackVal] of entries) {
        const translatedVal = parsed?.[key];
        sanitized[key] =
          typeof translatedVal === 'string' && translatedVal.trim() ? translatedVal.trim() : fallbackVal;
      }

      uiTranslationCache.set(langCode, sanitized);
      res.json({ translations: sanitized });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Translation failed.';
      res.status(500).json({ error: errorMessage });
    }
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/')) {
      const message = err instanceof Error ? err.message : 'Unexpected server error.';
      res.status(500).json({ error: message });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ...(hmrDisabled
          ? { hmr: false, ws: false, watch: null }
          : { ws: { server: httpServer } }),
      },
      plugins: hmrDisabled
        ? [
            {
              name: 'disable-vite-client-hmr-ws',
              enforce: 'post',
              transform(code, id) {
                if (
                  id.replace(/\\/g, '/').endsWith('/vite/dist/client/client.mjs') &&
                  code.includes('transport.connect(createHMRHandler(handleMessage));')
                ) {
                  return code.replace(
                    'transport.connect(createHMRHandler(handleMessage));',
                    '/* HMR disabled */'
                  );
                }
                return null;
              },
            },
          ]
        : [],
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`AGROSMART server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
