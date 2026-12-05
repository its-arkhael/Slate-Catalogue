/**
 * SLATE Catalogue — SQL REST Data Layer (`fetch('/api/...')`)
 *
 * Communicates directly with the Express + SQLite backend (`data/slate.db`).
 * Auth token is retained strictly in JS runtime memory (never in localStorage/sessionStorage).
 */

/** @type {string | null} */
let authToken = null;

/** @type {import('../types/slate').SlateUser | null} */
let currentUser = null;

/**
 * @param {string | null} token
 */
export function setAuthToken(token) {
  authToken = token || null;
}

/**
 * @returns {string | null}
 */
export function getAuthToken() {
  return authToken;
}

/**
 * @returns {Record<string, string>}
 */
function authHeaders() {
  /** @type {Record<string, string>} */
  const headers = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  return headers;
}

/**
 * @template T
 * @param {string} url
 * @param {RequestInit} [options]
 * @returns {Promise<T>}
 */
async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'include',
    ...options,
    headers: {
      ...authHeaders(),
      ...(options.headers || {}),
    },
  });

  const text = await response.text();
  let parsed = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const message =
      (parsed && typeof parsed.error === 'string' && parsed.error) ||
      `Request failed (${response.status})`;
    throw new Error(message);
  }

  return /** @type {T} */ (parsed);
}

// ============================================================================
// USERS & AUTHENTICATION
// ============================================================================

/** @returns {import('../types/slate').SlateUser | null} */
export function getCurrentUser() {
  return currentUser;
}

/**
 * @param {string} username
 * @returns {Promise<{ exists: boolean }>}
 */
export async function checkUsernameExists(username) {
  const qs = new URLSearchParams({ username: String(username || '').trim() });
  return apiRequest(`/api/auth/check-username?${qs.toString()}`, { method: 'GET' });
}

/**
 * @param {string} username
 * @param {string} password
 * @returns {Promise<import('../types/slate').SlateUser>}
 */
export async function loginUser(username, password) {
  const result = await apiRequest(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }
  );
  const data = /** @type {{ user: import('../types/slate').SlateUser, token: string }} */ (result);
  setAuthToken(data.token);
  currentUser = data.user;
  return data.user;
}

/**
 * @param {{ username: string, password: string, fullName: string, organization?: string, barangay?: string }} params
 * @returns {Promise<import('../types/slate').SlateUser>}
 */
export async function registerUser({ username, password, fullName, organization, barangay }) {
  const result = await apiRequest(
    '/api/auth/register',
    {
      method: 'POST',
      body: JSON.stringify({ username, password, fullName, organization, barangay }),
    }
  );
  const data = /** @type {{ user: import('../types/slate').SlateUser, token: string }} */ (result);
  setAuthToken(data.token);
  currentUser = data.user;
  return data.user;
}

/**
 * @param {{ fullName: string, organization: string, username: string, password?: string, confirmPassword?: string }} params
 * @returns {Promise<import('../types/slate').SlateUser>}
 */
export async function updateUserProfile({ fullName, organization, username, password, confirmPassword }) {
  const payload = { fullName, organization, username };
  if (password || confirmPassword) {
    payload.password = password || '';
    payload.confirmPassword = confirmPassword || '';
  }
  const result = await apiRequest('/api/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  const data = /** @type {{ user: import('../types/slate').SlateUser }} */ (result);
  currentUser = data.user;
  return data.user;
}

/**
 * Restores an active signed-in session from the server HttpOnly session cookie on page reload.
 * @returns {Promise<import('../types/slate').SlateUser | null>}
 */
export async function restoreSession() {
  try {
    const response = await fetch('/api/auth/me', {
      method: 'GET',
      credentials: 'include',
      headers: {
        ...authHeaders(),
      },
    });
    if (!response.ok) {
      return null;
    }
    const data = /** @type {{ user: import('../types/slate').SlateUser, token?: string }} */ (
      await response.json()
    );
    if (data?.token) {
      setAuthToken(data.token);
    }
    currentUser = data?.user || null;
    return currentUser;
  } catch {
    return null;
  }
}

export async function logoutUser() {
  setAuthToken(null);
  currentUser = null;
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
      },
    });
  } catch {
    // Best-effort cookie clear; local session already cleared
  }
}

/**
 * Permanently deletes the authenticated user's account, uploads, BOQs, and receipts.
 * @returns {Promise<{ deleted: boolean }>}
 */
