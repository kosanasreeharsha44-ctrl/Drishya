export type ServiceType =
  | 'video_editing'
  | 'poster_photo_editing'
  | 'color_grading_vfx'
  | 'general_query'
  | 'idea_submission';
export type Currency = 'INR' | 'USD';

export type UserRole = 'owner' | 'admin' | 'team';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  skills?: string[];
  createdAt: string;
}

export interface ProjectAssignee {
  id: string;
  projectId: string;
  memberId: string;
  assignedAt: string;
}

export type ProjectStatus = 'Pending' | 'In Progress' | 'Review' | 'Completed';
export type PaymentStatus = 'Unpaid' | 'Partial' | 'Paid';

export interface ProjectTask {
  id: string;
  label: string;
  isDone: boolean;
  order: number;
}

export interface Project {
  id: string;
  clientName: string;
  clientContact: string; // Email or Instagram
  service: ServiceType;
  title: string;
  description: string;
  startDate: string; // YYYY-MM-DD
  deadline: string; // YYYY-MM-DD
  deliveredDate?: string | null; // Set automatically on Completed
  price: number; // in INR (Owner only, never sent to public)
  paymentStatus: PaymentStatus; // Owner only
  status: ProjectStatus;
  progressPercent: number; // 0 - 100
  notes?: string;
  attachments?: string[];
  tasks: ProjectTask[];
  assigneeIds: string[]; // Team member IDs assigned to project
  reviewToken?: string; // Private review submission token
  createdAt: string;
  updatedAt: string;
}

export type InquiryStatus = 'New' | 'Contacted' | 'Converted' | 'Closed';

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  service: ServiceType;
  deadline?: string;
  details: string;
  referenceLink?: string;
  status: InquiryStatus;
  createdAt: string;
}

export type IdeaStatus = 'New' | 'Reviewing' | 'Accepted' | 'Earning' | 'Paid' | 'Rejected';

export interface IdeaSubmission {
  id: string;
  name: string;
  contact: string; // Email or Instagram handle
  title: string;
  description: string;
  category: string;
  fileUrl?: string;
  consent: boolean;
  status: IdeaStatus;
  sharePercent: number; // Owner only, e.g. 20 for 20%
  amountEarned: number; // Owner only
  amountOwed: number; // Owner only
  amountPaid: number; // Owner only
  payoutNotes?: string; // Owner only
  createdAt: string;
}

export interface Review {
  id: string;
  projectId: string;
  projectTitle: string;
  clientName: string;
  rating: number; // 1 to 5
  comment: string;
  service?: string; // Service type: e.g. Cinematic Video Editing
  isApproved: boolean; // Must be approved by Harsha to appear publicly
  createdAt: string;
}

export interface LiveDeliveryStats {
  projectsDelivered: number;
  onTimeDeliveryPercent: number | null; // null if no completed projects
  averageTurnaroundDays: number | null; // null if no completed projects
  averageRating: number | null; // null if no approved reviews
  totalApprovedReviews: number;
}

export type PortfolioCategory = 'all' | 'videos' | 'posters' | 'photo_edits';
export type PortfolioMediaSourceType = 'upload' | 'youtube' | 'vimeo' | 'instagram' | 'external';
export type PortfolioAspectRatio = '16:9' | '9:16' | '1:1' | '4:5';

export interface PortfolioItem {
  id: string;
  type: 'video' | 'poster' | 'before_after';
  title: string;
  category: PortfolioCategory;
  tagline: string;
  mediaUrl: string; // Uploaded video URL, external MP4/YouTube/Vimeo/Instagram URL, or poster URL
  thumbnailUrl: string;
  beforeUrl?: string; // For before/after slider
  afterUrl?: string; // For before/after slider
  instagramUrl?: string; // Optional link to original Instagram post or Reel
  mediaSourceType?: PortfolioMediaSourceType;
  aspectRatio?: PortfolioAspectRatio;
  duration?: string;
  order: number;
  isVisible: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  order: number;
}

export interface StudioSettings {
  contactEmail: string; // unknowneditor910@gmail.com
  instagramHandle: string; // ur_harsha0
  heroHeadline: string;
  heroTagline: string;
  autoReplyTemplate: string;
  enableTwoFactor: boolean;
  backupLastRun?: string;
}

export interface StudioNotification {
  id: string;
  title: string;
  message: string;
  type: 'inquiry' | 'idea' | 'project' | 'review' | 'system' | 'booking';
  timestamp: string;
  read: boolean;
  emailPreview?: {
    to: string;
    subject: string;
    body: string;
  };
}

export interface PushNotificationPayload {
  id: string;
  title: string;
  body: string;
  category: 'new_inquiry' | 'new_idea' | 'project_assigned' | 'deadline_tomorrow' | 'project_completed' | 'new_booking';
  timestamp: string;
}

// 3D Virtual Studio & Booking System Types
export type StudioAppId =
  | 'capcut'
  | 'after_effects'
  | 'davinci_resolve'
  | 'premiere_pro'
  | 'photoshop'
  | 'lightroom'
  | 'motion_graphics'
  | 'visual_effects'
  | 'color_grading'
  | 'photo_manipulation'
  | 'thumbnail_creation'
  | 'social_creatives'
  | 'trending_edits'
  | 'snapseed'
  | 'picsart'
  | 'lightroom_mobile'
  | 'capcut_mobile';

