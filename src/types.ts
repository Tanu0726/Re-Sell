export type UserRole = 'user' | 'admin';
export type UserStatus = 'active' | 'suspended';
export type ProductCondition = 'New' | 'Like New' | 'Excellent' | 'Good' | 'Fair' | 'Needs Repair';
export type ProductStatus = 'available' | 'reserved' | 'sold' | 'removed';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  location: string;
  bio: string;
  status: UserStatus;
  created_at: string;
  listing_count?: number;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  icon: string;
  product_count?: number;
  total_products?: number;
}

export interface Product {
  id: number;
  seller_id: number;
  category_id: number;
  category_name?: string;
  category_slug?: string;
  seller_name?: string;
  seller_email?: string;
  seller_location?: string;
  seller_bio?: string;
  seller_joined?: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  original_price: number | null;
  condition: ProductCondition;
  location: string;
  contact_info?: string;
  image_url: string;
  images_json?: string;
  status: ProductStatus;
  views: number;
  created_at: string;
  updated_at: string;
}

export interface Enquiry {
  id: number;
  product_id: number;
  buyer_id: number | null;
  seller_id: number;
  buyer_name: string;
  buyer_email: string;
  message: string;
  offer_price: number | null;
  status: 'open' | 'replied' | 'closed';
  seller_reply: string;
  created_at: string;
  updated_at: string;
  product_title?: string;
  product_slug?: string;
  product_price?: number;
  product_image?: string;
  seller_name?: string;
}

export interface BlogPost {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  author_name: string;
  read_time: string;
  image_url: string;
  published: number;
  created_at: string;
}

export interface Report {
  id: number;
  product_id: number;
  reporter_id: number | null;
  reason: string;
  status: 'pending' | 'resolved' | 'dismissed';
  created_at: string;
  product_title?: string;
  product_slug?: string;
  product_status?: string;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'resolved';
  created_at: string;
}

export interface SiteSettings {
  site_name: string;
  support_email: string;
  commission_rate: string;
  announcement: string;
  allow_registrations: string;
}

export interface AdminOverview {
  counts: {
    users: number;
    activeUsers: number;
    products: number;
    availableProducts: number;
    soldProducts: number;
    enquiries: number;
    pendingReports: number;
    unreadMessages: number;
    newsletterCount: number;
    totalInventoryValue: number;
  };
  categoryBreakdown: Array<{ id: number; name: string; slug: string; count: number; value: number }>;
  users: User[];
  products: Product[];
  reports: Report[];
  messages: ContactMessage[];
  posts: BlogPost[];
  categories: Category[];
  settings: SiteSettings;
}
