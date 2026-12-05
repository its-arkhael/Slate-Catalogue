import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import type { MaterialItem, SlateUser } from './src/types/slate.ts';
import {
  createMaterialUpload,
  createUserAccount,
  createUserOrder,
  deleteOwnedMaterial,
  deleteUserAccount,
  deleteUserBoq,
  deleteUserOrder,
  findUserById,
  findUserForLogin,
  getDb,
  getPersistentSessionSecret,
  listMaterials,
  listOrdersByUser,
  listSavedBoqsByUser,
  queryMaterialsPaginated,
  saveUserBoq,
  updateOwnedMaterial,
  updateUserProfile,
  usernameExists,
  verifyPassword,
} from './src/db/database.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const SESSION_COOKIE_NAME = 'slate_session';
const SESSION_TTL_SECONDS = 365 * 24 * 60 * 60;

let cachedSessionSecret: string | null = null;
function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret) return envSecret;
  if (!cachedSessionSecret) {
    cachedSessionSecret = getPersistentSessionSecret();
  }
  return cachedSessionSecret;
}

const VALID_CATEGORIES = new Set<MaterialItem['category']>([
  'Cement',
  'Steel',
  'Aggregates',
  'Blocks',
  'Lumber',
  'Plywood',
  'Bricks',
  'Mortar',
  'Tiles',
  'Roofing',
  'Glass',
  'Insulation',
  'Drywall',
  'Pipes',
  'Wiring',
  'Paint',
  'Fasteners',
]);

interface AuthRequest extends Request {
  authUser?: SlateUser;
}

function signToken(userId: string): string {
  const secret = getSessionSecret();
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      exp: Date.now() + SESSION_TTL_SECONDS * 1000,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): string | null {
  const secret = getSessionSecret();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    if (!decoded.sub || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    return decoded.sub;
  } catch {
    return null;
  }
}

function isHttpsRequest(req: Request): boolean {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  return req.secure || forwardedProto === 'https';
}

function buildSessionCookie(req: Request, token: string, maxAgeSeconds = SESSION_TTL_SECONDS): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  return parts.join('; ');
}

