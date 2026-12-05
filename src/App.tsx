/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { TopBar } from './components/TopBar';
import { WelcomeView } from './components/WelcomeView';
import { CatalogueView } from './components/CatalogueView';
import { AuthView } from './components/AuthView';
import { DashboardView } from './components/DashboardView';
import { UploaderView } from './components/UploaderView';
import { CalculatorView } from './components/CalculatorView';
import { CheckoutView } from './components/CheckoutView';
import { ReceiptView } from './components/ReceiptView';
import { EditProfileModal } from './components/EditProfileModal';
import type {
  BoqLineItem,
  MaterialItem,
  PurchaseOrder,
  RoutePath,
  SavedBoq,
  SlateUser,
} from './types/slate';
import {
  addMaterialEntry,
  createPurchaseOrder,
  deleteMaterialEntry,
  deleteOrder,
  deleteSavedBoq,
  deleteUserAccount,
  getCurrentUser,
  getMaterials,
  getOrders,
  getSavedBoqs,
  logoutUser,
  restoreSession,
  saveBoq,
  updateMaterialPrice,
  updateUserProfile,
} from './services/dataService';

const VALID_ROUTES: RoutePath[] = [
  '/',
  '/catalogue',
  '/auth',
  '/dashboard',
  '/uploader',
  '/calculator',
  '/checkout',
  '/receipt',
];

const PROTECTED_ROUTES: RoutePath[] = [
  '/dashboard',
  '/uploader',
  '/calculator',
  '/checkout',
  '/receipt',
];

function parseRequestedRoute(): RoutePath {
  const path = window.location.pathname as RoutePath;
  if (VALID_ROUTES.includes(path)) {
    return path;
  }
  return '/';
}

function parseInitialRoute(hasSession: boolean): RoutePath {
  const path = parseRequestedRoute();
  if (PROTECTED_ROUTES.includes(path) && !hasSession) {
    return '/auth';
  }
  return path;
}

function createBlankBoq(user: SlateUser): SavedBoq {
  const now = new Date().toISOString();
  return {
    id: '',
    referenceCode: `SLATE-CDO-${new Date().getFullYear()}-${String(
      Math.floor(100 + Math.random() * 899)
    )}`,
    userId: user.id,
    projectTitle: 'New CDO Structural Estimate',
    locationBarangay: user.barangay || 'Carmen',
    clientName: user.organization || user.fullName,
    concreteClass: 'A',
    items: [],
    contingencyPercent: 5,
    subtotal: 0,
    grandTotal: 0,
    createdAt: now,
    updatedAt: now,
  };
}

