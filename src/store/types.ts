export type RoleId = 1 | 2 | 3 | 4 | 5 | 6;

export const ROLE_NAMES: Record<RoleId, string> = {
  1: 'Customer',
  2: 'Restaurant',
  3: 'Delivery Rider',
  4: 'Administrator',
  5: 'Manager',
  6: 'Support Staff',
};

export type OrderStatus =
  | 'Pending'
  | 'Preparing'
  | 'Out for delivery'
  | 'Delivered'
  | 'Cancelled';

export const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Preparing',
  'Out for delivery',
  'Delivered',
  'Cancelled',
];

export type DeliveryStatus = 'Assigned' | 'Picked up' | 'Delivered';
export const DELIVERY_STATUSES: DeliveryStatus[] = ['Assigned', 'Picked up', 'Delivered'];

export type TicketStatus = 'Open' | 'In progress' | 'Resolved';
export const TICKET_STATUSES: TicketStatus[] = ['Open', 'In progress', 'Resolved'];

export type OrderMode = 'Delivery' | 'Dine In' | 'Self Collect';

export type DietaryLabel = 'Halal' | 'Vegetarian' | 'Non-Halal';
export const DIETARY_LABELS: DietaryLabel[] = ['Halal', 'Vegetarian', 'Non-Halal'];

export type MembershipTier = 'None' | 'GOODFOOD+';
export type MembershipPlan = 'Monthly' | 'Annual';

export type StudentVerificationStatus = 'Unverified' | 'Pending' | 'Verified';

export interface StudentVerification {
  status: StudentVerificationStatus;
  university: string;
  studentEmail: string;
  studentId: string;
  pendingCode?: string;
  verifiedAt?: string;
  cardProofName?: string;
}

export interface AppUser {
  id: number;
  name: string;
  username: string;
  passwordHash: string;
  roleId: RoleId;
  phone: string;
  email: string;
  address: string;
  status: 'Active' | 'Suspended';
  headline: string;
  about: string;
  skills: string;
  work: string;
  bio: string;
  emoji: string;
  color: string;
  dietaryPref?: 'All' | DietaryLabel;
  accountType?: 'Standard' | 'Student';
  membershipTier?: MembershipTier;
  membershipPlan?: MembershipPlan;
  membershipExpiresAt?: string;
  studentVerification?: StudentVerification;
}

export interface Restaurant {
  id: number;
  ownerId: number;
  name: string;
  cuisine: string;
  address: string;
  area: string;
  status: 'Active' | 'Closed';
  rating: number;
  prepMinutes: string;
}

export interface DishAddon {
  id: string;
  name: string;
  price: number;
}

export interface MenuItem {
  id: number;
  restId: number;
  name: string;
  category: string;
  dietary: DietaryLabel;
  description: string;
  price: number;
  available: boolean;
  imageUrl: string;
  calories: number;
  prepTime: string;
  addons: DishAddon[];
}

export interface Promo {
  id: number;
  code: string;
  pct: number;
  freeDelivery?: boolean;
  start: string;
  end: string;
  active: boolean;
}

export interface OrderLine {
  itemId: number;
  qty: number;
  price: number;
  addons?: string[];
}

export interface Order {
  id: number;
  customerId: number;
  restId: number;
  date: string;
  time: string;
  address: string;
  mode: OrderMode;
  promoId?: number;
  deliveryFee: number;
  total: number;
  lines: OrderLine[];
  status: OrderStatus;
}

export type PaymentMethod =
  | 'Credit / Debit Card'
  | 'Online Banking (FPX)'
  | 'E-Wallet (TnG / GrabPay)'
  | 'Cash on delivery';

export type PaymentStatus = 'Paid' | 'Pending' | 'Refunded';

export interface Payment {
  id: number;
  orderId: number;
  method: PaymentMethod;
  provider?: string;
  status: PaymentStatus;
  last4: string;
  amount: number;
  date: string;
}

export type CashLogType =
  | 'COD Collection'
  | 'Rider Settlement'
  | 'Cash Refund'
  | 'Manual Adjustment';

export const CASH_LOG_TYPES: CashLogType[] = [
  'COD Collection',
  'Rider Settlement',
  'Cash Refund',
  'Manual Adjustment',
];

export interface CashLogEntry {
  id: number;
  type: CashLogType;
  amount: number;
  orderId?: number;
  deliveryId?: number;
  riderName?: string;
  actorName: string;
  note: string;
  date: string;
  time: string;
}

export type DeliveryHandoffType =
  | 'Handed to customer'
  | 'Left at doorstep'
  | 'Left with guard / lobby';

