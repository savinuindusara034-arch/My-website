import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  DEFAULT_SITE_SETTINGS,
} from '../data/seedCatalog';
import type {
  AdminAllowlistEntry,
  Category,
  Product,
  SiteSettings,
} from '../types/marketplace';
import { generateSafeId } from '../utils/catalogLogic';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

export const OWNER_EMAIL = 'savinuindusara034@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

export async function verifyAdminAccess(uid: string, email: string | null, emailVerified: boolean): Promise<boolean> {
  if (!emailVerified) return false;
  if (email?.toLowerCase() === OWNER_EMAIL.toLowerCase()) return true;
  const path = `adminAllowlist/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'adminAllowlist', uid));
    if (!snap.exists()) return false;
    const data = snap.data();
    return data.active === true;
  } catch {
    return false;
  }
}

export async function loginAdminWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth, provider);
}

export async function loginAdminWithEmailPassword(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function requestAdminPasswordReset(email: string) {
  return sendPasswordResetEmail(auth, email.trim());
}

export async function logoutAdmin() {
  return signOut(auth);
}

export async function fetchPublicCatalog(): Promise<{
  products: Product[];
  categories: Category[];
  siteSettings: SiteSettings;
  fromFirestore: boolean;
}> {
  let categories: Category[] = [];
  let products: Product[] = [];
  let siteSettings: SiteSettings = DEFAULT_SITE_SETTINGS;
  let fromFirestore = false;

  try {
    const catQuery = query(collection(db, 'categories'), orderBy('displayOrder', 'asc'), limit(100));
    const catSnap = await getDocs(catQuery);
    categories = catSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        slug: String(data.slug || ''),
        description: String(data.description || ''),
        displayOrder: Number(data.displayOrder || 0),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }

  try {
    const prodQuery = query(collection(db, 'products'), orderBy('createdAt', 'desc'), limit(200));
    const prodSnap = await getDocs(prodQuery);
    products = prodSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        slug: String(data.slug || ''),
        description: String(data.description || ''),
        categoryId: String(data.categoryId || ''),
        brand: String(data.brand || ''),
        regularPrice: Number(data.regularPrice || 0),
        salePrice: data.salePrice === null || data.salePrice === undefined ? null : Number(data.salePrice),
        images: Array.isArray(data.images) ? data.images.map(String) : [],
        sellerUrl: String(data.sellerUrl || ''),
        specifications:
          data.specifications && typeof data.specifications === 'object'
            ? Object.fromEntries(
                Object.entries(data.specifications).map(([k, v]) => [String(k), String(v)])
              )
            : {},
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
        availability: data.availability || 'in_stock',
        featured: Boolean(data.featured),
        isTrending: Boolean(data.isTrending),
        isNewArrival: Boolean(data.isNewArrival),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }

  try {
    const settingsSnap = await getDoc(doc(db, 'siteSettings', 'global'));
    if (settingsSnap.exists()) {
      const data = settingsSnap.data();
      siteSettings = {
        id: settingsSnap.id,
        siteName: String(data.siteName || DEFAULT_SITE_SETTINGS.siteName),
        tagline: String(data.tagline || DEFAULT_SITE_SETTINGS.tagline),
        announcementText: String(data.announcementText ?? DEFAULT_SITE_SETTINGS.announcementText),
        supportEmail: String(data.supportEmail || DEFAULT_SITE_SETTINGS.supportEmail),
        currency: data.currency || 'USD',
        heroSlides: Array.isArray(data.heroSlides) && data.heroSlides.length > 0
          ? data.heroSlides
          : DEFAULT_SITE_SETTINGS.heroSlides,
        updatedAt: toIsoString(data.updatedAt),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'siteSettings/global');
  }

  if (categories.length > 0 || products.length > 0) {
    fromFirestore = true;
  }

  return {
    products: products.length > 0 ? products : DEFAULT_PRODUCTS,
    categories: categories.length > 0 ? categories : DEFAULT_CATEGORIES,
    siteSettings,
    fromFirestore,
  };
}

export async function seedCatalogToFirestore(): Promise<void> {
  const catBatch = writeBatch(db);
  for (const cat of DEFAULT_CATEGORIES) {
    catBatch.set(doc(db, 'categories', cat.id), {
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      displayOrder: cat.displayOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  catBatch.set(doc(db, 'siteSettings', 'global'), {
    id: 'global',
    siteName: DEFAULT_SITE_SETTINGS.siteName,
    tagline: DEFAULT_SITE_SETTINGS.tagline,
    announcementText: DEFAULT_SITE_SETTINGS.announcementText,
    supportEmail: DEFAULT_SITE_SETTINGS.supportEmail,
    currency: DEFAULT_SITE_SETTINGS.currency,
    heroSlides: DEFAULT_SITE_SETTINGS.heroSlides,
    updatedAt: serverTimestamp(),
  });

  try {
    await catBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'categories');
  }

  const prodBatch = writeBatch(db);
  for (const prod of DEFAULT_PRODUCTS) {
    prodBatch.set(doc(db, 'products', prod.id), {
      id: prod.id,
      name: prod.name,
      slug: prod.slug,
      description: prod.description,
      categoryId: prod.categoryId,
      brand: prod.brand,
      regularPrice: prod.regularPrice,
      salePrice: prod.salePrice,
      images: prod.images,
      sellerUrl: prod.sellerUrl,
      specifications: prod.specifications,
      tags: prod.tags,
      availability: prod.availability,
      featured: prod.featured,
      isTrending: prod.isTrending,
      isNewArrival: prod.isNewArrival,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await prodBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

export async function createProductInFirestore(
  payload: Omit<Product, 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `products/${payload.id}`;
  try {
    await setDoc(doc(db, 'products', payload.id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProductInFirestore(
  id: string,
  payload: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `products/${id}`;
  try {
    await updateDoc(doc(db, 'products', id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductInFirestore(id: string): Promise<void> {
  const path = `products/${id}`;
  try {
    await deleteDoc(doc(db, 'products', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createCategoryInFirestore(
  payload: Omit<Category, 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `categories/${payload.id}`;
  try {
    await setDoc(doc(db, 'categories', payload.id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCategoryInFirestore(
  id: string,
  payload: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `categories/${id}`;
  try {
    await updateDoc(doc(db, 'categories', id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCategoryInFirestore(id: string): Promise<void> {
  const path = `categories/${id}`;
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSiteSettingsInFirestore(
  payload: Omit<SiteSettings, 'id' | 'updatedAt'>
): Promise<void> {
  const path = 'siteSettings/global';
  try {
    await setDoc(doc(db, 'siteSettings', 'global'), {
      id: 'global',
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function uploadProductImageToStorage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files are supported.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be smaller than 5 MB.');
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
  const storageRef = ref(storage, `products/${Date.now()}-${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

export async function subscribeToNewsletter(email: string): Promise<void> {
  const id = generateSafeId('sub');
  const path = `newsletterSubscribers/${id}`;
  try {
    await setDoc(doc(db, 'newsletterSubscribers', id), {
      id,
      email: email.trim().toLowerCase(),
      subscribedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAdminAllowlist(): Promise<AdminAllowlistEntry[]> {
  const path = 'adminAllowlist';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        email: String(data.email || ''),
        role: data.role === 'owner' ? 'owner' : 'admin',
        active: Boolean(data.active),
        createdAt: toIsoString(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminAllowlistEntry(entry: {
  uid: string;
  email: string;
  role: 'owner' | 'admin';
  active: boolean;
}): Promise<void> {
  const path = `adminAllowlist/${entry.uid}`;
  try {
    await setDoc(doc(db, 'adminAllowlist', entry.uid), {
      ...entry,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminAllowlistEntry(uid: string): Promise<void> {
  const path = `adminAllowlist/${uid}`;
  try {
    await deleteDoc(doc(db, 'adminAllowlist', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