export default function App() {
  const [user, setUser] = useState<SlateUser | null>(() => getCurrentUser());
  const [route, setRoute] = useState<RoutePath>(() => parseRequestedRoute());
  const [isRestoringSession, setIsRestoringSession] = useState<boolean>(() => !getCurrentUser());
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [savedBoqs, setSavedBoqs] = useState<SavedBoq[]>([]);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [activeBoq, setActiveBoq] = useState<SavedBoq | null>(() => {
    const active = getCurrentUser();
    return active ? createBlankBoq(active) : null;
  });
  const [activeReceipt, setActiveReceipt] = useState<PurchaseOrder | null>(null);
  // Display theme lives strictly in frontend state (never stored in SQL)
  const [displayTheme, setDisplayTheme] = useState<'drafting-light' | 'drafting-dark'>(
    'drafting-light'
  );
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', displayTheme === 'drafting-dark');
  }, [displayTheme]);

  useEffect(() => {
    let cancelled = false;
    restoreSession()
      .then(async (restoredUser) => {
        if (cancelled) return;
        if (restoredUser) {
          setUser(restoredUser);
          setActiveBoq((prev) => prev || createBlankBoq(restoredUser));
          try {
            const [boqsList, ordersList] = await Promise.all([
              getSavedBoqs(),
              getOrders(),
            ]);
            if (!cancelled) {
              setSavedBoqs(boqsList);
              setOrders(ordersList);
            }
          } catch (err) {
            console.error('Failed to load user workspace data:', err);
          }
        } else {
          const requested = parseRequestedRoute();
          if (PROTECTED_ROUTES.includes(requested)) {
            setRoute('/auth');
            if (window.location.pathname !== '/auth') {
              window.history.replaceState({ route: '/auth' }, '', '/auth');
            }
          }
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsRestoringSession(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    getMaterials()
      .then((items) => {
        if (!cancelled) {
          setMaterials(items);
        }
      })
      .catch((err) => {
        console.error('Failed to load SQL catalogue:', err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const navigate = (nextRoute: RoutePath) => {
    const resolved =
      PROTECTED_ROUTES.includes(nextRoute) && !user ? '/auth' : nextRoute;

    setRoute(resolved);
    if (window.location.pathname !== resolved) {
      window.history.pushState({ route: resolved }, '', resolved);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  useEffect(() => {
    const onPopState = () => {
      const target = parseInitialRoute(Boolean(getCurrentUser()));
      setRoute(target);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshUserLedger = async () => {
    const [boqsList, ordersList] = await Promise.all([
      getSavedBoqs(),
      getOrders(),
    ]);
    setSavedBoqs(boqsList);
    setOrders(ordersList);
  };

  const handleAuthSuccess = async (authenticatedUser: SlateUser) => {
    setUser(authenticatedUser);
    setActiveBoq(createBlankBoq(authenticatedUser));
    await refreshUserLedger();
    setRoute('/dashboard');
    if (window.location.pathname !== '/dashboard') {
      window.history.pushState({ route: '/dashboard' }, '', '/dashboard');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setSavedBoqs([]);
    setOrders([]);
    setActiveBoq(null);
    setActiveReceipt(null);
    setIsEditProfileOpen(false);
    navigate('/');
  };

  const handleUpdateProfile = async (payload: {
    fullName: string;
    organization: string;
    username: string;
    password?: string;
    confirmPassword?: string;
  }) => {
    const updatedUser = await updateUserProfile(payload);
    setUser(updatedUser);
    const refreshedMaterials = await getMaterials();
    setMaterials(refreshedMaterials);
  };

  const handleDeleteAccount = async () => {
    await deleteUserAccount();
    setUser(null);
    setSavedBoqs([]);
    setOrders([]);
    setActiveBoq(null);
    setActiveReceipt(null);
    setIsEditProfileOpen(false);
    try {
      const refreshedMaterials = await getMaterials();
      setMaterials(refreshedMaterials);
    } catch {
      // Public catalogue reload failure does not block revocation
    }
    navigate('/');
  };

  const handleStartNewBoq = () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    setActiveBoq(createBlankBoq(user));
    navigate('/calculator');
  };

  const handleOpenBoq = (boq: SavedBoq) => {
    setActiveBoq(JSON.parse(JSON.stringify(boq)));
    navigate('/calculator');
  };

  const handleDeleteBoq = async (boqId: string) => {
    if (!user) return;
    await deleteSavedBoq(boqId);
    setSavedBoqs((prev) => prev.filter((b) => b.id !== boqId));
  };

  const handleSaveBoq = async (
    boq: SavedBoq,
    _options?: { silent?: boolean }
  ): Promise<SavedBoq | void> => {
    if (!user) return;
    const saved = await saveBoq({ ...boq, userId: user.id });
    setActiveBoq((prev) =>
      prev && prev.referenceCode === saved.referenceCode
        ? {
            ...prev,
            id: saved.id,
            createdAt: saved.createdAt,
            updatedAt: saved.updatedAt,
          }
        : prev
    );
    setSavedBoqs((prev) => {
      const exists = prev.some((b) => b.id === saved.id);
      if (exists) {
        return [saved, ...prev.filter((b) => b.id !== saved.id)];
      }
      return [saved, ...prev];
    });
    return saved;
  };

  const handleRefreshMaterials = async (): Promise<MaterialItem[]> => {
    const latest = await getMaterials();
    setMaterials(latest);
    return latest;
  };

  const handleProceedToCheckout = async (boq: SavedBoq) => {
    if (!user) return;
    try {
      const saved = await saveBoq({ ...boq, userId: user.id });
      setActiveBoq(saved);
      setSavedBoqs((prev) => [saved, ...prev.filter((b) => b.id !== saved.id)]);
    } catch {
      setActiveBoq(boq);
    }
    navigate('/checkout');
  };

  const handleUpdatePrice = async (
    materialId: string,
    newPrice: number,
    inStock: boolean
  ) => {
    if (!user) return;
    const updatedItem = await updateMaterialPrice(materialId, newPrice, inStock);
    setMaterials((prev) =>
      prev.map((m) => (m.id === updatedItem.id ? updatedItem : m))
    );
  };

  const handleAddMaterial = async (entry: {
    code?: string;
    name: string;
    category: MaterialItem['category'];
    tags?: string;
    specification: string;
    unit: string;
    supplier: string;
    barangay: string;
    unitPrice: number;
  }) => {
    if (!user) return;
    const created = await addMaterialEntry(entry);
    setMaterials((prev) => [created, ...prev]);
  };

  const handleDeleteMaterial = async (materialId: string) => {
    if (!user) return;
    await deleteMaterialEntry(materialId);
    setMaterials((prev) => prev.filter((m) => m.id !== materialId));
  };

  const handleCompleteOrder = async (payload: {
    selectedItems: BoqLineItem[];
    deliveryBarangay: string;
    deliveryAddress: string;
    paymentChannel: string;
    bankProxyRef: string;
    legalAcceptedAt: string;
  }) => {
    if (!user || !activeBoq) {
      throw new Error('Active session and BOQ required.');
    }
    const groupsMap = new Map<string, BoqLineItem[]>();
    for (const item of payload.selectedItems) {
      if (item.quantity <= 0) continue;
      const key = `${item.supplier}__${item.barangay}`;
      const list = groupsMap.get(key) || [];
      list.push(item);
      groupsMap.set(key, list);
    }

    const groups = Array.from(groupsMap.entries()).map(([key, items]) => {
      const [supplier, barangay] = key.split('__');
      const subtotal = Number(
        items.reduce((s, row) => s + row.quantity * row.unitPrice, 0).toFixed(2)
      );
      return { supplier, barangay, items, subtotal };
    });

    const grandTotal = Number(
      groups.reduce((s, g) => s + g.subtotal, 0).toFixed(2)
    );

    const created = await createPurchaseOrder({
      projectTitle: activeBoq.projectTitle,
      boqReferenceCode: activeBoq.referenceCode,
      deliveryBarangay: payload.deliveryBarangay,
      deliveryAddress: payload.deliveryAddress,
      paymentChannel: payload.paymentChannel,
      bankProxyRef: payload.bankProxyRef,
      groups,
      grandTotal,
      legalAcceptedAt: payload.legalAcceptedAt,
    });

    await refreshUserLedger();
    setActiveReceipt(created);
    navigate('/receipt');
    return created;
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!user) return;
    await deleteOrder(orderId);
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    setActiveReceipt((prev) => (prev && prev.id === orderId ? null : prev));
    navigate('/dashboard');
  };

  const handleViewOrderReceipt = (order: PurchaseOrder) => {
    setActiveReceipt(order);
    navigate('/receipt');
  };

  const resolvedBoq =
    activeBoq || (user ? createBlankBoq(user) : null);

  return (
    <div className="min-h-screen bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] flex flex-col">
      <TopBar
        currentRoute={route}
        user={user}
        displayTheme={displayTheme}
        onToggleDisplayTheme={() =>
          setDisplayTheme((prev) =>
            prev === 'drafting-light' ? 'drafting-dark' : 'drafting-light'
          )
        }
        onNavigate={navigate}
        onOpenEditProfile={() => setIsEditProfileOpen(true)}
        onLogout={handleLogout}
      />

      {route === '/' && (
        <WelcomeView
          user={user}
          materialCount={materials.length}
          onNavigate={navigate}
        />
      )}

      {route === '/catalogue' && (
        <CatalogueView
          materials={materials}
          user={user}
          onNavigate={navigate}
        />
      )}

      {route === '/auth' && (
        <AuthView
          onAuthSuccess={handleAuthSuccess}
          onNavigate={navigate}
        />
      )}

      {isRestoringSession && PROTECTED_ROUTES.includes(route) && !user ? (
        <main className="flex-1 flex items-center justify-center p-8">
          <div className="border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] px-6 py-4 font-mono-tabular text-xs uppercase tracking-wider text-[#1b1e20] dark:text-[#fbf8ef]">
            Restoring SLATE workspace session...
          </div>
        </main>
      ) : null}

      {route === '/dashboard' && user && (
        <DashboardView
          user={user}
          savedBoqs={savedBoqs}
          orders={orders}
          onStartNewBoq={handleStartNewBoq}
          onOpenBoq={handleOpenBoq}
          onDeleteBoq={handleDeleteBoq}
          onViewOrderReceipt={handleViewOrderReceipt}
          onNavigate={navigate}
        />
      )}

      {route === '/uploader' && user && (
        <UploaderView
          user={user}
          materials={materials}
          onUpdatePrice={handleUpdatePrice}
          onAddMaterial={handleAddMaterial}
          onDeleteMaterial={handleDeleteMaterial}
          onNavigate={navigate}
        />
      )}

      {route === '/calculator' && user && resolvedBoq && (
        <CalculatorView
          materials={materials}
          activeBoq={resolvedBoq}
          onChangeBoq={setActiveBoq}
          onSaveBoq={handleSaveBoq}
          onRefreshMaterials={handleRefreshMaterials}
          onProceedToCheckout={handleProceedToCheckout}
          onNavigate={navigate}
        />
      )}

      {route === '/checkout' && user && resolvedBoq && (
        <CheckoutView
          user={user}
          activeBoq={resolvedBoq}
          materials={materials}
          onCompleteOrder={handleCompleteOrder}
          onNavigate={navigate}
        />
      )}

      {route === '/receipt' && user && (
        <ReceiptView
          order={activeReceipt}
          materials={materials}
          onDeleteOrder={handleDeleteOrder}
          onNavigate={navigate}
        />
      )}

      {user && isEditProfileOpen && (
        <EditProfileModal
          user={user}
          onClose={() => setIsEditProfileOpen(false)}
          onSave={handleUpdateProfile}
          onDeleteAccount={handleDeleteAccount}
        />
      )}
    </div>
  );
}
