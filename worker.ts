import type { MaterialItem, SlateUser, SupplierOrderGroup } from './src/types/slate.ts';
import {
  createMaterialUploadD1,
  createUserAccountD1,
  createUserOrderD1,
  deleteOwnedMaterialD1,
  deleteUserAccountD1,
  deleteUserBoqD1,
  deleteUserOrderD1,
  ensureD1Initialized,
  findUserByIdD1,
  findUserForLoginD1,
  getPersistentSessionSecretD1,
  listMaterialsD1,
  listOrdersByUserD1,
  listSavedBoqsByUserD1,
  queryMaterialsPaginatedD1,
  saveUserBoqD1,
  updateOwnedMaterialD1,
  updateUserProfileD1,
  upgradeUserPasswordHashD1,
  usernameExistsD1,
  verifyPasswordD1,
  type D1Database,
} from './src/db/d1Database.ts';

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  DB: D1Database;
  ASSETS?: AssetsFetcher;
  SESSION_SECRET?: string;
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

const SESSION_COOKIE_NAME = 'slate_session';
const SESSION_TTL_SECONDS = 365 * 24 * 60 * 60;
let cachedIsolateSecret: string | null = null;

async function getSessionSecret(env: Env): Promise<string> {
  if (env.SESSION_SECRET && env.SESSION_SECRET.trim().length > 0) {
    return env.SESSION_SECRET.trim();
  }
  if (!cachedIsolateSecret) {
    cachedIsolateSecret = await getPersistentSessionSecretD1(env.DB);
  }
  return cachedIsolateSecret;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function signToken(userId: string, secret: string): Promise<string> {
  const payloadJson = JSON.stringify({
    sub: userId,
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
  });
  const payloadB64 = bytesToBase64Url(new TextEncoder().encode(payloadJson));
  const key = await importHmacKey(secret);
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadB64));
  const sigB64 = bytesToBase64Url(new Uint8Array(sigBuf));
  return `${payloadB64}.${sigB64}`;
}

async function verifyToken(token: string, secret: string): Promise<string | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  try {
    const key = await importHmacKey(secret);
    const sigBytes = new Uint8Array(base64UrlToBytes(sigB64)).buffer;
    const validSig = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      new TextEncoder().encode(payloadB64)
    );
    if (!validSig) return null;
    const decoded = JSON.parse(
      new TextDecoder().decode(base64UrlToBytes(payloadB64))
    ) as { sub?: string; exp?: number };
    if (!decoded.sub || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    return decoded.sub;
  } catch {
    return null;
  }
}

function isHttpsRequest(request: Request, url: URL): boolean {
  const forwardedProto = String(request.headers.get('x-forwarded-proto') || '')
    .split(',')[0]
    .trim();
  return url.protocol === 'https:' || forwardedProto === 'https';
}

function buildSessionCookie(
  request: Request,
  url: URL,
  token: string,
  maxAgeSeconds = SESSION_TTL_SECONDS
): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttpsRequest(request, url)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  return parts.join('; ');
}

function parseCookieToken(request: Request): string | null {
  const raw = request.headers.get('cookie');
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

function passesCookieCsrfCheck(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  if (request.headers.get('x-requested-with') === 'XMLHttpRequest') {
    return true;
  }
  const origin = request.headers.get('origin');
  const host = String(
    request.headers.get('x-forwarded-host') || request.headers.get('host') || ''
  )
    .split(',')[0]
    .trim();
  if (origin && host) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return false;
}

function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...(extraHeaders || {}),
    },
  });
}

async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (!text) return {};
  try {
    const parsed = JSON.parse(text) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    throw new Error('INVALID_JSON');
  }
}