export const DELIVERY_HANDOFF_OPTIONS: DeliveryHandoffType[] = [
  'Handed to customer',
  'Left at doorstep',
  'Left with guard / lobby',
];

export interface Delivery {
  id: number;
  orderId: number;
  riderUserId: number;
  pickup: string;
  done: string;
  status: DeliveryStatus;
  pickupPhotoUrl?: string;
  pickupPhotoAt?: string;
  dropoffPhotoUrl?: string;
  dropoffPhotoAt?: string;
  dropoffHandoff?: DeliveryHandoffType;
  dropoffNote?: string;
}

export type FeedbackCategory =
  | 'Food Quality'
  | 'Delivery Speed'
  | 'Packaging'
  | 'App Experience'
  | 'Constructive Criticism';

export const FEEDBACK_CATEGORIES: FeedbackCategory[] = [
  'Food Quality',
  'Constructive Criticism',
  'Packaging',
  'Delivery Speed',
  'App Experience',
];

export type FeedbackTarget = 'Restaurant' | 'Support Team' | 'Both';

export interface CustomerFeedback {
  id: number;
  userId: number;
  userName: string;
  userEmoji?: string;
  orderId?: number;
  dishId?: number;
  restId?: number;
  target?: FeedbackTarget;
  rating: number;
  category: FeedbackCategory;
  comment: string;
  date: string;
  staffReply?: string;
  restaurantReply?: string;
  restaurantActioned?: boolean;
}

export type CommunityTopic =
  | 'Dish Talk'
  | 'Recipe Share'
  | 'Location Spot'
  | 'Hidden Gem'
  | 'Dietary Tip';
export const COMMUNITY_TOPICS: CommunityTopic[] = [
  'Dish Talk',
  'Recipe Share',
  'Location Spot',
  'Hidden Gem',
  'Dietary Tip',
];

export const KL_LOCATIONS = [
  'KLCC / Jalan Ampang',
  'Bukit Bintang',
  'Bangsar South / UM',
  'KL Sentral',
  'Subang / Sunway',
  'Cheras',
] as const;

export interface CommunityRecipe {
  prepMinutes: number;
  servings: number;
  ingredients: string[];
  steps: string[];
}

export interface CommunityReply {
  id: string;
  authorId: number;
  authorName: string;
  authorRole: string;
  authorEmoji: string;
  body: string;
  createdAt: string;
}

export interface CommunityPost {
  id: number;
  authorId: number;
  authorName: string;
  authorRole: string;
  authorEmoji: string;
  authorMember?: boolean;
  authorVerifiedStudent?: boolean;
  topic: CommunityTopic;
  locationArea: string;
  dishId?: number;
  title: string;
  body: string;
  recipe?: CommunityRecipe;
  likedByUserIds: number[];
  createdAt: string;
  replies: CommunityReply[];
}

export interface CustomerChatMessage {
  id: number;
  authorId: number;
  authorName: string;
  authorRole: string;
  authorEmoji: string;
  authorMember?: boolean;
  authorVerifiedStudent?: boolean;
  text: string;
  recommendedDishId?: number;
  recipeTitle?: string;
  recipeNote?: string;
  createdAt: string;
}

export type CrashLogSeverity = 'Critical' | 'Error' | 'Warning';
export const CRASH_LOG_SEVERITIES: CrashLogSeverity[] = ['Critical', 'Error', 'Warning'];
export type CrashLogStatus = 'Open' | 'Investigating' | 'Resolved';

export interface CrashLogEntry {
  id: number;
  code: string;
  severity: CrashLogSeverity;
  table: string;
  operation: string;
  message: string;
  stackSummary: string;
  date: string;
  timestamp: string;
  status: CrashLogStatus;
  resolvedBy?: string;
  resolutionNote?: string;
}

export interface TicketReply {
  id: string;
  author: string;
  role: string;
  body: string;
  time: string;
}

export interface Ticket {
  id: number;
  userId: number;
  subject: string;
  message: string;
  date: string;
  category: string;
  priority: 'High' | 'Medium' | 'Low';
  status: TicketStatus;
  replies: TicketReply[];
}

export interface InventoryItem {
  id: number;
  name: string;
  unit: string;
  stock: number;
  reorderAt: number;
  category: string;
}

export interface Recipe {
  id: number;
  title: string;
  category: string;
  prepMinutes: number;
  servings: number;
  ingredients: string[];
  steps: string[];
  author: string;
}

export interface SystemConfig {
  allowCod: boolean;
  autoAssignRider: boolean;
  maintenanceBanner: boolean;
}

export interface SimulatedEmail {
  id: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  body: string;
  receivedAt: string;
  processed: boolean;
}
