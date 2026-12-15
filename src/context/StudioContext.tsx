import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithPopup } from 'firebase/auth';
import {
  auth,
  db,
  deleteStorageFileByPath,
  googleAuthProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase.ts';
import type {
  AdminUserRecord,
  AvailableSlotRecord,
  Booking,
  CustomerProfile,
  FAQItem,
  IdeaSubmission,
  Inquiry,
  LiveDeliveryStats,
  PaymentRecord,
  PaymentVerificationRecord,
  PortfolioItem,
  PortfolioMediaRecord,
  Project,
  ProjectTask,
  PushNotificationPayload,
  Review,
  SlotReservationRecord,
  StatusHistoryRecord,
  StudioNotification,
  StudioPrivateConfig,
  StudioPublicConfig,
  StudioServiceRecord,
  StudioSettings,
  UserAccount,
} from '../types/index.ts';
import { calculateIdeaRevenue, calculateProjectProgress } from '../utils/pricing.ts';
import { calculateLiveDeliveryStats } from '../utils/deliveryStats.ts';
import {
  buildSlotReservationId,
  calculateAdvanceSplit,
  checkDuplicateBooking,
  generateBookingRef,
  normalizeSlotKey,
  validateBookingInput,
} from '../utils/booking.ts';
import { resolveCanonicalBookingStatus } from '../services/studioApi.ts';

const OWNER_EMAILS = ['unknowneditor910@gmail.com', 'kosanasreeharsha44@gmail.com'];

export function isStudioOwnerEmail(email?: string | null): boolean {
  if (!email) return false;
  return OWNER_EMAILS.includes(email.trim().toLowerCase());
}

const DEFAULT_SETTINGS: StudioSettings = {
  contactEmail: 'unknowneditor910@gmail.com',
  instagramHandle: 'ur_harsha0',
  heroHeadline: 'See your story differently.',
  heroTagline:
    'Drishya is directed by Harsha. Cinematic video editing, color grading, and creative co-creation.',
  autoReplyTemplate:
    'Hi {NAME},\n\nThank you for reaching out to Drishya! Harsha has received your message regarding {SERVICE}.\n\nWe review all requests within 12-24 hours and will follow up directly on {CONTACT_METHOD} with next steps.\n\nHarsha | Drishya Studio\nInstagram: @ur_harsha0',
  enableTwoFactor: true,
  backupLastRun: '',
};

const EMPTY_STUDIO_CONFIG: StudioPublicConfig = {
  id: 'public',
  whatsappNumber: '',
  upiId: '',
  paymentQrDataUrl: '',
  paymentQrStoragePath: '',
  paymentInstructions: '',
  availableSlots: [],
  serviceRates: [],
  updatedAt: '',
};

const EMPTY_PRIVATE_CONFIG: StudioPrivateConfig = {
  id: 'private',
  contactEmail: DEFAULT_SETTINGS.contactEmail,
  instagramHandle: DEFAULT_SETTINGS.instagramHandle,
  autoReplyTemplate: DEFAULT_SETTINGS.autoReplyTemplate,
  updatedAt: '',
};

const LEGACY_LOCAL_STORAGE_KEYS = [
  'drishya_clean_settings_v2',
  'drishya_clean_projects_v2',
  'drishya_clean_inquiries_v2',
  'drishya_clean_ideas_v2',
  'drishya_clean_portfolio_v2',
  'drishya_clean_reviews_v2',
  'drishya_clean_team_v2',
  'drishya_clean_user_v2',
  'drishya_clean_faqs_v2',
  'drishya_clean_notifications_v2',
  'drishya_clean_push_alerts_v2',
  'drishya_clean_auth_v2',
  'drishya_clean_bookings_v1',
  'drishya_clean_studio_config_v1',
];

function createEntityId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${Date.now()}_${rand}`;
}

function logFirestoreDiagnostic(error: unknown, operationType: OperationType, path: string | null) {
  const info = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
    },
  };
  console.error('Firestore Error:', JSON.stringify(info));
}

interface StudioContextType {
  settings: StudioSettings;
  privateConfig: StudioPrivateConfig;
  updateSettings: (newSettings: Partial<StudioSettings>) => void;
  savePrivateConfig: (updates: Partial<Omit<StudioPrivateConfig, 'id'>>) => Promise<void>;

  deliveryStats: LiveDeliveryStats;
  currentUser: UserAccount;

  // Owner CRM, Services, Slots, Payments, Media & Audit Collections
  adminUsers: AdminUserRecord[];
  customers: CustomerProfile[];
  services: StudioServiceRecord[];
  availableSlots: AvailableSlotRecord[];
  slotReservations: SlotReservationRecord[];
  paymentRecords: PaymentRecord[];
  paymentVerifications: PaymentVerificationRecord[];
  portfolioMedia: PortfolioMediaRecord[];
  statusHistory: StatusHistoryRecord[];

  // Admin management actions
  saveAdminUser: (record: {
    id: string;
    email: string;
    displayName: string;
    role: 'owner' | 'admin';
    active: boolean;
  }) => Promise<void>;
  deleteAdminUser: (id: string) => Promise<void>;
  updateCustomerNotes: (customerId: string, notes: string) => Promise<void>;

  // Projects (Firestore persisted, owner-only)
  projects: Project[];
  addProject: (p: Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'progressPercent'>) => Promise<Project>;
  updateProject: (id: string, updates: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  toggleProjectTask: (projectId: string, taskId: string) => Promise<void>;
  addProjectTask: (projectId: string, label: string) => Promise<void>;
  deleteProjectTask: (projectId: string, taskId: string) => Promise<void>;

  // Inquiries (Public create -> Firestore; Owner read/update/delete)
  inquiries: Inquiry[];
  submitInquiry: (
    data: Omit<Inquiry, 'id' | 'status' | 'createdAt'>
  ) => Promise<{ success: boolean; inquiry?: Inquiry; error?: string }>;
  updateInquiryStatus: (id: string, status: Inquiry['status']) => Promise<void>;
  convertInquiryToProject: (inquiryId: string) => Promise<Project | null>;
  deleteInquiry: (id: string) => Promise<void>;

  // Creative Concepts (Legacy-compatible Firestore persisted)
  ideas: IdeaSubmission[];
  submitIdea: (
    data: Omit<
      IdeaSubmission,
      'id' | 'status' | 'sharePercent' | 'amountEarned' | 'amountOwed' | 'amountPaid' | 'createdAt'
    >
  ) => Promise<{ success: boolean; idea?: IdeaSubmission; error?: string }>;
  updateIdeaStatus: (id: string, status: IdeaSubmission['status']) => Promise<void>;
  updateIdeaFinancials: (
    id: string,
    amountEarned: number,
    sharePercent: number,
    amountPaid: number,
    payoutNotes?: string
  ) => void;
  deleteIdea: (id: string) => Promise<void>;

  // Reviews System
  reviews: Review[];
  submitReview: (
    projectId: string,
    clientName: string,
    rating: number,
    comment: string,
    service?: string
  ) => Promise<{ success: boolean; review?: Review; error?: string }>;
  approveReview: (id: string) => Promise<void>;
  deleteReview: (id: string) => Promise<void>;

  // Portfolio & Tracked Media Assets
  portfolio: PortfolioItem[];
  addPortfolioItem: (
    item: Omit<PortfolioItem, 'id'>,
    uploadedMedia?: { kind: PortfolioMediaRecord['kind']; storagePath: string; downloadUrl: string; mimeType: string; sizeBytes: number }
  ) => Promise<PortfolioItem>;
  updatePortfolioItem: (id: string, updates: Partial<PortfolioItem>) => Promise<void>;
  deletePortfolioItem: (id: string) => Promise<void>;
  movePortfolioItem: (id: string, direction: 'up' | 'down') => Promise<void>;

  // FAQs (UI read-only helpers kept minimal)
  faqs: FAQItem[];

  // Bookings, Atomic Slot Locking & 50% Advance Payment Verification
  bookings: Booking[];
  studioConfig: StudioPublicConfig;
  submitBooking: (data: {
    serviceId: string;
    serviceTitle: string;
    appName?: string;
    clientName: string;
    clientEmail: string;
    clientPhone?: string;
    clientInstagram?: string;
    preferredDate: string;
    preferredSlot: string;
    projectDetails: string;
    referenceLink?: string;
    totalPriceInr: number | null;
    paymentReference?: string;
  }) => Promise<{ success: boolean; booking?: Booking; error?: string }>;
  submitBookingPaymentReference: (data: {
    bookingId: string;
    bookingRef: string;
    paymentRecordId?: string;
    submittedUtr: string;
  }) => Promise<{ success: boolean; verification?: PaymentVerificationRecord; error?: string }>;
  updateBooking: (
    id: string,
    updates: Partial<Pick<Booking, 'bookingStatus' | 'paymentStatus' | 'paymentReference' | 'totalPriceInr' | 'adminNotes'>>
  ) => Promise<void>;
  verifyPaymentSubmission: (params: {
    verificationId: string;
    bookingId: string;
    decision: 'Verified' | 'Rejected';
    notes?: string;
  }) => Promise<void>;
  deleteBooking: (id: string) => Promise<void>;
  saveStudioConfig: (updates: Partial<Omit<StudioPublicConfig, 'id'>>) => Promise<void>;

  // In-session Notifications (Owner only)
  notifications: StudioNotification[];
  pushAlerts: PushNotificationPayload[];
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;
  clearPushAlerts: () => void;

  // Zero-Trust Firebase Auth
  isAuthReady: boolean;
  firebaseOwnerVerified: boolean;
  authError: string | null;
  dbError: string | null;
  isAdminLoggedIn: boolean;
  loginWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;

  activeReviewProjectId: string | null;
  setActiveReviewProjectId: (id: string | null) => void;
}

const StudioContext = createContext<StudioContextType | undefined>(undefined);

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_SETTINGS);
  const [privateConfig, setPrivateConfig] = useState<StudioPrivateConfig>(EMPTY_PRIVATE_CONFIG);
  const [currentUser, setCurrentUser] = useState<UserAccount>({
    id: '',
    name: 'Guest',
    email: '',
    role: 'team',
  });

  // Public collections (real-time synced from Firestore)
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [services, setServices] = useState<StudioServiceRecord[]>([]);
  const [availableSlots, setAvailableSlots] = useState<AvailableSlotRecord[]>([]);
  const [slotReservations, setSlotReservations] = useState<SlotReservationRecord[]>([]);
  const [studioConfig, setStudioConfig] = useState<StudioPublicConfig>(EMPTY_STUDIO_CONFIG);

  // Owner-only private collections (empty unless verified owner is authenticated)
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [paymentRecords, setPaymentRecords] = useState<PaymentRecord[]>([]);
  const [paymentVerifications, setPaymentVerifications] = useState<PaymentVerificationRecord[]>([]);
  const [portfolioMedia, setPortfolioMedia] = useState<PortfolioMediaRecord[]>([]);
  const [statusHistory, setStatusHistory] = useState<StatusHistoryRecord[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [ideas, setIdeas] = useState<IdeaSubmission[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  const [notifications, setNotifications] = useState<StudioNotification[]>([]);
  const [pushAlerts, setPushAlerts] = useState<PushNotificationPayload[]>([]);
  const [faqs] = useState<FAQItem[]>([]);

  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [firebaseOwnerVerified, setFirebaseOwnerVerified] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [dbError, setDbError] = useState<string | null>(null);
  const [activeReviewProjectId, setActiveReviewProjectId] = useState<string | null>(null);

  // Clear any legacy localStorage persistence keys so browser storage never acts as a primary DB or auth store
  useEffect(() => {
    try {
      for (const key of LEGACY_LOCAL_STORAGE_KEYS) {
        localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage access errors in restricted contexts
    }

    const params = new URLSearchParams(window.location.search);
    const reviewId = params.get('review');
    if (reviewId) {
      setActiveReviewProjectId(reviewId);
    }
  }, []);

  const clearOwnerState = () => {
    setAdminUsers([]);
    setCustomers([]);
    setBookings([]);
    setPaymentRecords([]);
    setPaymentVerifications([]);
    setPortfolioMedia([]);
    setStatusHistory([]);
    setInquiries([]);
    setIdeas([]);
    setProjects([]);
    setPrivateConfig(EMPTY_PRIVATE_CONFIG);
    setSettings(DEFAULT_SETTINGS);
    setNotifications([]);
    setPushAlerts([]);
  };

  // Real Firebase Auth listener — verified studio owner or active /admins/{uid} record only
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active) return;
      if (!firebaseUser) {
        setCurrentUser({ id: '', name: 'Guest', email: '', role: 'team' });
        setFirebaseOwnerVerified(false);
        setAuthError(null);
        clearOwnerState();
        setIsAuthReady(true);
        return;
      }

      const email = firebaseUser.email || '';
      const isVerifiedEmail = Boolean(firebaseUser.emailVerified);
      const isBootstrapped = isVerifiedEmail && isStudioOwnerEmail(email);

      let hasAdminAccess = isBootstrapped;
      let resolvedRole: 'owner' | 'admin' = 'owner';

      if (!hasAdminAccess && isVerifiedEmail) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
          if (adminSnap.exists()) {
            const adminData = adminSnap.data();
            if (adminData.active === true && (adminData.role === 'owner' || adminData.role === 'admin')) {
              hasAdminAccess = true;
              resolvedRole = adminData.role;
            }
          }
        } catch (err) {
          console.warn('Admin lookup skipped:', err);
        }
      }

      if (!active) return;

      if (hasAdminAccess) {
        setCurrentUser({
          id: firebaseUser.uid,
          name: firebaseUser.displayName || 'Harsha (Owner)',
          email,
          role: resolvedRole,
        });
        setFirebaseOwnerVerified(true);
        setAuthError(null);

        if (isBootstrapped) {
          const now = new Date().toISOString();
          try {
            const existingSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
            if (!existingSnap.exists()) {
              await setDoc(doc(db, 'admins', firebaseUser.uid), {
                id: firebaseUser.uid,
                email,
                displayName: firebaseUser.displayName || 'Harsha (Owner)',
                role: 'owner',
                active: true,
                createdAt: now,
                updatedAt: now,
              });
            } else {
              await updateDoc(doc(db, 'admins', firebaseUser.uid), {
                email,
                displayName: firebaseUser.displayName || existingSnap.data().displayName || 'Harsha (Owner)',
                role: 'owner',
                active: true,
                updatedAt: now,
              });
            }
          } catch (err) {
            console.warn('Admin profile sync warning:', err);
          }
        }
      } else {
        setCurrentUser({
          id: firebaseUser.uid,
          name: firebaseUser.displayName || 'Visitor',
          email,
          role: 'team',
        });
        setFirebaseOwnerVerified(false);
        clearOwnerState();
        setAuthError(
          `Signed in as ${email || 'unverified account'}. Owner permissions require Harsha's verified Google account.`
        );
      }

      setIsAuthReady(true);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Public real-time listeners (strictly non-PII, active/visible filtered & bounded)
  useEffect(() => {
    if (!isAuthReady) return undefined;

    const unsubs: (() => void)[] = [];

    // 1. Studio Public Config
    unsubs.push(
      onSnapshot(
        doc(db, 'studio_config', 'public'),
        (docSnap) => {
          if (docSnap.exists()) {
            const d = docSnap.data();
            setStudioConfig({
              id: 'public',
              whatsappNumber: String(d.whatsappNumber || ''),
              upiId: String(d.upiId || ''),
              paymentQrDataUrl: String(d.paymentQrDataUrl || ''),
              paymentQrStoragePath: d.paymentQrStoragePath ? String(d.paymentQrStoragePath) : '',
              paymentInstructions: String(d.paymentInstructions || ''),
              availableSlots: Array.isArray(d.availableSlots)
                ? d.availableSlots.map((s) => String(s)).slice(0, 24)
                : [],
              serviceRates: Array.isArray(d.serviceRates) ? d.serviceRates : [],
              updatedAt: String(d.updatedAt || ''),
            });
          } else {
            setStudioConfig(EMPTY_STUDIO_CONFIG);
          }
        },
        (error) => {
          logFirestoreDiagnostic(error, OperationType.GET, 'studio_config/public');
          setDbError('Could not load studio booking configuration.');
        }
      )
    );

    // 2. Portfolio (Public: visible only; Owner: full catalog)
    const portfolioQuery = firebaseOwnerVerified
      ? query(collection(db, 'portfolio'), limit(100))
      : query(collection(db, 'portfolio'), where('isVisible', '==', true), limit(50));

    unsubs.push(
      onSnapshot(
        portfolioQuery,
        (snapshot) => {
          const items: PortfolioItem[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            items.push({
              id: docSnap.id,
              type: (d.type as PortfolioItem['type']) || 'video',
              title: String(d.title || ''),
              category: (d.category as PortfolioItem['category']) || 'videos',
              tagline: String(d.tagline || ''),
              mediaUrl: String(d.mediaUrl || ''),
              thumbnailUrl: String(d.thumbnailUrl || ''),
              beforeUrl: d.beforeUrl ? String(d.beforeUrl) : undefined,
              afterUrl: d.afterUrl ? String(d.afterUrl) : undefined,
              instagramUrl: d.instagramUrl ? String(d.instagramUrl) : undefined,
              mediaSourceType: d.mediaSourceType as PortfolioItem['mediaSourceType'],
              aspectRatio: d.aspectRatio as PortfolioItem['aspectRatio'],
              duration: d.duration ? String(d.duration) : undefined,
              order: typeof d.order === 'number' ? d.order : 0,
              isVisible: Boolean(d.isVisible),
              createdAt: d.createdAt ? String(d.createdAt) : undefined,
              updatedAt: d.updatedAt ? String(d.updatedAt) : undefined,
            });
          });
          items.sort((a, b) => a.order - b.order || (b.createdAt || '').localeCompare(a.createdAt || ''));
          setPortfolio(items);
        },
        (error) => {
          logFirestoreDiagnostic(error, OperationType.LIST, 'portfolio');
          setDbError('Could not sync portfolio items.');
        }
      )
    );

    // 3. Reviews (Public: approved only; Owner: all)
    const reviewsQuery = firebaseOwnerVerified
      ? query(collection(db, 'reviews'), limit(100))
      : query(collection(db, 'reviews'), where('isApproved', '==', true), limit(50));

    unsubs.push(
      onSnapshot(
        reviewsQuery,
        (snapshot) => {
          const list: Review[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            list.push({
              id: docSnap.id,
              projectId: String(d.projectId || ''),
              projectTitle: String(d.projectTitle || 'Creative Project'),
              clientName: String(d.clientName || 'Client'),
              rating: Number(d.rating) || 5,
              comment: String(d.comment || ''),
              service: String(d.service || 'video_editing'),
              isApproved: Boolean(d.isApproved),
              createdAt: String(d.createdAt || ''),
            });
          });
          list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setReviews(list);
        },
        (error) => {
          logFirestoreDiagnostic(error, OperationType.LIST, 'reviews');
        }
      )
    );

    // 4. Services (Public: active only; Owner: all)
    const servicesQuery = firebaseOwnerVerified
      ? query(collection(db, 'services'), limit(100))
      : query(collection(db, 'services'), where('isActive', '==', true), limit(50));

    unsubs.push(
      onSnapshot(
        servicesQuery,
        (snapshot) => {
          const list: StudioServiceRecord[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            list.push({
              id: docSnap.id,
              title: String(d.title || ''),
              category: (d.category as StudioServiceRecord['category']) || 'general',
              appName: d.appName ? String(d.appName) : undefined,
              description: d.description ? String(d.description) : undefined,
              priceInr: typeof d.priceInr === 'number' ? d.priceInr : null,
              advancePercent: typeof d.advancePercent === 'number' ? d.advancePercent : 50,
              turnaround: d.turnaround ? String(d.turnaround) : undefined,
              isActive: Boolean(d.isActive),
              order: typeof d.order === 'number' ? d.order : 0,
              createdAt: String(d.createdAt || ''),
              updatedAt: String(d.updatedAt || ''),
            });
          });
          list.sort((a, b) => a.order - b.order);
          setServices(list);
        },
        (error) => {
          logFirestoreDiagnostic(error, OperationType.LIST, 'services');
        }
      )
    );

    // 5. Available Slots
    const slotsQuery = firebaseOwnerVerified
      ? query(collection(db, 'available_slots'), limit(50))
      : query(collection(db, 'available_slots'), where('isActive', '==', true), limit(30));

    unsubs.push(
      onSnapshot(
        slotsQuery,
        (snapshot) => {
          const list: AvailableSlotRecord[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            list.push({
              id: docSnap.id,
              label: String(d.label || ''),
              dayWindow: d.dayWindow ? String(d.dayWindow) : undefined,
              isActive: Boolean(d.isActive),
              order: typeof d.order === 'number' ? d.order : 0,
              createdAt: String(d.createdAt || ''),
              updatedAt: String(d.updatedAt || ''),
            });
          });
          list.sort((a, b) => a.order - b.order);
          setAvailableSlots(list);
        },
        (error) => {
          logFirestoreDiagnostic(error, OperationType.LIST, 'available_slots');
        }
      )
    );

    // 6. Zero-PII Slot Reservations (for live double-booking prevention)
    const slotReservationsQuery = query(
      collection(db, 'slot_reservations'),
      where('status', 'in', ['RESERVED', 'CONFIRMED']),
      limit(150)
    );
    unsubs.push(
      onSnapshot(
        slotReservationsQuery,
        (snapshot) => {
          const list: SlotReservationRecord[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            list.push({
              id: docSnap.id,
              preferredDate: String(d.preferredDate || ''),
              slotKey: String(d.slotKey || ''),
              preferredSlot: String(d.preferredSlot || ''),
              status: d.status === 'CONFIRMED' ? 'CONFIRMED' : 'RESERVED',
              createdAt: String(d.createdAt || ''),
              updatedAt: String(d.updatedAt || ''),
            });
          });
          setSlotReservations(list);
        },
        (error) => {
          logFirestoreDiagnostic(error, OperationType.LIST, 'slot_reservations');
        }
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [isAuthReady, firebaseOwnerVerified]);

  // Owner-only real-time listeners (PII, payment ledgers, inquiries, audit log, private config)
  useEffect(() => {
    if (!isAuthReady || !firebaseOwnerVerified) return undefined;

    const unsubs: (() => void)[] = [];

    // 1. Bookings
    unsubs.push(
      onSnapshot(
        query(collection(db, 'bookings'), limit(100)),
        (snapshot) => {
          const list: Booking[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            list.push({
              id: docSnap.id,
              bookingRef: String(d.bookingRef || docSnap.id),
              customerId: d.customerId ? String(d.customerId) : undefined,
              slotReservationId: d.slotReservationId ? String(d.slotReservationId) : undefined,
              paymentRecordId: d.paymentRecordId ? String(d.paymentRecordId) : undefined,
              serviceId: String(d.serviceId || ''),
              serviceTitle: String(d.serviceTitle || ''),
              appName: d.appName ? String(d.appName) : undefined,
              clientName: String(d.clientName || ''),
              clientEmail: String(d.clientEmail || ''),
              clientPhone: d.clientPhone ? String(d.clientPhone) : undefined,
              clientInstagram: d.clientInstagram ? String(d.clientInstagram) : undefined,
              preferredDate: String(d.preferredDate || ''),
              preferredSlot: String(d.preferredSlot || ''),
              projectDetails: String(d.projectDetails || ''),
              referenceLink: d.referenceLink ? String(d.referenceLink) : undefined,
              totalPriceInr: typeof d.totalPriceInr === 'number' ? d.totalPriceInr : null,
              advanceAmountInr: typeof d.advanceAmountInr === 'number' ? d.advanceAmountInr : null,
              remainingAmountInr: typeof d.remainingAmountInr === 'number' ? d.remainingAmountInr : null,
              paymentStatus: (d.paymentStatus as Booking['paymentStatus']) || 'Not Paid Yet',
              paymentReference: d.paymentReference ? String(d.paymentReference) : undefined,
              bookingStatus: (d.bookingStatus as Booking['bookingStatus']) || 'Pending Verification',
              canonicalStatus: d.canonicalStatus as Booking['canonicalStatus'],
              verifiedAt: d.verifiedAt ? String(d.verifiedAt) : undefined,
              verifiedBy: d.verifiedBy ? String(d.verifiedBy) : undefined,
              adminNotes: d.adminNotes ? String(d.adminNotes) : undefined,
              createdAt: String(d.createdAt || ''),
              updatedAt: String(d.updatedAt || d.createdAt || ''),
            });
          });
          list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setBookings(list);
        },
        (error) => {
          logFirestoreDiagnostic(error, OperationType.LIST, 'bookings');
          setDbError('Could not load bookings.');
        }
      )
    );

    // 2. Inquiries
    unsubs.push(
      onSnapshot(
        query(collection(db, 'inquiries'), limit(100)),
        (snapshot) => {
          const list: Inquiry[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            list.push({
              id: docSnap.id,
              name: String(d.name || ''),
              email: String(d.email || ''),
              phone: d.phone ? String(d.phone) : undefined,
              service: (d.service as Inquiry['service']) || 'general_query',
              deadline: d.deadline ? String(d.deadline) : undefined,
              details: String(d.details || ''),
              referenceLink: d.referenceLink ? String(d.referenceLink) : undefined,
              status: (d.status as Inquiry['status']) || 'New',
              createdAt: String(d.createdAt || ''),
            });
          });
          list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setInquiries(list);
        },
        (error) => logFirestoreDiagnostic(error, OperationType.LIST, 'inquiries')
      )
    );

    // 3. Customers
    unsubs.push(
      onSnapshot(
        query(collection(db, 'customers'), limit(100)),
        (snapshot) => {
          const list: CustomerProfile[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            list.push({
              id: docSnap.id,
              name: String(d.name || ''),
              email: String(d.email || ''),
              phone: d.phone ? String(d.phone) : undefined,
              instagramHandle: d.instagramHandle ? String(d.instagramHandle) : undefined,
              lastBookingId: d.lastBookingId ? String(d.lastBookingId) : undefined,
              lastBookingRef: d.lastBookingRef ? String(d.lastBookingRef) : undefined,
              totalBookings: Number(d.totalBookings) || 1,
              notes: d.notes ? String(d.notes) : undefined,
              createdAt: String(d.createdAt || ''),
              updatedAt: String(d.updatedAt || ''),
            });
          });
          list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          setCustomers(list);
        },
        (error) => logFirestoreDiagnostic(error, OperationType.LIST, 'customers')
      )
    );

    // 4. Payment Records
    unsubs.push(
      onSnapshot(
        query(collection(db, 'payment_records'), limit(100)),
        (snapshot) => {
          const list: PaymentRecord[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            list.push({
              id: docSnap.id,
              bookingId: String(d.bookingId || ''),
              bookingRef: String(d.bookingRef || ''),
              totalAmountInr: typeof d.totalAmountInr === 'number' ? d.totalAmountInr : null,
              advanceAmountInr: typeof d.advanceAmountInr === 'number' ? d.advanceAmountInr : null,
              remainingAmountInr: typeof d.remainingAmountInr === 'number' ? d.remainingAmountInr : null,
              paidAmountInr: Number(d.paidAmountInr) || 0,
              paymentStatus: (d.paymentStatus as PaymentRecord['paymentStatus']) || 'Not Paid Yet',
              paymentMethod: (d.paymentMethod as PaymentRecord['paymentMethod']) || 'Pending',
              paymentReference: d.paymentReference ? String(d.paymentReference) : undefined,
              submittedAt: d.submittedAt ? String(d.submittedAt) : undefined,
              verifiedAt: d.verifiedAt ? String(d.verifiedAt) : undefined,
              verifiedBy: d.verifiedBy ? String(d.verifiedBy) : undefined,
              createdAt: String(d.createdAt || ''),
              updatedAt: String(d.updatedAt || ''),
            });
          });
          list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          setPaymentRecords(list);
        },
        (error) => logFirestoreDiagnostic(error, OperationType.LIST, 'payment_records')
      )
    );

    // 5. Payment Verifications
    unsubs.push(
      onSnapshot(
        query(collection(db, 'payment_verifications'), limit(100)),
        (snapshot) => {
          const list: PaymentVerificationRecord[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            list.push({
              id: docSnap.id,
              bookingId: String(d.bookingId || ''),
              bookingRef: String(d.bookingRef || ''),
              paymentRecordId: d.paymentRecordId ? String(d.paymentRecordId) : undefined,
              submittedUtr: String(d.submittedUtr || ''),
              verificationStatus:
                (d.verificationStatus as PaymentVerificationRecord['verificationStatus']) || 'Pending',
              verifiedBy: String(d.verifiedBy || ''),
              notes: d.notes ? String(d.notes) : undefined,
              submittedAt: String(d.submittedAt || ''),
              verifiedAt: String(d.verifiedAt || ''),
              createdAt: String(d.createdAt || ''),
            });
          });
          list.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
          setPaymentVerifications(list);
        },
        (error) => logFirestoreDiagnostic(error, OperationType.LIST, 'payment_verifications')
      )
    );

    // 6. Portfolio Media
    unsubs.push(
      onSnapshot(
        query(collection(db, 'portfolio_media'), limit(100)),
        (snapshot) => {
          const list: PortfolioMediaRecord[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            list.push({
              id: docSnap.id,
              portfolioId: d.portfolioId ? String(d.portfolioId) : undefined,
              kind: (d.kind as PortfolioMediaRecord['kind']) || 'video',
              storagePath: String(d.storagePath || ''),
              downloadUrl: String(d.downloadUrl || ''),
              mimeType: String(d.mimeType || ''),
              sizeBytes: Number(d.sizeBytes) || 0,
              isPublic: Boolean(d.isPublic),
              createdAt: String(d.createdAt || ''),
              updatedAt: String(d.updatedAt || ''),
            });
          });
          list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setPortfolioMedia(list);
        },
        (error) => logFirestoreDiagnostic(error, OperationType.LIST, 'portfolio_media')
      )
    );

    // 7. Status History
    unsubs.push(
      onSnapshot(
        query(collection(db, 'status_history'), limit(150)),
        (snapshot) => {
          const list: StatusHistoryRecord[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            list.push({
              id: docSnap.id,
              entityType: (d.entityType as StatusHistoryRecord['entityType']) || 'booking',
              entityId: String(d.entityId || ''),
              entityRef: d.entityRef ? String(d.entityRef) : undefined,
              previousStatus: String(d.previousStatus || ''),
              newStatus: String(d.newStatus || ''),
              changedBy: String(d.changedBy || ''),
              note: d.note ? String(d.note) : undefined,
              createdAt: String(d.createdAt || ''),
            });
          });
          list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setStatusHistory(list);
        },
        (error) => logFirestoreDiagnostic(error, OperationType.LIST, 'status_history')
      )
    );

    // 8. Admin Users
    unsubs.push(
      onSnapshot(
        query(collection(db, 'admins'), limit(50)),
        (snapshot) => {
          const list: AdminUserRecord[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            list.push({
              id: docSnap.id,
              email: String(d.email || ''),
              displayName: String(d.displayName || ''),
              role: d.role === 'owner' ? 'owner' : 'admin',
              active: Boolean(d.active),
              createdAt: String(d.createdAt || ''),
              updatedAt: String(d.updatedAt || ''),
            });
          });
          setAdminUsers(list);
        },
        (error) => logFirestoreDiagnostic(error, OperationType.LIST, 'admins')
      )
    );

    // 9. Creative Concepts
    unsubs.push(
      onSnapshot(
        query(collection(db, 'creative_concepts'), limit(100)),
        (snapshot) => {
          const list: IdeaSubmission[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            list.push({
              id: docSnap.id,
              name: String(d.name || ''),
              contact: String(d.contact || ''),
              title: String(d.title || ''),
              description: String(d.description || ''),
              category: String(d.category || 'Creative Concept'),
              fileUrl: d.fileUrl ? String(d.fileUrl) : undefined,
              consent: Boolean(d.consent),
              status: (d.status as IdeaSubmission['status']) || 'New',
              sharePercent: 20,
              amountEarned: 0,
              amountOwed: 0,
              amountPaid: 0,
              createdAt: String(d.createdAt || ''),
            });
          });
          list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setIdeas(list);
        },
        (error) => logFirestoreDiagnostic(error, OperationType.LIST, 'creative_concepts')
      )
    );

    // 10. Projects
    unsubs.push(
      onSnapshot(
        query(collection(db, 'projects'), limit(100)),
        (snapshot) => {
          const list: Project[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            list.push({
              id: docSnap.id,
              clientName: String(d.clientName || ''),
              clientContact: String(d.clientContact || ''),
              service: (d.service as Project['service']) || 'video_editing',
              title: String(d.title || ''),
              description: String(d.description || ''),
              startDate: String(d.startDate || ''),
              deadline: String(d.deadline || ''),
              deliveredDate: d.deliveredDate ? String(d.deliveredDate) : null,
              price: 0,
              paymentStatus: 'Unpaid',
              status: (d.status as Project['status']) || 'Pending',
              progressPercent: Number(d.progressPercent) || 0,
              tasks: [],
              assigneeIds: [],
              createdAt: String(d.createdAt || ''),
              updatedAt: String(d.createdAt || ''),
            });
          });
          list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setProjects(list);
        },
        (error) => logFirestoreDiagnostic(error, OperationType.LIST, 'projects')
      )
    );

    // 11. Private Studio Config
    unsubs.push(
      onSnapshot(
        doc(db, 'studio_config', 'private'),
        (docSnap) => {
          if (docSnap.exists()) {
            const d = docSnap.data();
            const contactEmail = String(d.contactEmail || DEFAULT_SETTINGS.contactEmail);
            const instagramHandle = String(d.instagramHandle || DEFAULT_SETTINGS.instagramHandle);
            const autoReplyTemplate = String(d.autoReplyTemplate || DEFAULT_SETTINGS.autoReplyTemplate);
            setPrivateConfig({
              id: 'private',
              contactEmail,
              instagramHandle,
              autoReplyTemplate,
              updatedAt: String(d.updatedAt || ''),
            });
            setSettings((prev) => ({
              ...prev,
              contactEmail,
              instagramHandle,
              autoReplyTemplate,
            }));
          }
        },
        (error) => logFirestoreDiagnostic(error, OperationType.GET, 'studio_config/private')
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [isAuthReady, firebaseOwnerVerified]);

  const deliveryStats = calculateLiveDeliveryStats(projects, reviews);

  const emitPushAlert = (category: PushNotificationPayload['category'], title: string, body: string) => {
    const alert: PushNotificationPayload = {
      id: createEntityId('push'),
      title,
      body,
      category,
      timestamp: new Date().toISOString(),
    };
    setPushAlerts((prev) => [alert, ...prev.slice(0, 24)]);
  };

  const updateSettings = (newSettings: Partial<StudioSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const savePrivateConfig = async (updates: Partial<Omit<StudioPrivateConfig, 'id'>>) => {
    if (!firebaseOwnerVerified) {
      throw new Error('Owner authentication required to update studio contact configuration.');
    }
    const now = new Date().toISOString();
    const payload: StudioPrivateConfig = {
      id: 'private',
      contactEmail: (updates.contactEmail ?? privateConfig.contactEmail).trim().slice(0, 160),
      instagramHandle: (updates.instagramHandle ?? privateConfig.instagramHandle).replace(/^@/, '').trim().slice(0, 80),
      autoReplyTemplate: (updates.autoReplyTemplate ?? privateConfig.autoReplyTemplate).slice(0, 2000),
      updatedAt: now,
    };
    try {
      await setDoc(doc(db, 'studio_config', 'private'), payload);
      setPrivateConfig(payload);
      setSettings((prev) => ({
        ...prev,
        contactEmail: payload.contactEmail,
        instagramHandle: payload.instagramHandle,
        autoReplyTemplate: payload.autoReplyTemplate,
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'studio_config/private');
    }
  };

  const saveAdminUser = async (record: {
    id: string;
    email: string;
    displayName: string;
    role: 'owner' | 'admin';
    active: boolean;
  }) => {
    if (!firebaseOwnerVerified) throw new Error('Owner authentication required.');
    const now = new Date().toISOString();
    const existing = adminUsers.find((a) => a.id === record.id);
    const payload: AdminUserRecord = {
      id: record.id.trim(),
      email: record.email.trim(),
      displayName: record.displayName.trim(),
      role: record.role,
      active: record.active,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    try {
      await setDoc(doc(db, 'admins', payload.id), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admins/${payload.id}`);
    }
  };

  const deleteAdminUser = async (id: string) => {
    if (!firebaseOwnerVerified) throw new Error('Owner authentication required.');
    try {
      await deleteDoc(doc(db, 'admins', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `admins/${id}`);
    }
  };

  const updateCustomerNotes = async (customerId: string, notes: string) => {
    if (!firebaseOwnerVerified) throw new Error('Owner authentication required.');
    try {
      await updateDoc(doc(db, 'customers', customerId), {
        notes: notes.trim().slice(0, 2000),
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `customers/${customerId}`);
    }
  };

  // Projects (Firestore persisted, owner only)
  const addProject = async (
    p: Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'progressPercent'>
  ): Promise<Project> => {
    if (!firebaseOwnerVerified) throw new Error('Owner authentication required.');
    const now = new Date().toISOString();
    const progress = calculateProjectProgress(p.tasks);
    const isCompleted = progress.isAllDone || p.status === 'Completed';
    const deliveredDate = isCompleted ? p.deliveredDate || now.split('T')[0] : null;
    const id = createEntityId('proj');
    const newProj: Project = {
      ...p,
      id,
      startDate: p.startDate || now.split('T')[0],
      deadline: p.deadline || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
      deliveredDate,
      progressPercent: progress.percent,
      status: isCompleted ? 'Completed' : p.status,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await setDoc(doc(db, 'projects', id), {
        id: newProj.id,
        clientName: newProj.clientName.slice(0, 120),
        clientContact: (newProj.clientContact || '').slice(0, 160),
        service: newProj.service,
        title: newProj.title.slice(0, 160),
        description: (newProj.description || '').slice(0, 4000),
        startDate: newProj.startDate,
        deadline: newProj.deadline,
        deliveredDate: newProj.deliveredDate,
        status: newProj.status,
        progressPercent: newProj.progressPercent,
        createdAt: newProj.createdAt,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `projects/${id}`);
    }
    return newProj;
  };

  const updateProject = async (id: string, updates: Partial<Project>) => {
    if (!firebaseOwnerVerified) throw new Error('Owner authentication required.');
    const payload: Record<string, unknown> = {};
    if (updates.clientName !== undefined) payload.clientName = updates.clientName.slice(0, 120);
    if (updates.clientContact !== undefined) payload.clientContact = updates.clientContact.slice(0, 160);
    if (updates.service !== undefined) payload.service = updates.service;
    if (updates.title !== undefined) payload.title = updates.title.slice(0, 160);
    if (updates.description !== undefined) payload.description = updates.description.slice(0, 4000);
    if (updates.startDate !== undefined) payload.startDate = updates.startDate;
    if (updates.deadline !== undefined) payload.deadline = updates.deadline;
    if (updates.deliveredDate !== undefined) payload.deliveredDate = updates.deliveredDate;
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.progressPercent !== undefined) payload.progressPercent = updates.progressPercent;

    try {
      await updateDoc(doc(db, 'projects', id), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `projects/${id}`);
    }
  };

  const deleteProject = async (id: string) => {
    if (!firebaseOwnerVerified) throw new Error('Owner authentication required.');
    try {
      await deleteDoc(doc(db, 'projects', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `projects/${id}`);
    }
  };

  const toggleProjectTask = async (projectId: string, taskId: string) => {
    const proj = projects.find((p) => p.id === projectId);
    if (!proj) return;
    const newTasks = proj.tasks.map((t) => (t.id === taskId ? { ...t, isDone: !t.isDone } : t));
    const progress = calculateProjectProgress(newTasks);
    await updateProject(projectId, {
      progressPercent: progress.percent,
      status: progress.isAllDone ? 'Completed' : proj.status,
    });
  };

  const addProjectTask = async (projectId: string, label: string) => {
    if (!label.trim()) return;
    const proj = projects.find((p) => p.id === projectId);
    if (!proj) return;
    const nextTasks: ProjectTask[] = [
      ...proj.tasks,
      { id: createEntityId('task'), label: label.trim(), isDone: false, order: proj.tasks.length + 1 },
    ];
    const progress = calculateProjectProgress(nextTasks);
    await updateProject(projectId, { progressPercent: progress.percent });
  };

  const deleteProjectTask = async (projectId: string, taskId: string) => {
    const proj = projects.find((p) => p.id === projectId);
    if (!proj) return;
    const nextTasks = proj.tasks.filter((t) => t.id !== taskId);
    const progress = calculateProjectProgress(nextTasks);
    await updateProject(projectId, { progressPercent: progress.percent });
  };

  // Inquiries (Awaited real Firestore commit + immutable audit log)
  const submitInquiry = async (
    data: Omit<Inquiry, 'id' | 'status' | 'createdAt'>
  ): Promise<{ success: boolean; inquiry?: Inquiry; error?: string }> => {
    const now = new Date().toISOString();
    const id = createEntityId('inq');
    const historyId = createEntityId('hist');

    const newInquiry: Inquiry = {
      ...data,
      id,
      status: 'New',
      createdAt: now,
    };

    const inquiryDoc: Record<string, unknown> = {
      id,
      name: newInquiry.name.trim().slice(0, 120),
      email: newInquiry.email.trim().slice(0, 160),
      service: newInquiry.service.slice(0, 64),
      details: newInquiry.details.trim().slice(0, 3000),
      status: 'New',
      createdAt: now,
    };
    if (newInquiry.phone?.trim()) inquiryDoc.phone = newInquiry.phone.trim().slice(0, 40);
    if (newInquiry.deadline?.trim()) inquiryDoc.deadline = newInquiry.deadline.trim().slice(0, 32);
    if (newInquiry.referenceLink?.trim()) inquiryDoc.referenceLink = newInquiry.referenceLink.trim().slice(0, 1000);

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'inquiries', id), inquiryDoc);
      batch.set(doc(db, 'status_history', historyId), {
        id: historyId,
        entityType: 'inquiry',
        entityId: id,
        entityRef: id,
        previousStatus: '',
        newStatus: 'New',
        changedBy: 'client',
        note: `Inquiry topic: ${inquiryDoc.service}`,
        createdAt: now,
      });
      await batch.commit();
      return { success: true, inquiry: newInquiry };
    } catch (err) {
      logFirestoreDiagnostic(err, OperationType.CREATE, `inquiries/${id}`);
      return {
        success: false,
        error: 'Could not save your query to the studio database. Please check your input or try direct email.',
      };
    }
  };

  const updateInquiryStatus = async (id: string, status: Inquiry['status']) => {
    if (!firebaseOwnerVerified) throw new Error('Owner authentication required.');
    const existing = inquiries.find((i) => i.id === id);
    const now = new Date().toISOString();
    const historyId = createEntityId('hist');
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'inquiries', id), { status });
      batch.set(doc(db, 'status_history', historyId), {
        id: historyId,
        entityType: 'inquiry',
        entityId: id,
        entityRef: existing?.email || id,
        previousStatus: existing?.status || '',
        newStatus: status,
        changedBy: currentUser.email || 'owner',
        createdAt: now,
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `inquiries/${id}`);
    }
  };

  const convertInquiryToProject = async (inquiryId: string): Promise<Project | null> => {
    if (!firebaseOwnerVerified) throw new Error('Owner authentication required.');
    const inq = inquiries.find((i) => i.id === inquiryId);
    if (!inq) return null;
    const today = new Date().toISOString().split('T')[0];
    const deadline = inq.deadline || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
    const proj = await addProject({
      clientName: inq.name,
      clientContact: inq.phone ? `${inq.email} / ${inq.phone}` : inq.email,
      service: inq.service,
      title: `${inq.service.replace('_', ' ').toUpperCase()} for ${inq.name}`,
      description: inq.details,
      startDate: today,
      deadline,
      deliveredDate: null,
      price: 0,
      paymentStatus: 'Unpaid',
      status: 'Pending',
      tasks: [],
      assigneeIds: currentUser.id ? [currentUser.id] : [],
    });
    await updateInquiryStatus(inquiryId, 'Converted');
    return proj;
  };

  const deleteInquiry = async (id: string) => {
    if (!firebaseOwnerVerified) throw new Error('Owner authentication required.');
    try {
      await deleteDoc(doc(db, 'inquiries', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `inquiries/${id}`);
    }
  };

  // Creative Concepts
  const submitIdea = async (
    data: Omit<
      IdeaSubmission,
      'id' | 'status' | 'sharePercent' | 'amountEarned' | 'amountOwed' | 'amountPaid' | 'createdAt'
    >
  ) => {
    const now = new Date().toISOString();
    const id = createEntityId('idea');
    const newIdea: IdeaSubmission = {
      ...data,
      id,
      status: 'New',
      sharePercent: 20,
      amountEarned: 0,
      amountOwed: 0,
      amountPaid: 0,
      createdAt: now,
    };

    try {
      await setDoc(doc(db, 'creative_concepts', id), {
        id,
        name: newIdea.name.trim().slice(0, 120),
        contact: newIdea.contact.trim().slice(0, 160),
        title: newIdea.title.trim().slice(0, 160),
        description: newIdea.description.trim().slice(0, 4000),
        category: (newIdea.category || 'Creative Concept').slice(0, 64),
        fileUrl: (newIdea.fileUrl || '').slice(0, 1000),
        consent: true,
        status: 'New',
        createdAt: now,
      });
      return { success: true, idea: newIdea };
    } catch (err) {
      logFirestoreDiagnostic(err, OperationType.CREATE, `creative_concepts/${id}`);
      return { success: false, error: 'Could not save creative concept. Please try again.' };
    }
  };

  const updateIdeaStatus = async (id: string, status: IdeaSubmission['status']) => {
    if (!firebaseOwnerVerified) throw new Error('Owner authentication required.');
    try {
      await updateDoc(doc(db, 'creative_concepts', id), { status });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `creative_concepts/${id}`);
    }
  };

  const updateIdeaFinancials = (
    id: string,
    amountEarned: number,
    sharePercent: number,
    amountPaid: number,
    payoutNotes?: string
  ) => {
    const fin = calculateIdeaRevenue(amountEarned, sharePercent, amountPaid);
    setIdeas((prev) =>
      prev.map((idea) => {
        if (idea.id !== id) return idea;
        return {
          ...idea,
          amountEarned,
          sharePercent,
          amountOwed: fin.amountOwed,
          amountPaid,
          payoutNotes: payoutNotes !== undefined ? payoutNotes : idea.payoutNotes,
          status: idea.status === 'Rejected' ? 'Rejected' : fin.suggestedStatus,
        };
      })
    );
  };

  const deleteIdea = async (id: string) => {
    if (!firebaseOwnerVerified) throw new Error('Owner authentication required.');
    try {
      await deleteDoc(doc(db, 'creative_concepts', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `creative_concepts/${id}`);
    }
  };

  // Reviews
  const submitReview = async (
    projectId: string,
    clientName: string,
    rating: number,
    comment: string,
    service?: string
  ) => {
    const now = new Date().toISOString();
    const id = createEntityId('rev');
    const newReview: Review = {
      id,
      projectId: projectId.slice(0, 128),
      projectTitle: 'Creative Project',
      clientName: clientName.trim().slice(0, 120),
      rating: Math.min(5, Math.max(1, Math.round(rating))),
      comment: comment.trim().slice(0, 1500),
      service: (service || 'video_editing').slice(0, 64),
      isApproved: false,
      createdAt: now,
    };

    try {
      await setDoc(doc(db, 'reviews', id), {
        ...newReview,
        isApproved: false,
      });
      return { success: true, review: newReview };
    } catch (err) {
      logFirestoreDiagnostic(err, OperationType.CREATE, `reviews/${id}`);
      return { success: false, error: 'Could not submit review.' };
    }
  };

  const approveReview = async (id: string) => {
    if (!firebaseOwnerVerified) throw new Error('Owner authentication required.');
    const target = reviews.find((r) => r.id === id);
    if (!target) return;
    try {
      await updateDoc(doc(db, 'reviews', id), { isApproved: !target.isApproved });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reviews/${id}`);
    }
  };

  const deleteReview = async (id: string) => {
    if (!firebaseOwnerVerified) throw new Error('Owner authentication required.');
    try {
      await deleteDoc(doc(db, 'reviews', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `reviews/${id}`);
    }
  };

  // Portfolio CRUD + Media tracking
  const buildPortfolioPayload = (item: PortfolioItem) => {
    const payload: Record<string, unknown> = {
      id: item.id,
      type: item.type,
      title: item.title.slice(0, 140),
      category: item.category,
      tagline: (item.tagline || '').slice(0, 600),
      mediaUrl: item.mediaUrl.slice(0, 2048),
      thumbnailUrl: (item.thumbnailUrl || '').slice(0, 250000),
      order: Math.max(0, Math.min(10000, Math.round(item.order))),
      isVisible: Boolean(item.isVisible),
      createdAt: item.createdAt || new Date().toISOString(),
      updatedAt: item.updatedAt || new Date().toISOString(),
    };
    if (item.beforeUrl) payload.beforeUrl = item.beforeUrl.slice(0, 2048);
    if (item.afterUrl) payload.afterUrl = item.afterUrl.slice(0, 2048);
    if (item.instagramUrl) payload.instagramUrl = item.instagramUrl.slice(0, 500);
    if (item.mediaSourceType) payload.mediaSourceType = item.mediaSourceType;
    if (item.aspectRatio) payload.aspectRatio = item.aspectRatio;
    if (item.duration) payload.duration = item.duration.slice(0, 24);
    return payload;
  };

  const addPortfolioItem = async (
    item: Omit<PortfolioItem, 'id'>,
    uploadedMedia?: {
      kind: PortfolioMediaRecord['kind'];
      storagePath: string;
      downloadUrl: string;
      mimeType: string;
      sizeBytes: number;
    }
  ): Promise<PortfolioItem> => {
    if (!firebaseOwnerVerified) {
      throw new Error('Owner sign-in required to add portfolio items.');
    }
    const now = new Date().toISOString();
    const id = createEntityId('port');
    const nextOrder =
      typeof item.order === 'number'
        ? item.order
        : portfolio.length > 0
        ? Math.max(...portfolio.map((p) => p.order)) + 1
        : 0;

    const newItem: PortfolioItem = {
      ...item,
      id,
      order: nextOrder,
      createdAt: item.createdAt || now,
      updatedAt: now,
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'portfolio', id), buildPortfolioPayload(newItem));
      if (uploadedMedia && uploadedMedia.storagePath) {
        const mediaId = createEntityId('media');
        batch.set(doc(db, 'portfolio_media', mediaId), {
          id: mediaId,
          portfolioId: id,
          kind: uploadedMedia.kind,
          storagePath: uploadedMedia.storagePath.slice(0, 300),
          downloadUrl: uploadedMedia.downloadUrl.slice(0, 2048),
          mimeType: uploadedMedia.mimeType.slice(0, 80),
          sizeBytes: Math.max(0, Math.round(uploadedMedia.sizeBytes)),
          isPublic: Boolean(newItem.isVisible),
          createdAt: now,
          updatedAt: now,
        });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `portfolio/${id}`);
    }

    return newItem;
  };

  const updatePortfolioItem = async (id: string, updates: Partial<PortfolioItem>): Promise<void> => {
    if (!firebaseOwnerVerified) {
      throw new Error('Owner sign-in required to update portfolio items.');
    }
    const now = new Date().toISOString();
    const firestoreUpdates: Record<string, unknown> = { updatedAt: now };
    const allowedKeys: (keyof PortfolioItem)[] = [
      'type',
      'title',
      'category',
      'tagline',
      'mediaUrl',
      'thumbnailUrl',
      'beforeUrl',
      'afterUrl',
      'instagramUrl',
      'mediaSourceType',
      'aspectRatio',
      'duration',
      'order',
      'isVisible',
    ];
    for (const key of allowedKeys) {
      if (key in updates && updates[key] !== undefined) {
        firestoreUpdates[key] = updates[key];
      }
    }

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'portfolio', id), firestoreUpdates);
      if ('isVisible' in updates) {
        portfolioMedia
          .filter((m) => m.portfolioId === id)
          .forEach((m) => {
            batch.update(doc(db, 'portfolio_media', m.id), {
              isPublic: Boolean(updates.isVisible),
              updatedAt: now,
            });
          });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `portfolio/${id}`);
    }
  };

  const deletePortfolioItem = async (id: string): Promise<void> => {
    if (!firebaseOwnerVerified) {
      throw new Error('Owner sign-in required to delete portfolio items.');
    }
    const linkedMedia = portfolioMedia.filter((m) => m.portfolioId === id);
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'portfolio', id));
      linkedMedia.forEach((m) => {
        batch.delete(doc(db, 'portfolio_media', m.id));
      });
      await batch.commit();
      for (const m of linkedMedia) {
        await deleteStorageFileByPath(m.storagePath);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `portfolio/${id}`);
    }
  };

  const movePortfolioItem = async (id: string, direction: 'up' | 'down'): Promise<void> => {
    if (!firebaseOwnerVerified) {
      throw new Error('Owner sign-in required to reorder portfolio items.');
    }
    const sorted = [...portfolio].sort((a, b) => a.order - b.order);
    const index = sorted.findIndex((item) => item.id === id);
    if (index === -1) return;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= sorted.length) return;

    const reordered = [...sorted];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(swapIndex, 0, moved);

    const now = new Date().toISOString();
    try {
      const batch = writeBatch(db);
      reordered.forEach((item, idx) => {
        batch.update(doc(db, 'portfolio', item.id), {
          order: idx,
          updatedAt: now,
        });
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'portfolio/reorder');
    }
  };

  // Atomic Slot-Locked Booking + Customer Profile + Payment Record + Optional UTR Proof
  const submitBooking = async (data: {
    serviceId: string;
    serviceTitle: string;
    appName?: string;
    clientName: string;
    clientEmail: string;
    clientPhone?: string;
    clientInstagram?: string;
    preferredDate: string;
    preferredSlot: string;
    projectDetails: string;
    referenceLink?: string;
    totalPriceInr: number | null;
    paymentReference?: string;
  }): Promise<{ success: boolean; booking?: Booking; error?: string }> => {
    const validation = validateBookingInput({
      serviceId: data.serviceId,
      serviceTitle: data.serviceTitle,
      clientName: data.clientName,
      clientEmail: data.clientEmail,
      clientPhone: data.clientPhone,
      clientInstagram: data.clientInstagram,
      preferredDate: data.preferredDate,
      preferredSlot: data.preferredSlot,
      projectDetails: data.projectDetails,
      referenceLink: data.referenceLink,
      paymentReference: data.paymentReference,
    });
    if (!validation.isValid) {
      const firstErr = Object.values(validation.errors)[0] || 'Please fix invalid booking fields.';
      return { success: false, error: firstErr };
    }

    if (
      firebaseOwnerVerified &&
      checkDuplicateBooking(bookings, {
        clientEmail: data.clientEmail,
        serviceId: data.serviceId,
        preferredDate: data.preferredDate,
        preferredSlot: data.preferredSlot,
      })
    ) {
      return {
        success: false,
        error: 'A booking with these exact details already exists for this slot.',
      };
    }

    const now = new Date().toISOString();
    const bookingId = createEntityId('book');
    const customerId = createEntityId('cust');
    const paymentRecordId = createEntityId('pay');
    const historyId = createEntityId('hist');
    const bookingRef = generateBookingRef();
    const hasConfiguredFixedSlots =
      availableSlots.some((s) => s.isActive) || studioConfig.availableSlots.length > 0;
    const slotReservationId = buildSlotReservationId(
      data.preferredDate,
      data.preferredSlot,
      bookingId,
      hasConfiguredFixedSlots
    );
    const slotKey = normalizeSlotKey(data.preferredSlot);

    const split = calculateAdvanceSplit(data.totalPriceInr);
    const cleanPayRef = data.paymentReference?.trim().slice(0, 120) || '';
    const initialPaymentStatus: Booking['paymentStatus'] = cleanPayRef
      ? 'Pending Verification'
      : 'Not Paid Yet';

    const newBooking: Booking = {
      id: bookingId,
      bookingRef,
      customerId,
      slotReservationId,
      paymentRecordId,
      serviceId: data.serviceId.slice(0, 64),
      serviceTitle: data.serviceTitle.trim().slice(0, 160),
      appName: data.appName?.trim().slice(0, 80) || undefined,
      clientName: data.clientName.trim().slice(0, 120),
      clientEmail: data.clientEmail.trim().slice(0, 160),
      clientPhone: data.clientPhone?.trim().slice(0, 40) || undefined,
      clientInstagram: data.clientInstagram?.trim().slice(0, 80) || undefined,
      preferredDate: data.preferredDate.slice(0, 32),
      preferredSlot: data.preferredSlot.trim().slice(0, 80),
      projectDetails: data.projectDetails.trim().slice(0, 3000),
      referenceLink: data.referenceLink?.trim().slice(0, 1000) || undefined,
      totalPriceInr: split.totalPriceInr,
      advanceAmountInr: split.advanceAmountInr,
      remainingAmountInr: split.remainingAmountInr,
      paymentStatus: initialPaymentStatus,
      paymentReference: cleanPayRef || undefined,
      bookingStatus: 'Pending Verification',
      canonicalStatus: resolveCanonicalBookingStatus('Pending Verification', initialPaymentStatus),
      createdAt: now,
      updatedAt: now,
    };

    const bookingDoc: Record<string, unknown> = {
      id: newBooking.id,
      bookingRef: newBooking.bookingRef,
      customerId,
      slotReservationId,
      paymentRecordId,
      serviceId: newBooking.serviceId,
      serviceTitle: newBooking.serviceTitle,
      clientName: newBooking.clientName,
      clientEmail: newBooking.clientEmail,
      preferredDate: newBooking.preferredDate,
      preferredSlot: newBooking.preferredSlot,
      projectDetails: newBooking.projectDetails,
      totalPriceInr: newBooking.totalPriceInr,
      advanceAmountInr: newBooking.advanceAmountInr,
      remainingAmountInr: newBooking.remainingAmountInr,
      paymentStatus: newBooking.paymentStatus,
      bookingStatus: newBooking.bookingStatus,
      canonicalStatus: newBooking.canonicalStatus,
      createdAt: now,
      updatedAt: now,
    };
    if (newBooking.appName) bookingDoc.appName = newBooking.appName;
    if (newBooking.clientPhone) bookingDoc.clientPhone = newBooking.clientPhone;
    if (newBooking.clientInstagram) bookingDoc.clientInstagram = newBooking.clientInstagram;
    if (newBooking.referenceLink) bookingDoc.referenceLink = newBooking.referenceLink;
    if (newBooking.paymentReference) bookingDoc.paymentReference = newBooking.paymentReference;

    const customerDoc: Record<string, unknown> = {
      id: customerId,
      name: newBooking.clientName,
      email: newBooking.clientEmail,
      lastBookingId: bookingId,
      lastBookingRef: bookingRef,
      totalBookings: 1,
      createdAt: now,
      updatedAt: now,
    };
    if (newBooking.clientPhone) customerDoc.phone = newBooking.clientPhone;
    if (newBooking.clientInstagram) customerDoc.instagramHandle = newBooking.clientInstagram;

    const paymentDoc: Record<string, unknown> = {
      id: paymentRecordId,
      bookingId,
      bookingRef,
      totalAmountInr: split.totalPriceInr,
      advanceAmountInr: split.advanceAmountInr,
      remainingAmountInr: split.remainingAmountInr,
      paidAmountInr: 0,
      paymentStatus: initialPaymentStatus,
      paymentMethod: cleanPayRef ? 'UPI' : 'Pending',
      createdAt: now,
      updatedAt: now,
    };
    if (cleanPayRef) {
      paymentDoc.paymentReference = cleanPayRef;
      paymentDoc.submittedAt = now;
    }

    const slotDoc = {
      id: slotReservationId,
      preferredDate: newBooking.preferredDate,
      slotKey,
      preferredSlot: newBooking.preferredSlot,
      status: 'RESERVED',
      createdAt: now,
      updatedAt: now,
    };

    const historyDoc = {
      id: historyId,
      entityType: 'booking',
      entityId: bookingId,
      entityRef: bookingRef,
      previousStatus: '',
      newStatus: initialPaymentStatus,
      changedBy: 'client',
      note: `Booked ${newBooking.serviceTitle} for ${newBooking.preferredDate} (${newBooking.preferredSlot})`,
      createdAt: now,
    };

    try {
      await runTransaction(db, async (tx) => {
        const slotRef = doc(db, 'slot_reservations', slotReservationId);
        const slotSnap = await tx.get(slotRef);
        if (slotSnap.exists()) {
          throw new Error('SLOT_ALREADY_RESERVED');
        }

        tx.set(slotRef, slotDoc);
        tx.set(doc(db, 'bookings', bookingId), bookingDoc);
        tx.set(doc(db, 'customers', customerId), customerDoc);
        tx.set(doc(db, 'payment_records', paymentRecordId), paymentDoc);
        tx.set(doc(db, 'status_history', historyId), historyDoc);

        if (cleanPayRef) {
          const verificationId = createEntityId('ver');
          tx.set(doc(db, 'payment_verifications', verificationId), {
            id: verificationId,
            bookingId,
            bookingRef,
            paymentRecordId,
            submittedUtr: cleanPayRef,
            verificationStatus: 'Pending',
            verifiedBy: '',
            submittedAt: now,
            verifiedAt: '',
            createdAt: now,
          });
        }
      });

      return { success: true, booking: newBooking };
    } catch (err) {
      if (err instanceof Error && err.message === 'SLOT_ALREADY_RESERVED') {
        return {
          success: false,
          error: 'This date and time slot is already reserved. Please pick another date or time slot.',
        };
      }
      logFirestoreDiagnostic(err, OperationType.WRITE, `bookings/${bookingId}`);
      return {
        success: false,
        error: 'Could not complete reservation in the database. Please try again or contact Harsha directly.',
      };
    }
  };

  // Client submits UTR proof post-booking (never directly verified on client)
  const submitBookingPaymentReference = async (data: {
    bookingId: string;
    bookingRef: string;
    paymentRecordId?: string;
    submittedUtr: string;
  }): Promise<{ success: boolean; verification?: PaymentVerificationRecord; error?: string }> => {
    const cleanUtr = data.submittedUtr.trim();
    if (cleanUtr.length < 6 || cleanUtr.length > 120 || !/^[a-zA-Z0-9._\-\/\s]+$/.test(cleanUtr)) {
      return {
        success: false,
        error: 'Please enter a valid 6-120 character UTR / UPI transaction reference.',
      };
    }

    const now = new Date().toISOString();
    const verificationId = createEntityId('ver');
    const historyId = createEntityId('hist');
    const record: PaymentVerificationRecord = {
      id: verificationId,
      bookingId: data.bookingId,
      bookingRef: data.bookingRef,
      paymentRecordId: data.paymentRecordId,
      submittedUtr: cleanUtr,
      verificationStatus: 'Pending',
      verifiedBy: '',
      submittedAt: now,
      verifiedAt: '',
      createdAt: now,
    };

    try {
      const batch = writeBatch(db);
      const docPayload: Record<string, unknown> = {
        id: record.id,
        bookingId: record.bookingId,
        bookingRef: record.bookingRef,
        submittedUtr: record.submittedUtr,
        verificationStatus: 'Pending',
        verifiedBy: '',
        submittedAt: now,
        verifiedAt: '',
        createdAt: now,
      };
      if (record.paymentRecordId) {
        docPayload.paymentRecordId = record.paymentRecordId;
      }
      batch.set(doc(db, 'payment_verifications', verificationId), docPayload);
      batch.set(doc(db, 'status_history', historyId), {
        id: historyId,
        entityType: 'payment',
        entityId: data.bookingId,
        entityRef: data.bookingRef,
        previousStatus: 'Not Paid Yet',
        newStatus: 'UTR Submitted',
        changedBy: 'client',
        note: `Submitted UTR: ${cleanUtr}`,
        createdAt: now,
      });
      await batch.commit();
      return { success: true, verification: record };
    } catch (err) {
      logFirestoreDiagnostic(err, OperationType.CREATE, `payment_verifications/${verificationId}`);
      return {
        success: false,
        error: 'Could not submit UTR reference. Please send it via WhatsApp or Email.',
      };
    }
  };

  // Owner updates booking status / payment verification atomically across related collections
  const updateBooking = async (
    id: string,
    updates: Partial<
      Pick<Booking, 'bookingStatus' | 'paymentStatus' | 'paymentReference' | 'totalPriceInr' | 'adminNotes'>
    >
  ): Promise<void> => {
    if (!firebaseOwnerVerified) {
      throw new Error('Owner authentication required to update bookings.');
    }
    const existing = bookings.find((b) => b.id === id);
    if (!existing) return;

    const now = new Date().toISOString();
    const adminEmail = currentUser.email || 'owner';
    const nextBookingStatus = updates.bookingStatus ?? existing.bookingStatus;
    const nextPaymentStatus = updates.paymentStatus ?? existing.paymentStatus;
    const nextCanonical = resolveCanonicalBookingStatus(nextBookingStatus, nextPaymentStatus);

    const split =
      'totalPriceInr' in updates
        ? calculateAdvanceSplit(updates.totalPriceInr)
        : {
            totalPriceInr: existing.totalPriceInr,
            advanceAmountInr: existing.advanceAmountInr,
            remainingAmountInr: existing.remainingAmountInr,
          };

    const bookingUpdates: Record<string, unknown> = {
      bookingStatus: nextBookingStatus,
      paymentStatus: nextPaymentStatus,
      canonicalStatus: nextCanonical,
      updatedAt: now,
    };
    if (updates.paymentReference !== undefined) {
      bookingUpdates.paymentReference = updates.paymentReference.trim().slice(0, 120);
    }
    if (updates.adminNotes !== undefined) {
      bookingUpdates.adminNotes = updates.adminNotes.trim().slice(0, 1000);
    }
    if ('totalPriceInr' in updates) {
      bookingUpdates.totalPriceInr = split.totalPriceInr;
      bookingUpdates.advanceAmountInr = split.advanceAmountInr;
      bookingUpdates.remainingAmountInr = split.remainingAmountInr;
    }
    if (
      updates.paymentStatus === 'Advance Verified' ||
      updates.paymentStatus === 'Paid in Full' ||
      updates.bookingStatus === 'Confirmed'
    ) {
      bookingUpdates.verifiedAt = existing.verifiedAt || now;
      bookingUpdates.verifiedBy = existing.verifiedBy || adminEmail;
    }

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'bookings', id), bookingUpdates);

      // Sync linked PaymentRecord
      const linkedPaymentId =
        existing.paymentRecordId || paymentRecords.find((p) => p.bookingId === id)?.id;
      if (linkedPaymentId) {
        const paidAmountInr =
          nextPaymentStatus === 'Paid in Full'
            ? split.totalPriceInr ?? 0
            : nextPaymentStatus === 'Advance Verified'
            ? split.advanceAmountInr ?? 0
            : 0;
        const payUpdates: Record<string, unknown> = {
          totalAmountInr: split.totalPriceInr,
          advanceAmountInr: split.advanceAmountInr,
          remainingAmountInr: split.remainingAmountInr,
          paidAmountInr,
          paymentStatus: nextPaymentStatus,
          updatedAt: now,
        };
        if (updates.paymentReference !== undefined) {
          payUpdates.paymentReference = updates.paymentReference.trim().slice(0, 120);
        }
        if (nextPaymentStatus === 'Advance Verified' || nextPaymentStatus === 'Paid in Full') {
          payUpdates.verifiedAt = now;
          payUpdates.verifiedBy = adminEmail;
        }
        batch.update(doc(db, 'payment_records', linkedPaymentId), payUpdates);
      }

      // Sync slot_reservations (confirm or free slot when cancelled)
      const hasConfiguredFixedSlots =
        availableSlots.some((s) => s.isActive) || studioConfig.availableSlots.length > 0;
      const slotId =
        existing.slotReservationId ||
        buildSlotReservationId(
          existing.preferredDate,
          existing.preferredSlot,
          existing.id,
          hasConfiguredFixedSlots
        );
      const slotExists = slotReservations.some((sr) => sr.id === slotId);
      if (slotExists) {
        if (nextBookingStatus === 'Cancelled') {
          batch.delete(doc(db, 'slot_reservations', slotId));
        } else if (
          nextBookingStatus === 'Confirmed' ||
          nextBookingStatus === 'In Progress' ||
          nextBookingStatus === 'Completed'
        ) {
          batch.update(doc(db, 'slot_reservations', slotId), {
            status: 'CONFIRMED',
            updatedAt: now,
          });
        }
      }

      // Append immutable status_history record
      const historyId = createEntityId('hist');
      batch.set(doc(db, 'status_history', historyId), {
        id: historyId,
        entityType: 'booking',
        entityId: id,
        entityRef: existing.bookingRef,
        previousStatus: `${existing.bookingStatus} / ${existing.paymentStatus}`.slice(0, 64),
        newStatus: `${nextBookingStatus} / ${nextPaymentStatus}`.slice(0, 64),
        changedBy: adminEmail,
        createdAt: now,
      });

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `bookings/${id}`);
    }
  };

  // Owner verifies or rejects a submitted UTR record atomically
  const verifyPaymentSubmission = async ({
    verificationId,
    bookingId,
    decision,
    notes,
  }: {
    verificationId: string;
    bookingId: string;
    decision: 'Verified' | 'Rejected';
    notes?: string;
  }) => {
    if (!firebaseOwnerVerified) throw new Error('Owner authentication required.');
    const verification = paymentVerifications.find((v) => v.id === verificationId);
    const booking = bookings.find((b) => b.id === bookingId);
    if (!verification || !booking) return;

    const now = new Date().toISOString();
    const adminEmail = currentUser.email || 'owner';
    const nextPaymentStatus: Booking['paymentStatus'] =
      decision === 'Verified' ? 'Advance Verified' : 'Not Paid Yet';
    const nextBookingStatus: Booking['bookingStatus'] =
      decision === 'Verified' && booking.bookingStatus === 'Pending Verification'
        ? 'Confirmed'
        : booking.bookingStatus;

    try {
      const batch = writeBatch(db);
      const verUpdate: Record<string, unknown> = {
        verificationStatus: decision,
        verifiedBy: adminEmail,
        verifiedAt: now,
      };
      if (notes !== undefined) verUpdate.notes = notes.trim().slice(0, 1000);
      batch.update(doc(db, 'payment_verifications', verificationId), verUpdate);

      batch.update(doc(db, 'bookings', bookingId), {
        paymentStatus: nextPaymentStatus,
        bookingStatus: nextBookingStatus,
        paymentReference: verification.submittedUtr,
        canonicalStatus: resolveCanonicalBookingStatus(nextBookingStatus, nextPaymentStatus),
        verifiedAt: now,
        verifiedBy: adminEmail,
        updatedAt: now,
      });

      const linkedPaymentId =
        verification.paymentRecordId ||
        booking.paymentRecordId ||
        paymentRecords.find((p) => p.bookingId === bookingId)?.id;
      if (linkedPaymentId) {
        batch.update(doc(db, 'payment_records', linkedPaymentId), {
          paymentStatus: nextPaymentStatus,
          paymentReference: verification.submittedUtr,
          paidAmountInr: decision === 'Verified' ? booking.advanceAmountInr ?? 0 : 0,
          verifiedAt: now,
          verifiedBy: adminEmail,
          updatedAt: now,
        });
      }

      if (decision === 'Verified' && booking.slotReservationId) {
        const hasSlot = slotReservations.some((s) => s.id === booking.slotReservationId);
        if (hasSlot) {
          batch.update(doc(db, 'slot_reservations', booking.slotReservationId), {
            status: 'CONFIRMED',
            updatedAt: now,
          });
        }
      }

      const historyId = createEntityId('hist');
      batch.set(doc(db, 'status_history', historyId), {
        id: historyId,
        entityType: 'payment',
        entityId: bookingId,
        entityRef: booking.bookingRef,
        previousStatus: booking.paymentStatus,
        newStatus: nextPaymentStatus,
        changedBy: adminEmail,
        note: `UTR ${verification.submittedUtr} marked ${decision}${notes ? `: ${notes}` : ''}`.slice(0, 500),
        createdAt: now,
      });

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `payment_verifications/${verificationId}`);
    }
  };

  const deleteBooking = async (id: string): Promise<void> => {
    if (!firebaseOwnerVerified) {
      throw new Error('Owner authentication required to delete bookings.');
    }
    const existing = bookings.find((b) => b.id === id);
    const now = new Date().toISOString();
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'bookings', id));
      if (existing) {
        const hasConfiguredFixedSlots =
          availableSlots.some((s) => s.isActive) || studioConfig.availableSlots.length > 0;
        const slotId =
          existing.slotReservationId ||
          buildSlotReservationId(
            existing.preferredDate,
            existing.preferredSlot,
            existing.id,
            hasConfiguredFixedSlots
          );
        if (slotReservations.some((sr) => sr.id === slotId)) {
          batch.delete(doc(db, 'slot_reservations', slotId));
        }
        const historyId = createEntityId('hist');
        batch.set(doc(db, 'status_history', historyId), {
          id: historyId,
          entityType: 'booking',
          entityId: id,
          entityRef: existing.bookingRef,
          previousStatus: existing.bookingStatus,
          newStatus: 'Deleted',
          changedBy: currentUser.email || 'owner',
          createdAt: now,
        });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `bookings/${id}`);
    }
  };

  // Save public StudioConfig & sync normalized services + available_slots collections
  const saveStudioConfig = async (updates: Partial<Omit<StudioPublicConfig, 'id'>>): Promise<void> => {
    if (!firebaseOwnerVerified) {
      throw new Error('Owner authentication required to save studio setup.');
    }
    const now = new Date().toISOString();
    const nextConfig: StudioPublicConfig = {
      id: 'public',
      whatsappNumber: (updates.whatsappNumber ?? studioConfig.whatsappNumber).slice(0, 24),
      upiId: (updates.upiId ?? studioConfig.upiId).slice(0, 120),
      paymentQrDataUrl: (updates.paymentQrDataUrl ?? studioConfig.paymentQrDataUrl).slice(0, 250000),
      paymentQrStoragePath: (updates.paymentQrStoragePath ?? studioConfig.paymentQrStoragePath ?? '').slice(0, 300),
      paymentInstructions: (updates.paymentInstructions ?? studioConfig.paymentInstructions).slice(0, 1000),
      availableSlots: (updates.availableSlots ?? studioConfig.availableSlots).slice(0, 24),
      serviceRates: (updates.serviceRates ?? studioConfig.serviceRates).slice(0, 30),
      updatedAt: now,
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'studio_config', 'public'), nextConfig);

      // Sync normalized available_slots collection
      const targetSlotIds = new Set<string>();
      nextConfig.availableSlots.forEach((label, idx) => {
        const slotId = `slot_${normalizeSlotKey(label)}`.slice(0, 80);
        targetSlotIds.add(slotId);
        const existingSlot = availableSlots.find((s) => s.id === slotId);
        batch.set(doc(db, 'available_slots', slotId), {
          id: slotId,
          label: label.slice(0, 80),
          isActive: true,
          order: idx,
          createdAt: existingSlot?.createdAt || now,
          updatedAt: now,
        });
      });
      availableSlots.forEach((oldSlot) => {
        if (!targetSlotIds.has(oldSlot.id)) {
          batch.delete(doc(db, 'available_slots', oldSlot.id));
        }
      });

      // Sync normalized services collection for configured rates
      nextConfig.serviceRates.forEach((rate, idx) => {
        const existingService = services.find((s) => s.id === rate.id);
        batch.set(doc(db, 'services', rate.id), {
          id: rate.id,
          title: rate.title.slice(0, 160),
          category: existingService?.category || 'general',
          priceInr: rate.priceInr,
          advancePercent: 50,
          turnaround: rate.turnaround.slice(0, 64),
          isActive: true,
          order: idx,
          createdAt: existingService?.createdAt || now,
          updatedAt: now,
        });
      });

      await batch.commit();
      setStudioConfig(nextConfig);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'studio_config/public');
    }
  };

  // Notifications
  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };
  const clearNotifications = () => setNotifications([]);
  const clearPushAlerts = () => setPushAlerts([]);

  // Google Auth Login
  const loginWithGoogle = async () => {
    try {
      setAuthError(null);
      const result = await signInWithPopup(auth, googleAuthProvider);
      const user = result.user;
      const email = user.email || '';
      const isVerified = Boolean(user.emailVerified);
      let isAuthorized = isVerified && isStudioOwnerEmail(email);

      if (!isAuthorized && isVerified) {
        const snap = await getDoc(doc(db, 'admins', user.uid)).catch(() => null);
        if (snap && snap.exists() && snap.data().active === true) {
          isAuthorized = true;
        }
      }

      if (!isAuthorized) {
        setFirebaseOwnerVerified(false);
        clearOwnerState();
        const msg = `Access restricted: "${email || 'This account'}" is not an authorized Drishya administrator.`;
        setAuthError(msg);
        await auth.signOut().catch(() => {});
        return { success: false, error: msg };
      }

      return { success: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed';
      setAuthError(msg);
      return { success: false, error: msg };
    }
  };

  const logoutAdmin = async () => {
    setFirebaseOwnerVerified(false);
    setAuthError(null);
    clearOwnerState();
    await auth.signOut().catch(() => {});
  };

  // Emit subtle in-session alert when new inquiry or booking arrives while owner is logged in
  useEffect(() => {
    if (firebaseOwnerVerified && bookings.some((b) => b.bookingStatus === 'Pending Verification')) {
      const pending = bookings.filter((b) => b.bookingStatus === 'Pending Verification').length;
      if (pending > 0 && pushAlerts.length === 0) {
        emitPushAlert('new_booking', 'Pending Bookings', `${pending} booking(s) awaiting verification.`);
      }
    }
  }, [firebaseOwnerVerified, bookings.length]);

  return (
    <StudioContext.Provider
      value={{
        settings,
        privateConfig,
        updateSettings,
        savePrivateConfig,
        deliveryStats,
        currentUser,
        adminUsers,
        customers,
        services,
        availableSlots,
        slotReservations,
        paymentRecords,
        paymentVerifications,
        portfolioMedia,
        statusHistory,
        saveAdminUser,
        deleteAdminUser,
        updateCustomerNotes,
        projects,
        addProject,
        updateProject,
        deleteProject,
        toggleProjectTask,
        addProjectTask,
        deleteProjectTask,
        inquiries,
        submitInquiry,
        updateInquiryStatus,
        convertInquiryToProject,
        deleteInquiry,
        ideas,
        submitIdea,
        updateIdeaStatus,
        updateIdeaFinancials,
        deleteIdea,
        reviews,
        submitReview,
        approveReview,
        deleteReview,
        portfolio,
        addPortfolioItem,
        updatePortfolioItem,
        deletePortfolioItem,
        movePortfolioItem,
        faqs,
        bookings,
        studioConfig,
        submitBooking,
        submitBookingPaymentReference,
        updateBooking,
        verifyPaymentSubmission,
        deleteBooking,
        saveStudioConfig,
        notifications,
        pushAlerts,
        markNotificationRead,
        clearNotifications,
        clearPushAlerts,
        isAuthReady,
        firebaseOwnerVerified,
        authError,
        dbError,
        isAdminLoggedIn: firebaseOwnerVerified,
        loginWithGoogle,
        logoutAdmin,
        activeReviewProjectId,
        setActiveReviewProjectId,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
};

export function useStudio() {
  const context = useContext(StudioContext);
  if (!context) {
    throw new Error('useStudio must be used within a StudioProvider');
  }
  return context;
}