async function requireAuth(
  request: Request,
  env: Env
): Promise<{ user: SlateUser } | { errorResponse: Response }> {
  const header = request.headers.get('authorization');
  let token: string | null = null;
  let viaCookie = false;

  if (header && header.startsWith('Bearer ')) {
    token = header.slice('Bearer '.length).trim();
  } else {
    token = parseCookieToken(request);
    viaCookie = Boolean(token);
  }

  if (!token) {
    return { errorResponse: jsonResponse({ error: 'Authentication required.' }, 401) };
  }

  if (viaCookie && !passesCookieCsrfCheck(request)) {
    return { errorResponse: jsonResponse({ error: 'Cross-site state mutation blocked.' }, 403) };
  }

  const secret = await getSessionSecret(env);
  const userId = await verifyToken(token, secret);
  if (!userId) {
    return { errorResponse: jsonResponse({ error: 'Session expired or invalid token.' }, 401) };
  }
  const user = await findUserByIdD1(env.DB, userId);
  if (!user) {
    return { errorResponse: jsonResponse({ error: 'Account not found.' }, 401) };
  }
  return { user };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname, searchParams } = url;
    const method = request.method.toUpperCase();

    if (!pathname.startsWith('/api/')) {
      if (env.ASSETS) {
        return env.ASSETS.fetch(request);
      }
      return new Response('Static assets binding not configured.', { status: 404 });
    }

    try {
      await ensureD1Initialized(env.DB);

      // ========================================================================
      // AUTHENTICATION ROUTES
      // ========================================================================

      if (pathname === '/api/auth/check-username' && method === 'GET') {
        const username = String(searchParams.get('username') ?? '').trim();
        return jsonResponse({ exists: await usernameExistsD1(env.DB, username) });
      }

      if (pathname === '/api/auth/login' && method === 'POST') {
        const body = await readJsonBody(request);
        const username = String(body.username ?? '').trim();
        const password = String(body.password ?? '');
        if (!username || !password) {
          return jsonResponse({ error: 'Username and password are required.' }, 400);
        }
        const record = await findUserForLoginD1(env.DB, username);
        if (!record) {
          return jsonResponse({ error: 'Invalid username or password.' }, 401);
        }
        const check = await verifyPasswordD1(password, record.passwordHash);
        if (!check.valid) {
          return jsonResponse({ error: 'Invalid username or password.' }, 401);
        }
        if (check.needsRehash) {
          await upgradeUserPasswordHashD1(env.DB, record.user.id, password);
        }
        const secret = await getSessionSecret(env);
        const token = await signToken(record.user.id, secret);
        return jsonResponse({ user: record.user, token }, 200, {
          'Set-Cookie': buildSessionCookie(request, url, token),
        });
      }

      if (pathname === '/api/auth/register' && method === 'POST') {
        const body = await readJsonBody(request);
        const fullName = String(body.fullName ?? '').trim();
        const username = String(body.username ?? '').trim();
        const password = String(body.password ?? '');
        const organization = String(body.organization ?? '').trim();
        const barangay = String(body.barangay ?? 'Carmen').trim();

        if (!fullName || !username || password.length < 4) {
          return jsonResponse(
            { error: 'Full name, username, and a password of at least 4 characters are required.' },
            400
          );
        }

        try {
          const user = await createUserAccountD1(env.DB, {
            username,
            password,
            fullName,
            organization,
            barangay,
          });
          const secret = await getSessionSecret(env);
          const token = await signToken(user.id, secret);
          return jsonResponse({ user, token }, 201, {
            'Set-Cookie': buildSessionCookie(request, url, token),
          });
        } catch (err) {
          if (err instanceof Error && err.message === 'USERNAME_EXISTS') {
            return jsonResponse({ error: 'An account with this username already exists.' }, 409);
          }
          throw err;
        }
      }

      if (pathname === '/api/auth/logout' && method === 'POST') {
        if (!passesCookieCsrfCheck(request)) {
          return jsonResponse({ error: 'Cross-site logout blocked.' }, 403);
        }
        return jsonResponse({ loggedOut: true }, 200, {
          'Set-Cookie': buildSessionCookie(request, url, '', 0),
        });
      }

      if (pathname === '/api/auth/me' && method === 'GET') {
        const auth = await requireAuth(request, env);
        if ('errorResponse' in auth) return auth.errorResponse;
        const secret = await getSessionSecret(env);
        const token = await signToken(auth.user.id, secret);
        return jsonResponse({ user: auth.user, token }, 200, {
          'Set-Cookie': buildSessionCookie(request, url, token),
        });
      }

      if (pathname === '/api/auth/profile' && method === 'PATCH') {
        const auth = await requireAuth(request, env);
        if ('errorResponse' in auth) return auth.errorResponse;

        const body = await readJsonBody(request);
        const fullName = String(body.fullName ?? '').trim();
        const organization = String(body.organization ?? '').trim();
        const username = String(body.username ?? '').trim();
        const password = String(body.password ?? '');
        const confirmPassword = String(body.confirmPassword ?? '');

        if (!fullName || !organization || !username) {
          return jsonResponse(
            { error: 'Dashboard name, company name, and username are required.' },
            400
          );
        }
        if (/\s/.test(username)) {
          return jsonResponse({ error: 'Username cannot contain spaces.' }, 400);
        }
        if (password.length > 0 || confirmPassword.length > 0) {
          if (password.length < 4) {
            return jsonResponse({ error: 'New password must be at least 4 characters.' }, 400);
          }
          if (password !== confirmPassword) {
            return jsonResponse({ error: 'Password and re-entered password do not match.' }, 400);
          }
        }

        try {
          const updated = await updateUserProfileD1(env.DB, auth.user.id, {
            fullName,
            organization,
            username,
            password: password.length > 0 ? password : undefined,
          });
          return jsonResponse({ user: updated });
        } catch (err) {
          if (err instanceof Error && err.message === 'USERNAME_EXISTS') {
            return jsonResponse({ error: 'An account with this username already exists.' }, 409);
          }
          throw err;
        }
      }

      if (pathname === '/api/auth/account' && method === 'DELETE') {
        const auth = await requireAuth(request, env);
        if ('errorResponse' in auth) return auth.errorResponse;

        const deleted = await deleteUserAccountD1(env.DB, auth.user.id);
        if (!deleted) {
          return jsonResponse({ error: 'Account not found.' }, 404);
        }
        return jsonResponse({ deleted: true }, 200, {
          'Set-Cookie': buildSessionCookie(request, url, '', 0),
        });
      }

      // ========================================================================
      // MATERIALS & UPLOADER SQL ROUTES
      // ========================================================================

      if (pathname === '/api/materials' && method === 'GET') {
        return jsonResponse(await listMaterialsD1(env.DB));
      }

      if (pathname === '/api/materials/query' && method === 'GET') {
        const search = String(searchParams.get('q') ?? '').trim();
        const barangay = String(searchParams.get('barangay') ?? 'All Barangays').trim();
        const page = Number(searchParams.get('page')) || 1;
        const limit = Number(searchParams.get('limit')) || 20;
        const rawCategories = String(searchParams.get('categories') ?? '').trim();
        const categories = rawCategories
          ? rawCategories
              .split(',')
              .map((c) => c.trim())
              .filter((c): c is MaterialItem['category'] =>
                VALID_CATEGORIES.has(c as MaterialItem['category'])
              )
          : [];

        return jsonResponse(
          await queryMaterialsPaginatedD1(env.DB, {
            search,
            categories,
            barangay,
            page,
            limit,
          })
        );
      }

      if (pathname === '/api/materials' && method === 'POST') {
        const auth = await requireAuth(request, env);
        if ('errorResponse' in auth) return auth.errorResponse;

        const body = await readJsonBody(request);
        const code = String(body.code ?? '').trim();
        const name = String(body.name ?? '').trim();
        const category = String(body.category ?? '') as MaterialItem['category'];
        const tags = String(body.tags ?? '').trim();
        const specification = String(body.specification ?? '').trim();
        const unit = String(body.unit ?? '').trim();
        const supplier = String(body.supplier ?? '').trim();
        const barangay = String(body.barangay ?? auth.user.barangay).trim();
        const unitPrice = Number(body.unitPrice);

        if (!name || !unit || !Number.isFinite(unitPrice) || unitPrice <= 0) {
          return jsonResponse(
            { error: 'Material name, unit, and a positive PHP unit price are required.' },
            400
          );
        }
        if (!VALID_CATEGORIES.has(category)) {
          return jsonResponse({ error: 'Please select a valid material category.' }, 400);
        }

        try {
          const created = await createMaterialUploadD1(env.DB, auth.user, {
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
          return jsonResponse(created, 201);
        } catch (err) {
          if (err instanceof Error && err.message === 'CODE_EXISTS') {
            return jsonResponse({ error: 'A material with that item code already exists.' }, 409);
          }
          throw err;
        }
      }

      const materialMatch = pathname.match(/^\/api\/materials\/([^/]+)$/);
      if (materialMatch && method === 'PATCH') {
        const auth = await requireAuth(request, env);
        if ('errorResponse' in auth) return auth.errorResponse;

        const materialId = decodeURIComponent(materialMatch[1]);
        const body = await readJsonBody(request);
        const unitPrice = Number(body.unitPrice);
        const inStock = Boolean(body.inStock ?? true);

        if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
          return jsonResponse({ error: 'Unit price must be a positive PHP amount.' }, 400);
        }

        const result = await updateOwnedMaterialD1(env.DB, materialId, auth.user, {
          unitPrice,
          inStock,
        });
        if (result.status === 'not_found') {
          return jsonResponse({ error: 'Material item not found.' }, 404);
        }
        if (result.status === 'forbidden') {
          return jsonResponse(
            { error: 'Access denied: you can only update materials that you uploaded.' },
            403
          );
        }
        return jsonResponse(result.item);
      }

      if (materialMatch && method === 'DELETE') {
        const auth = await requireAuth(request, env);
        if ('errorResponse' in auth) return auth.errorResponse;

        const materialId = decodeURIComponent(materialMatch[1]);
        const result = await deleteOwnedMaterialD1(env.DB, materialId, auth.user.id);
        if (result.status === 'not_found') {
          return jsonResponse({ error: 'Material item not found.' }, 404);
        }
        if (result.status === 'forbidden') {
          return jsonResponse(
            { error: 'Access denied: you can only delete materials that you uploaded.' },
            403
          );
        }
        return jsonResponse({ deleted: true, id: materialId });
      }

      // ========================================================================
      // SAVED BOQs ROUTES
      // ========================================================================

      if (pathname === '/api/boqs' && method === 'GET') {
        const auth = await requireAuth(request, env);
        if ('errorResponse' in auth) return auth.errorResponse;
        return jsonResponse(await listSavedBoqsByUserD1(env.DB, auth.user.id));
      }

      if (pathname === '/api/boqs' && method === 'POST') {
        const auth = await requireAuth(request, env);
        if ('errorResponse' in auth) return auth.errorResponse;

        const body = await readJsonBody(request);
        const projectTitle = String(body.projectTitle ?? '').trim();
        if (!projectTitle) {
          return jsonResponse({ error: 'Project title is required.' }, 400);
        }
        const items = Array.isArray(body.items) ? body.items : [];
        const result = await saveUserBoqD1(env.DB, auth.user.id, {
          id: String(body.id ?? ''),
          referenceCode: String(body.referenceCode ?? ''),
          projectTitle,
          locationBarangay: String(body.locationBarangay ?? auth.user.barangay),
          clientName: String(body.clientName ?? auth.user.organization),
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
          return jsonResponse({ error: 'You do not own this BOQ ledger.' }, 403);
        }
        return jsonResponse(result.boq);
      }

      const boqMatch = pathname.match(/^\/api\/boqs\/([^/]+)$/);
      if (boqMatch && method === 'DELETE') {
        const auth = await requireAuth(request, env);
        if ('errorResponse' in auth) return auth.errorResponse;

        const result = await deleteUserBoqD1(
          env.DB,
          decodeURIComponent(boqMatch[1]),
          auth.user.id
        );
        if (result.status === 'not_found') {
          return jsonResponse({ error: 'BOQ record not found.' }, 404);
        }
        if (result.status === 'forbidden') {
          return jsonResponse({ error: 'You do not own this BOQ record.' }, 403);
        }
        return jsonResponse({ deleted: true });
      }

      // ========================================================================
      // ORDERS & RECEIPTS ROUTES
      // ========================================================================

      if (pathname === '/api/orders' && method === 'GET') {
        const auth = await requireAuth(request, env);
        if ('errorResponse' in auth) return auth.errorResponse;
        return jsonResponse(await listOrdersByUserD1(env.DB, auth.user.id));
      }

      if (pathname === '/api/orders' && method === 'POST') {
        const auth = await requireAuth(request, env);
        if ('errorResponse' in auth) return auth.errorResponse;

        const body = await readJsonBody(request);
        const groups = Array.isArray(body.groups)
          ? (body.groups as SupplierOrderGroup[])
          : [];
        if (groups.length === 0) {
          return jsonResponse({ error: 'At least one supplier group is required.' }, 400);
        }
        const order = await createUserOrderD1(env.DB, auth.user, {
          projectTitle: String(body.projectTitle ?? 'Bulk Hardware Order'),
          boqReferenceCode: String(body.boqReferenceCode ?? 'SLATE-CDO'),
          deliveryBarangay: String(body.deliveryBarangay ?? auth.user.barangay),
          deliveryAddress: String(body.deliveryAddress ?? ''),
          paymentChannel: String(body.paymentChannel ?? 'LandBank Corporate ePayment Proxy'),
          bankProxyRef: String(body.bankProxyRef ?? ''),
          groups,
          grandTotal: Number(body.grandTotal) || 0,
          legalAcceptedAt: String(body.legalAcceptedAt ?? new Date().toISOString()),
        });
        return jsonResponse(order, 201);
      }

      const orderMatch = pathname.match(/^\/api\/orders\/([^/]+)$/);
      if (orderMatch && method === 'DELETE') {
        const auth = await requireAuth(request, env);
        if ('errorResponse' in auth) return auth.errorResponse;

        const result = await deleteUserOrderD1(
          env.DB,
          decodeURIComponent(orderMatch[1]),
          auth.user.id
        );
        if (result.status === 'not_found') {
          return jsonResponse({ error: 'Transaction receipt not found.' }, 404);
        }
        if (result.status === 'forbidden') {
          return jsonResponse({ error: 'You do not own this transaction record.' }, 403);
        }
        return jsonResponse({ deleted: true });
      }

      return jsonResponse({ error: 'API route not found.' }, 404);
    } catch (err) {
      if (err instanceof Error && err.message === 'INVALID_JSON') {
        return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
      }
      console.error('SLATE Worker API error:', err);
      return jsonResponse({ error: 'Internal server error.' }, 500);
    }
  },
};
