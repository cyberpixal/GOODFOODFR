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
  | 'App Experience';

export interface CustomerFeedback {
  id: number;
  userId: number;
  userName: string;
  orderId?: number;
  dishId?: number;
  rating: number;
  category: FeedbackCategory;
  comment: string;
  date: string;
  staffReply?: string;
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