function parseCookieToken(req: Request): string | null {
  const raw = req.headers.cookie;
  if (!raw) return null;
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    if (key === SESSION_COOKIE_NAME) {
      try {
        return decodeURIComponent(part.slice(eq + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

function passesCookieCsrfCheck(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
    return true;
  }
  const origin = req.headers.origin;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (origin && host) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return false;
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  let token: string | null = null;
  let viaCookie = false;

  if (header && header.startsWith('Bearer ')) {
    token = header.slice('Bearer '.length).trim();
  } else {
    token = parseCookieToken(req);
    viaCookie = Boolean(token);
  }

  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  if (viaCookie && !passesCookieCsrfCheck(req)) {
    res.status(403).json({ error: 'Cross-site state mutation blocked.' });
    return;
  }

  const userId = verifyToken(token);
  if (!userId) {
    res.status(401).json({ error: 'Session expired or invalid token.' });
    return;
  }
  const user = findUserById(userId);
  if (!user) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }
  req.authUser = user;
  next();
}

async function startServer() {
  // Initialize SQLite schema & persistent session signing secret
  getDb();
  getSessionSecret();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // ============================================================================
  // AUTHENTICATION ROUTES
  // ============================================================================

  app.get('/api/auth/check-username', (req: Request, res: Response) => {
    try {
      const username = String(req.query.username ?? '').trim();
      res.json({ exists: usernameExists(username) });
    } catch (err) {
      console.error('Check username error:', err);
      res.status(500).json({ exists: false });
    }
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    try {
      const username = String(req.body?.username ?? '').trim();
      const password = String(req.body?.password ?? '');
      if (!username || !password) {
        res.status(400).json({ error: 'Username and password are required.' });
        return;
      }
      const record = findUserForLogin(username);
      if (!record || !verifyPassword(password, record.passwordHash)) {
        res.status(401).json({ error: 'Invalid username or password.' });
        return;
      }
      const token = signToken(record.user.id);
      res.setHeader('Set-Cookie', buildSessionCookie(req, token));
      res.json({ user: record.user, token });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Unable to sign in.' });
    }
  });

  app.post('/api/auth/register', (req: Request, res: Response) => {
    try {
      const fullName = String(req.body?.fullName ?? '').trim();
      const username = String(req.body?.username ?? '').trim();
      const password = String(req.body?.password ?? '');
      const organization = String(req.body?.organization ?? '').trim();
      const barangay = String(req.body?.barangay ?? 'Carmen').trim();

      if (!fullName || !username || password.length < 4) {
        res.status(400).json({
          error: 'Full name, username, and a password of at least 4 characters are required.',
        });
        return;
      }

      const user = createUserAccount({
        username,
        password,
        fullName,
        organization,
        barangay,
      });
      const token = signToken(user.id);
      res.setHeader('Set-Cookie', buildSessionCookie(req, token));
      res.status(201).json({ user, token });
    } catch (err) {
      if (err instanceof Error && err.message === 'USERNAME_EXISTS') {
        res.status(409).json({ error: 'An account with this username already exists.' });
        return;
      }
      console.error('Register error:', err);
      res.status(500).json({ error: 'Unable to register account.' });
    }
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    if (!passesCookieCsrfCheck(req)) {
      res.status(403).json({ error: 'Cross-site logout blocked.' });
      return;
    }
    res.setHeader('Set-Cookie', buildSessionCookie(req, '', 0));
    res.json({ loggedOut: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res: Response) => {
    const token = signToken(req.authUser!.id);
    res.setHeader('Set-Cookie', buildSessionCookie(req, token));
    res.json({ user: req.authUser, token });
  });

  app.patch('/api/auth/profile', requireAuth, (req: AuthRequest, res: Response) => {
    try {
      const user = req.authUser!;
      const fullName = String(req.body?.fullName ?? '').trim();
      const organization = String(req.body?.organization ?? '').trim();
      const username = String(req.body?.username ?? '').trim();
      const password = String(req.body?.password ?? '');
      const confirmPassword = String(req.body?.confirmPassword ?? '');

      if (!fullName || !organization || !username) {
        res.status(400).json({
          error: 'Dashboard name, company name, and username are required.',
        });
        return;
      }

      if (/\s/.test(username)) {
        res.status(400).json({
          error: 'Username cannot contain spaces.',
        });
        return;
      }

      if (password.length > 0 || confirmPassword.length > 0) {
        if (password.length < 4) {
          res.status(400).json({
            error: 'New password must be at least 4 characters.',
          });
          return;
        }
        if (password !== confirmPassword) {
          res.status(400).json({
            error: 'Password and re-entered password do not match.',
          });
          return;
        }
      }

      const updated = updateUserProfile(user.id, {
        fullName,
        organization,
        username,
        password: password.length > 0 ? password : undefined,
      });
      res.json({ user: updated });
    } catch (err) {
      if (err instanceof Error && err.message === 'USERNAME_EXISTS') {
        res.status(409).json({ error: 'An account with this username already exists.' });
        return;
      }
      console.error('Profile update error:', err);
      res.status(500).json({ error: 'Unable to update profile.' });
    }
  });

  app.delete('/api/auth/account', requireAuth, (req: AuthRequest, res: Response) => {
    try {
      const deleted = deleteUserAccount(req.authUser!.id);
      if (!deleted) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }
      res.setHeader('Set-Cookie', buildSessionCookie(req, '', 0));
      res.json({ deleted: true });
    } catch (err) {
      console.error('Account deletion error:', err);
      res.status(500).json({ error: 'Unable to permanently delete account.' });
    }
  });

  // ============================================================================
  // MATERIALS & UPLOADER SQL ROUTES
  // ============================================================================

  app.get('/api/materials', (_req: Request, res: Response) => {
    try {
      const items = listMaterials();
      res.json(items);
    } catch (err) {
      console.error('Failed to list materials:', err);
      res.status(500).json({ error: 'Unable to load material catalogue.' });
    }
  });

  app.get('/api/materials/query', (req: Request, res: Response) => {
    try {
      const search = String(req.query.q ?? '').trim();
      const barangay = String(req.query.barangay ?? 'All Barangays').trim();
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const rawCategories = String(req.query.categories ?? '').trim();
      const categories = rawCategories
        ? rawCategories
            .split(',')
            .map((c) => c.trim())
            .filter((c): c is MaterialItem['category'] =>
              VALID_CATEGORIES.has(c as MaterialItem['category'])
            )
        : [];

      const result = queryMaterialsPaginated({
        search,
        categories,
        barangay,
        page,
        limit,
      });
      res.json(result);
    } catch (err) {
      console.error('Failed to query paginated materials:', err);
      res.status(500).json({ error: 'Unable to query material catalogue.' });
    }
  });

  app.post('/api/materials', requireAuth, (req: AuthRequest, res: Response) => {
    try {
      const user = req.authUser!;
      const code = String(req.body?.code ?? '').trim();
      const name = String(req.body?.name ?? '').trim();
      const category = String(req.body?.category ?? '') as MaterialItem['category'];
      const tags = String(req.body?.tags ?? '').trim();
      const specification = String(req.body?.specification ?? '').trim();
      const unit = String(req.body?.unit ?? '').trim();
      const supplier = String(req.body?.supplier ?? '').trim();
      const barangay = String(req.body?.barangay ?? user.barangay).trim();
      const unitPrice = Number(req.body?.unitPrice);

      if (!name || !unit || !Number.isFinite(unitPrice) || unitPrice <= 0) {
        res.status(400).json({
          error: 'Material name, unit, and a positive PHP unit price are required.',
        });
        return;
      }
      if (!VALID_CATEGORIES.has(category)) {
        res.status(400).json({ error: 'Please select a valid material category.' });
        return;
      }

      const created = createMaterialUpload(user, {
        code: code || undefined,
        name,
        category,
        tags,
        specification,
        unit,
        supplier,
        barangay,
        unitPrice,
      });
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof Error && err.message === 'CODE_EXISTS') {
        res.status(409).json({ error: 'A material with that item code already exists.' });
        return;
      }
      console.error('Failed to create material:', err);
      res.status(500).json({ error: 'Unable to upload material line.' });
    }
  });

  app.patch('/api/materials/:id', requireAuth, (req: AuthRequest, res: Response) => {
    try {
      const user = req.authUser!;
      const materialId = String(req.params.id);
      const unitPrice = Number(req.body?.unitPrice);
      const inStock = Boolean(req.body?.inStock ?? true);

      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        res.status(400).json({ error: 'Unit price must be a positive PHP amount.' });
        return;
      }

      const result = updateOwnedMaterial(materialId, user, { unitPrice, inStock });
      if (result.status === 'not_found') {
        res.status(404).json({ error: 'Material item not found.' });
        return;
      }
      if (result.status === 'forbidden') {
        res.status(403).json({
          error: 'Access denied: you can only update materials that you uploaded.',
        });
        return;
      }
      res.json(result.item);
    } catch (err) {
      console.error('Failed to update material:', err);
      res.status(500).json({ error: 'Unable to update material price.' });
    }
  });

  app.delete('/api/materials/:id', requireAuth, (req: AuthRequest, res: Response) => {
    try {
      const user = req.authUser!;
      const materialId = String(req.params.id);
      const result = deleteOwnedMaterial(materialId, user.id);
      if (result.status === 'not_found') {
        res.status(404).json({ error: 'Material item not found.' });
        return;
      }
      if (result.status === 'forbidden') {
        res.status(403).json({
          error: 'Access denied: you can only delete materials that you uploaded.',
        });
        return;
      }
      res.json({ deleted: true, id: materialId });
    } catch (err) {
      console.error('Failed to delete material:', err);
      res.status(500).json({ error: 'Unable to delete material.' });
    }
  });

  // ============================================================================
  // SAVED BOQs ROUTES
  // ============================================================================

  app.get('/api/boqs', requireAuth, (req: AuthRequest, res: Response) => {
    try {
      const boqs = listSavedBoqsByUser(req.authUser!.id);
      res.json(boqs);
    } catch (err) {
      console.error('Failed to fetch BOQs:', err);
      res.status(500).json({ error: 'Unable to fetch saved BOQs.' });
    }
  });

  app.post('/api/boqs', requireAuth, (req: AuthRequest, res: Response) => {
    try {
      const user = req.authUser!;
      const body = req.body ?? {};
      const projectTitle = String(body.projectTitle ?? '').trim();
      if (!projectTitle) {
        res.status(400).json({ error: 'Project title is required.' });
        return;
      }
      const items = Array.isArray(body.items) ? body.items : [];
      const result = saveUserBoq(user.id, {
        id: String(body.id ?? ''),
        referenceCode: String(body.referenceCode ?? ''),
        projectTitle,
        locationBarangay: String(body.locationBarangay ?? user.barangay),
        clientName: String(body.clientName ?? user.organization),
        concreteClass:
          body.concreteClass === 'AA' ||
          body.concreteClass === 'A' ||
          body.concreteClass === 'B' ||
          body.concreteClass === 'C'
            ? body.concreteClass
            : 'A',
        items,
        contingencyPercent: Number(body.contingencyPercent) || 0,
        subtotal: Number(body.subtotal) || 0,
        grandTotal: Number(body.grandTotal) || 0,
      });

      if (result.status === 'forbidden') {
        res.status(403).json({ error: 'You do not own this BOQ ledger.' });
        return;
      }
      res.json(result.boq);
    } catch (err) {
      console.error('Failed to save BOQ:', err);
      res.status(500).json({ error: 'Unable to save BOQ.' });
    }
  });

  app.delete('/api/boqs/:id', requireAuth, (req: AuthRequest, res: Response) => {
    try {
      const result = deleteUserBoq(String(req.params.id), req.authUser!.id);
      if (result.status === 'not_found') {
        res.status(404).json({ error: 'BOQ record not found.' });
        return;
      }
      if (result.status === 'forbidden') {
        res.status(403).json({ error: 'You do not own this BOQ record.' });
        return;
      }
      res.json({ deleted: true });
    } catch (err) {
      console.error('Failed to delete BOQ:', err);
      res.status(500).json({ error: 'Unable to delete BOQ.' });
    }
  });

  // ============================================================================
  // ORDERS & RECEIPTS ROUTES
  // ============================================================================

  app.get('/api/orders', requireAuth, (req: AuthRequest, res: Response) => {
    try {
      const orders = listOrdersByUser(req.authUser!.id);
      res.json(orders);
    } catch (err) {
      console.error('Failed to load orders:', err);
      res.status(500).json({ error: 'Unable to load purchase orders.' });
    }
  });

  app.post('/api/orders', requireAuth, (req: AuthRequest, res: Response) => {
    try {
      const user = req.authUser!;
      const body = req.body ?? {};
      const groups = Array.isArray(body.groups) ? body.groups : [];
      if (groups.length === 0) {
        res.status(400).json({ error: 'At least one supplier group is required.' });
        return;
      }
      const order = createUserOrder(user, {
        projectTitle: String(body.projectTitle ?? 'Bulk Hardware Order'),
        boqReferenceCode: String(body.boqReferenceCode ?? 'SLATE-CDO'),
        deliveryBarangay: String(body.deliveryBarangay ?? user.barangay),
        deliveryAddress: String(body.deliveryAddress ?? ''),
        paymentChannel: String(body.paymentChannel ?? 'LandBank Corporate ePayment Proxy'),
        bankProxyRef: String(body.bankProxyRef ?? ''),
        groups,
        grandTotal: Number(body.grandTotal) || 0,
        legalAcceptedAt: String(body.legalAcceptedAt ?? new Date().toISOString()),
      });
      res.status(201).json(order);
    } catch (err) {
      console.error('Failed to create order:', err);
      res.status(500).json({ error: 'Unable to process bulk order.' });
    }
  });

  app.delete('/api/orders/:id', requireAuth, (req: AuthRequest, res: Response) => {
    try {
      const result = deleteUserOrder(String(req.params.id), req.authUser!.id);
      if (result.status === 'not_found') {
        res.status(404).json({ error: 'Transaction receipt not found.' });
        return;
      }
      if (result.status === 'forbidden') {
        res.status(403).json({ error: 'You do not own this transaction record.' });
        return;
      }
      res.json({ deleted: true });
    } catch (err) {
      console.error('Failed to delete order:', err);
      res.status(500).json({ error: 'Unable to delete transaction receipt.' });
    }
  });

  // ============================================================================
  // VITE MIDDLEWARE (DEV) OR STATIC ASSETS (PROD)
  // ============================================================================

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SLATE Catalogue SQL server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SLATE server:', err);
  process.exit(1);
});