export type StudioAppCategory =
  | 'video_editing'
  | 'photo_editing'
  | 'creative_vfx'
  | 'mobile_editing';

export type BookingStatus =
  | 'Pending Verification'
  | 'Confirmed'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export type BookingPaymentStatus =
  | 'Pending Verification'
  | 'Advance Verified'
  | 'Paid in Full'
  | 'Not Paid Yet';

export interface Booking {
  id: string;
  bookingRef: string;
  customerId?: string;
  slotReservationId?: string;
  paymentRecordId?: string;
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
  advanceAmountInr: number | null;
  remainingAmountInr: number | null;
  paymentStatus: BookingPaymentStatus;
  paymentReference?: string;
  bookingStatus: BookingStatus;
  canonicalStatus?: ApiCanonicalStatus;
  verifiedAt?: string;
  verifiedBy?: string;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudioServiceRate {
  id: string;
  title: string;
  priceInr: number | null; // null if not yet configured by owner
  turnaround: string;
}

export interface StudioPublicConfig {
  id: 'public';
  whatsappNumber: string; // Digits with country code; empty if not configured yet
  upiId: string; // Empty if not configured yet
  paymentQrDataUrl: string; // Storage HTTPS URL or safe compressed image URL; empty if not uploaded yet
  paymentQrStoragePath?: string; // Firebase Storage path for cleanup/replacement
  paymentInstructions: string;
  availableSlots: string[]; // Owner-configured real slots; empty if none configured yet
  serviceRates: StudioServiceRate[];
  updatedAt: string;
}

export interface StudioPrivateConfig {
  id: 'private';
  contactEmail: string;
  instagramHandle: string;
  autoReplyTemplate: string;
  updatedAt: string;
}

export interface AdminUserRecord {
  id: string; // Firebase Auth UID
  email: string;
  displayName: string;
  role: 'owner' | 'admin';
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  instagramHandle?: string;
  lastBookingId?: string;
  lastBookingRef?: string;
  totalBookings: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudioServiceRecord {
  id: string;
  title: string;
  category: StudioAppCategory | 'general';
  appName?: string;
  description?: string;
  priceInr: number | null;
  advancePercent: number;
  turnaround?: string;
  isActive: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface AvailableSlotRecord {
  id: string;
  label: string;
  dayWindow?: string;
  isActive: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface SlotReservationRecord {
  id: string; // Deterministic `${preferredDate}__${slotKey}` for exclusive slots
  preferredDate: string;
  slotKey: string;
  preferredSlot: string;
  status: 'RESERVED' | 'CONFIRMED';
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  bookingRef: string;
  totalAmountInr: number | null;
  advanceAmountInr: number | null;
  remainingAmountInr: number | null;
  paidAmountInr: number;
  paymentStatus: BookingPaymentStatus;
  paymentMethod: 'UPI' | 'QR' | 'Bank Transfer' | 'Pending';
  paymentReference?: string;
  submittedAt?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentVerificationRecord {
  id: string;
  bookingId: string;
  bookingRef: string;
  paymentRecordId?: string;
  submittedUtr: string;
  verificationStatus: 'Pending' | 'Verified' | 'Rejected';
  verifiedBy: string;
  notes?: string;
  submittedAt: string;
  verifiedAt: string;
  createdAt: string;
}

export interface PortfolioMediaRecord {
  id: string;
  portfolioId?: string;
  kind: 'video' | 'thumbnail' | 'poster' | 'studio_qr';
  storagePath: string;
  downloadUrl: string;
  mimeType: string;
  sizeBytes: number;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StatusHistoryRecord {
  id: string;
  entityType: 'booking' | 'payment' | 'project' | 'inquiry' | 'concept';
  entityId: string;
  entityRef?: string;
  previousStatus: string;
  newStatus: string;
  changedBy: string;
  note?: string;
  createdAt: string;
}

// Scalable Future Mobile-App API Contracts (REST/Firestore Adapter Layer)
export type ApiCanonicalStatus =
  | 'PENDING'
  | 'PAYMENT PENDING'
  | 'PAID'
  | 'CONFIRMED'
  | 'IN PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export interface ApiCustomerDTO {
  id: string;
  name: string;
  email: string;
  phone?: string;
  instagramHandle?: string;
}

export interface ApiServiceDTO {
  id: string;
  title: string;
  category: StudioAppCategory | 'general';
  priceInr: number | null;
  advanceAmountInr: number | null;
  turnaround: string;
}

export interface ApiPaymentDTO {
  bookingId: string;
  totalAmountInr: number | null;
  advanceRequiredInr: number | null;
  remainingBalanceInr: number | null;
  upiIdConfigured: boolean;
  qrConfigured: boolean;
  paymentReference?: string;
  paymentStatus: BookingPaymentStatus;
  canonicalStatus: ApiCanonicalStatus;
}

export interface ApiBookingDTO {
  id: string;
  bookingRef: string;
  customer: ApiCustomerDTO;
  service: {
    id: string;
    title: string;
    appName?: string;
  };
  schedule: {
    date: string;
    slot: string;
  };
  projectDetails: string;
  referenceLink?: string;
  payment: ApiPaymentDTO;
  bookingStatus: BookingStatus;
  canonicalStatus: ApiCanonicalStatus;
  createdAt: string;
  updatedAt: string;
}
