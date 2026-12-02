export type UserRole = 'Estimator' | 'Uploader';

export type RoutePath =
  | '/'
  | '/catalogue'
  | '/auth'
  | '/dashboard'
  | '/uploader'
  | '/calculator'
  | '/checkout'
  | '/receipt';

export interface SlateUser {
  id: string;
  username: string;
  password?: string;
  fullName: string;
  organization: string;
  roles: UserRole[];
  barangay: string;
  createdAt: string;
}

export type MaterialCategory =
  | 'Cement'
  | 'Steel'
  | 'Aggregates'
  | 'Blocks'
  | 'Lumber'
  | 'Plywood'
  | 'Bricks'
  | 'Mortar'
  | 'Tiles'
  | 'Roofing'
  | 'Glass'
  | 'Insulation'
  | 'Drywall'
  | 'Pipes'
  | 'Wiring'
  | 'Paint'
  | 'Fasteners';

export interface MaterialItem {
  id: string;
  code: string;
  name: string;
  category: MaterialCategory;
  tags: string;
  specification: string;
  unit: string;
  supplier: string;
  barangay: string;
  unitPrice: number;
  updatedAt: string;
  updatedBy: string;
  ownerUserId: string | null;
  inStock: boolean;
}

export interface BoqLineItem {
  id: string;
  dpwhItemNo: string;
  materialId?: string;
  description: string;
  specification: string;
  supplier: string;
  barangay: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  wastePercent: number;
  catalogMissing?: boolean;
}

export interface SavedBoq {
  id: string;
  referenceCode: string;
  userId: string;
  projectTitle: string;
  locationBarangay: string;
  clientName: string;
  concreteClass: 'AA' | 'A' | 'B' | 'C';
  items: BoqLineItem[];
  contingencyPercent: number;
  subtotal: number;
  grandTotal: number;
  updatedAt: string;
  createdAt: string;
}

export interface SupplierOrderGroup {
  supplier: string;
  barangay: string;
  items: BoqLineItem[];
  subtotal: number;
}

export interface PurchaseOrder {
  id: string;
  receiptNo: string;
  userId: string;
  buyerName: string;
  buyerUsername: string;
  projectTitle: string;
  boqReferenceCode: string;
  deliveryBarangay: string;
  deliveryAddress: string;
  paymentChannel: string;
  bankProxyRef: string;
  groups: SupplierOrderGroup[];
  grandTotal: number;
  legalAcceptedAt: string;
  createdAt: string;
  status: 'Confirmed' | 'Dispatched';
}