export async function deleteUserAccount() {
  const result = await apiRequest('/api/auth/account', {
    method: 'DELETE',
  });
  setAuthToken(null);
  currentUser = null;
  return result;
}

// ============================================================================
// MATERIALS & UPLOADER SQL OPERATIONS
// ============================================================================

/** @returns {Promise<import('../types/slate').MaterialItem[]>} */
export async function getMaterials() {
  return apiRequest('/api/materials', { method: 'GET' });
}

/**
 * @param {{ search?: string, categories?: string[], barangay?: string, page?: number, limit?: number }} params
 * @returns {Promise<{ items: import('../types/slate').MaterialItem[], total: number, filteredTotal: number, page: number, limit: number, totalPages: number }>}
 */
export async function queryMaterials(params = {}) {
  const qs = new URLSearchParams();
  if (params.search && params.search.trim()) qs.set('q', params.search.trim());
  if (params.categories && params.categories.length > 0) {
    qs.set('categories', params.categories.join(','));
  }
  if (params.barangay && params.barangay !== 'All Barangays') {
    qs.set('barangay', params.barangay);
  }
  qs.set('page', String(params.page || 1));
  qs.set('limit', String(params.limit || 20));
  return apiRequest(`/api/materials/query?${qs.toString()}`, { method: 'GET' });
}

/**
 * @param {string} materialId
 * @param {number} newPrice
 * @param {boolean} inStock
 * @returns {Promise<import('../types/slate').MaterialItem>}
 */
export async function updateMaterialPrice(materialId, newPrice, inStock) {
  return apiRequest(`/api/materials/${encodeURIComponent(materialId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ unitPrice: Number(newPrice), inStock: Boolean(inStock) }),
  });
}

/**
 * @param {Omit<import('../types/slate').MaterialItem, 'id' | 'code' | 'updatedAt' | 'updatedBy' | 'ownerUserId' | 'inStock' | 'tags'> & { code?: string, tags?: string }} entry
 * @returns {Promise<import('../types/slate').MaterialItem>}
 */
export async function addMaterialEntry(entry) {
  return apiRequest('/api/materials', {
    method: 'POST',
    body: JSON.stringify(entry),
  });
}

/**
 * @param {string} materialId
 * @returns {Promise<{ deleted: boolean, id: string }>}
 */
export async function deleteMaterialEntry(materialId) {
  return apiRequest(`/api/materials/${encodeURIComponent(materialId)}`, {
    method: 'DELETE',
  });
}

// ============================================================================
// SAVED BOQs (SQL Persistence)
// ============================================================================

/** @returns {Promise<import('../types/slate').SavedBoq[]>} */
export async function getSavedBoqs() {
  return apiRequest('/api/boqs', { method: 'GET' });
}

/**
 * @param {import('../types/slate').SavedBoq} boqPayload
 * @returns {Promise<import('../types/slate').SavedBoq>}
 */
export async function saveBoq(boqPayload) {
  return apiRequest('/api/boqs', {
    method: 'POST',
    body: JSON.stringify(boqPayload),
  });
}

/**
 * @param {string} boqId
 * @returns {Promise<{ deleted: boolean }>}
 */
export async function deleteSavedBoq(boqId) {
  return apiRequest(`/api/boqs/${encodeURIComponent(boqId)}`, {
    method: 'DELETE',
  });
}

// ============================================================================
// PURCHASE ORDERS & RECEIPTS (SQL Persistence)
// ============================================================================

/** @returns {Promise<import('../types/slate').PurchaseOrder[]>} */
export async function getOrders() {
  return apiRequest('/api/orders', { method: 'GET' });
}

/**
 * @param {Omit<import('../types/slate').PurchaseOrder, 'id' | 'receiptNo' | 'createdAt' | 'status' | 'userId' | 'buyerName' | 'buyerUsername'>} orderPayload
 * @returns {Promise<import('../types/slate').PurchaseOrder>}
 */
export async function createPurchaseOrder(orderPayload) {
  return apiRequest('/api/orders', {
    method: 'POST',
    body: JSON.stringify(orderPayload),
  });
}

/**
 * @param {string} orderId
 * @returns {Promise<{ deleted: boolean }>}
 */
export async function deleteOrder(orderId) {
  return apiRequest(`/api/orders/${encodeURIComponent(orderId)}`, {
    method: 'DELETE',
  });
}

