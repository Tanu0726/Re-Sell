import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import { db, ensureUniqueSlug } from './server/db.ts';
import { seedDatabase } from './server/seed.ts';
import {
  authenticateOptional,
  hashPassword,
  isValidEmail,
  requireAdmin,
  requireAuth,
  sanitizeImageUrl,
  signToken,
  verifyEnvAdminPasscode,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';

seedDatabase();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.set('trust proxy', 1);
app.use(express.json({ limit: '4mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Serve uploaded product images safely
app.get('/uploads/:filename', (req: Request, res: Response) => {
  const safeName = path.basename(String(req.params.filename || ''));
  if (!safeName || !/^[a-zA-Z0-9._-]+$/.test(safeName)) {
    res.status(400).json({ error: 'Invalid filename' });
    return;
  }
  const resolved = path.resolve(uploadsDir, safeName);
  if (!resolved.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'File not found' });
    return;
  }
  res.sendFile(resolved);
});

// SEO: robots.txt
app.get('/robots.txt', (req: Request, res: Response) => {
  const baseUrl = process.env.APP_URL?.trim() || `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nDisallow: /dashboard\n\nSitemap: ${baseUrl}/sitemap.xml\n`
  );
});

// SEO: dynamic sitemap.xml
app.get('/sitemap.xml', (req: Request, res: Response) => {
  const baseUrl = (process.env.APP_URL?.trim() || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
  const staticPaths = ['', '/marketplace', '/about', '/pricing', '/showcase', '/blog', '/contact', '/faq', '/privacy', '/terms'];
  const products = db
    .prepare("SELECT slug, updated_at FROM products WHERE status != 'removed' ORDER BY id DESC LIMIT 200")
    .all() as Array<{ slug: string; updated_at: string }>;
  const posts = db
    .prepare('SELECT slug, created_at FROM blog_posts WHERE published = 1 ORDER BY id DESC LIMIT 100')
    .all() as Array<{ slug: string; created_at: string }>;

  const urls = [
    ...staticPaths.map((p) => `<url><loc>${baseUrl}${p || '/'}</loc><changefreq>weekly</changefreq><priority>${p === '' ? '1.0' : '0.8'}</priority></url>`),
    ...products.map((p) => `<url><loc>${baseUrl}/product/${p.slug}</loc><lastmod>${p.updated_at.slice(0, 10)}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`),
    ...posts.map((p) => `<url><loc>${baseUrl}/blog/${p.slug}</loc><lastmod>${p.created_at.slice(0, 10)}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`),
  ];

  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`
  );
});

// Public site config & stats
app.get('/api/site', (_req: Request, res: Response) => {
  const settingsRows = db.prepare('SELECT key, value FROM site_settings').all() as Array<{ key: string; value: string }>;
  const settings: Record<string, string> = {};
  for (const row of settingsRows) {
    settings[row.key] = row.value;
  }
  const stats = {
    activeListings: (db.prepare("SELECT COUNT(*) as c FROM products WHERE status = 'available'").get() as { c: number }).c,
    totalMembers: (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c,
    categoriesCount: (db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number }).c,
    enquiriesCount: (db.prepare('SELECT COUNT(*) as c FROM enquiries').get() as { c: number }).c,
  };
  res.json({ settings, stats });
});

// ==================== AUTHENTICATION ====================

app.post('/api/auth/register', (req: Request, res: Response) => {
  const allowReg = db.prepare("SELECT value FROM site_settings WHERE key = 'allow_registrations'").get() as { value: string } | undefined;
  if (allowReg?.value === 'false') {
    res.status(403).json({ error: 'New registrations are currently paused by the marketplace administrator.' });
    return;
  }

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const location = typeof req.body?.location === 'string' ? req.body.location.trim().slice(0, 120) : '';
  const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim().slice(0, 40) : '';

  if (name.length < 2 || name.length > 80) {
    res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email address already exists.' });
    return;
  }

  const passwordHash = hashPassword(password);
  const result = db
    .prepare('INSERT INTO users (name, email, password_hash, role, phone, location) VALUES (?, ?, ?, ?, ?, ?)')
    .run(name, email, passwordHash, 'user', phone, location);
  const userId = Number(result.lastInsertRowid);
  const user = db
    .prepare('SELECT id, name, email, role, phone, location, bio, status, created_at FROM users WHERE id = ?')
    .get(userId);
  const token = signToken(userId, 'user');
  res.status(201).json({ token, user });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const user = db
    .prepare('SELECT id, name, email, password_hash, role, phone, location, bio, status, created_at FROM users WHERE email = ?')
    .get(email) as {
      id: number;
      name: string;
      email: string;
      password_hash: string;
      role: 'user' | 'admin';
      phone: string;
      location: string;
      bio: string;
      status: 'active' | 'suspended';
      created_at: string;
    } | undefined;

  if (!user || !user.password_hash || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  if (user.status !== 'active') {
    res.status(403).json({ error: 'This account has been suspended. Please contact support.' });
    return;
  }

  const token = signToken(user.id, user.role);
  const { password_hash: _pw, ...safeUser } = user;
  res.json({ token, user: safeUser });
});

const DEMO_CUSTOMER_EMAILS = new Set([
  'tanu@resell.in',
  'yashika@resell.in',
  'vandana@resell.in',
  'vanshika@resell.in',
  'tripti@resell.in',
]);

app.post('/api/auth/demo-customer', (req: Request, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!DEMO_CUSTOMER_EMAILS.has(email)) {
    res.status(400).json({ error: 'Selected customer profile is not available.' });
    return;
  }
  const user = db
    .prepare("SELECT id, name, email, role, phone, location, bio, status, created_at FROM users WHERE email = ? AND role = 'user'")
    .get(email) as { id: number; role: 'user'; status: 'active' | 'suspended' } | undefined;

  if (!user || user.status !== 'active') {
    res.status(404).json({ error: 'Customer account not found or suspended.' });
    return;
  }
  const token = signToken(user.id, 'user');
  res.json({ token, user });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = db
    .prepare('SELECT id, name, email, role, phone, location, bio, status, created_at FROM users WHERE id = ?')
    .get(req.user!.id);
  res.json({ user });
});

app.patch('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim().slice(0, 40) : '';
  const location = typeof req.body?.location === 'string' ? req.body.location.trim().slice(0, 120) : '';
  const bio = typeof req.body?.bio === 'string' ? req.body.bio.trim().slice(0, 400) : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';

  if (name.length < 2 || name.length > 80) {
    res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
    return;
  }

  if (newPassword) {
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }
    const currentRow = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user!.id) as { password_hash: string };
    if (!verifyPassword(currentPassword, currentRow.password_hash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    db.prepare('UPDATE users SET name = ?, phone = ?, location = ?, bio = ?, password_hash = ? WHERE id = ?').run(
      name,
      phone,
      location,
      bio,
      hashPassword(newPassword),
      req.user!.id
    );
  } else {
    db.prepare('UPDATE users SET name = ?, phone = ?, location = ?, bio = ? WHERE id = ?').run(
      name,
      phone,
      location,
      bio,
      req.user!.id
    );
  }

  const user = db
    .prepare('SELECT id, name, email, role, phone, location, bio, status, created_at FROM users WHERE id = ?')
    .get(req.user!.id);
  res.json({ user });
});

// ==================== ADMIN BOOTSTRAP & LOGIN ====================

app.get('/api/admin/status', (_req: Request, res: Response) => {
  const viaEnv = Boolean(process.env.ADMIN_PASSCODE?.trim());
  const existingAdmin = db.prepare("SELECT email FROM users WHERE role = 'admin' LIMIT 1").get() as { email: string } | undefined;
  res.json({
    configured: viaEnv || Boolean(existingAdmin),
    viaEnv,
    hasClaimedAccount: Boolean(existingAdmin),
  });
});

app.post('/api/admin/claim', (req: Request, res: Response) => {
  if (process.env.ADMIN_PASSCODE?.trim()) {
    res.status(409).json({ error: 'Administrator passcode is configured on the server. Use Admin Sign-In instead.' });
    return;
  }
  const existingAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (existingAdmin) {
    res.status(409).json({ error: 'An administrator account has already been claimed.' });
    return;
  }

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (name.length < 2 || name.length > 80 || !isValidEmail(email) || password.length < 8) {
    res.status(400).json({ error: 'Valid name, email, and password (8+ characters) are required.' });
    return;
  }

  const passwordHash = hashPassword(password);
  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined;
  let adminId: number;
  if (existingUser) {
    db.prepare("UPDATE users SET name = ?, password_hash = ?, role = 'admin', status = 'active' WHERE id = ?").run(
      name,
      passwordHash,
      existingUser.id
    );
    adminId = existingUser.id;
  } else {
    const resInsert = db
      .prepare("INSERT INTO users (name, email, password_hash, role, location, bio) VALUES (?, ?, ?, 'admin', 'Marketplace HQ', 'Platform Administrator')")
      .run(name, email, passwordHash);
    adminId = Number(resInsert.lastInsertRowid);
  }

  const user = db
    .prepare('SELECT id, name, email, role, phone, location, bio, status, created_at FROM users WHERE id = ?')
    .get(adminId);
  const token = signToken(adminId, 'admin');
  res.status(201).json({ token, user });
});

app.post('/api/admin/login', (req: Request, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!password) {
    res.status(400).json({ error: 'Password or passcode is required.' });
    return;
  }

  // If ADMIN_PASSCODE env var is configured, verify against it
  if (process.env.ADMIN_PASSCODE?.trim() && verifyEnvAdminPasscode(password)) {
    let admin = db.prepare("SELECT id, name, email, role, phone, location, bio, status, created_at FROM users WHERE role = 'admin' LIMIT 1").get() as {
      id: number;
      role: 'admin';
    } | undefined;
    if (!admin) {
      const fallbackEmail = email && isValidEmail(email) ? email : 'admin@resell.market';
      const ins = db
        .prepare("INSERT INTO users (name, email, password_hash, role, location) VALUES (?, ?, ?, 'admin', 'Marketplace HQ')")
        .run('Marketplace Admin', fallbackEmail, hashPassword(crypto.randomBytes(24).toString('hex')));
      admin = db
        .prepare('SELECT id, name, email, role, phone, location, bio, status, created_at FROM users WHERE id = ?')
        .get(Number(ins.lastInsertRowid)) as { id: number; role: 'admin' };
    }
    const token = signToken(admin.id, 'admin');
    res.json({ token, user: admin });
    return;
  }

  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Administrator email and password are required.' });
    return;
  }

  const adminUser = db
    .prepare("SELECT id, name, email, password_hash, role, phone, location, bio, status, created_at FROM users WHERE email = ? AND role = 'admin'")
    .get(email) as {
      id: number;
      name: string;
      email: string;
      password_hash: string;
      role: 'admin';
      status: 'active' | 'suspended';
    } | undefined;

  if (!adminUser || !verifyPassword(password, adminUser.password_hash)) {
    res.status(401).json({ error: 'Invalid administrator credentials.' });
    return;
  }
  if (adminUser.status !== 'active') {
    res.status(403).json({ error: 'Administrator account is suspended.' });
    return;
  }

  const token = signToken(adminUser.id, 'admin');
  const { password_hash: _pw, ...safeUser } = adminUser;
  res.json({ token, user: safeUser });
});

// ==================== CATEGORIES ====================

app.get('/api/categories', (_req: Request, res: Response) => {
  const rows = db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'available') as product_count
       FROM categories c ORDER BY c.name ASC`
    )
    .all();
  res.json({ categories: rows });
});

// ==================== IMAGE UPLOAD ====================

app.post('/api/upload', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    res.status(400).json({ error: 'Only valid JPEG, PNG, or WebP images are supported.' });
    return;
  }
  const mime = match[1];
  const base64Body = match[2];
  const buffer = Buffer.from(base64Body, 'base64');
  if (buffer.length === 0 || buffer.length > 2.5 * 1024 * 1024) {
    res.status(400).json({ error: 'Image file must be under 2.5 MB.' });
    return;
  }

  // Magic bytes verification
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  let ext = '';
  if (mime === 'image/jpeg' && isJpeg) ext = '.jpg';
  else if (mime === 'image/png' && isPng) ext = '.png';
  else if (mime === 'image/webp' && isWebp) ext = '.webp';
  else {
    res.status(400).json({ error: 'Image binary signature does not match declared file type.' });
    return;
  }

  const filename = `${crypto.randomUUID()}${ext}`;
  const destination = path.resolve(uploadsDir, filename);
  if (!destination.startsWith(uploadsDir + path.sep)) {
    res.status(400).json({ error: 'Invalid upload destination.' });
    return;
  }
  fs.writeFileSync(destination, buffer);
  res.status(201).json({ url: `/uploads/${filename}` });
});

// ==================== PRODUCTS ====================

app.get('/api/products', authenticateOptional, (req: AuthenticatedRequest, res: Response) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const condition = typeof req.query.condition === 'string' ? req.query.condition.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'newest';
  const minPrice = req.query.minPrice !== undefined ? Number(req.query.minPrice) : null;
  const maxPrice = req.query.maxPrice !== undefined ? Number(req.query.maxPrice) : null;
  const sellerId = req.query.sellerId !== undefined ? Number(req.query.sellerId) : null;
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(48, Math.max(1, Number(req.query.limit || 12)));
  const offset = (page - 1) * limit;

  const where: string[] = ["p.status != 'removed'"];
  const params: Array<string | number> = [];

  if (status && ['available', 'reserved', 'sold'].includes(status)) {
    where.push('p.status = ?');
    params.push(status);
  } else if (!sellerId) {
    where.push("p.status IN ('available', 'reserved')");
  }

  if (q) {
    where.push('(p.title LIKE ? OR p.description LIKE ? OR p.location LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  if (category && category !== 'all') {
    where.push('c.slug = ?');
    params.push(category);
  }
  if (condition && ['New', 'Like New', 'Excellent', 'Good', 'Fair', 'Needs Repair'].includes(condition)) {
    where.push('p.condition = ?');
    params.push(condition);
  }
  if (minPrice !== null && Number.isFinite(minPrice) && minPrice >= 0) {
    where.push('p.price >= ?');
    params.push(minPrice);
  }
  if (maxPrice !== null && Number.isFinite(maxPrice) && maxPrice >= 0) {
    where.push('p.price <= ?');
    params.push(maxPrice);
  }
  if (sellerId !== null && Number.isInteger(sellerId) && sellerId > 0) {
    where.push('p.seller_id = ?');
    params.push(sellerId);
  }

  let orderBy = 'p.created_at DESC, p.id DESC';
  if (sort === 'price_asc') orderBy = 'p.price ASC, p.id DESC';
  else if (sort === 'price_desc') orderBy = 'p.price DESC, p.id DESC';
  else if (sort === 'popular') orderBy = 'p.views DESC, p.id DESC';

  const whereClause = where.join(' AND ');
  const countSql = `SELECT COUNT(*) as total FROM products p JOIN categories c ON p.category_id = c.id WHERE ${whereClause}`;
  const total = (db.prepare(countSql).get(...params) as { total: number }).total;

  const listSql = `
    SELECT p.*, c.name as category_name, c.slug as category_slug,
           u.name as seller_name, u.location as seller_location
    FROM products p
    JOIN categories c ON p.category_id = c.id
    JOIN users u ON p.seller_id = u.id
    WHERE ${whereClause}
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `;
  const products = db.prepare(listSql).all(...params, limit, offset);

  let wishlistedIds: number[] = [];
  if (req.user) {
    const wishRows = db.prepare('SELECT product_id FROM wishlist WHERE user_id = ?').all(req.user.id) as Array<{ product_id: number }>;
    wishlistedIds = wishRows.map((r) => r.product_id);
  }

  res.json({
    products,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    wishlistedIds,
  });
});

app.get('/api/products/:slugOrId', authenticateOptional, (req: AuthenticatedRequest, res: Response) => {
  const key = String(req.params.slugOrId || '').trim();
  const isNumeric = /^\d+$/.test(key);
  const product = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug,
              u.name as seller_name, u.location as seller_location, u.bio as seller_bio, u.created_at as seller_joined
       FROM products p
       JOIN categories c ON p.category_id = c.id
       JOIN users u ON p.seller_id = u.id
       WHERE ${isNumeric ? 'p.id = ?' : 'p.slug = ?'} AND p.status != 'removed'`
    )
    .get(isNumeric ? Number(key) : key) as Record<string, unknown> | undefined;

  if (!product) {
    res.status(404).json({ error: 'Product listing not found.' });
    return;
  }

  db.prepare('UPDATE products SET views = views + 1 WHERE id = ?').run(product.id as number);

  const related = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug, u.name as seller_name
       FROM products p
       JOIN categories c ON p.category_id = c.id
       JOIN users u ON p.seller_id = u.id
       WHERE p.category_id = ? AND p.id != ? AND p.status = 'available'
       ORDER BY p.views DESC LIMIT 3`
    )
    .all(product.category_id as number, product.id as number);

  let wishlisted = false;
  if (req.user) {
    const w = db.prepare('SELECT id FROM wishlist WHERE user_id = ? AND product_id = ?').get(req.user.id, product.id as number);
    wishlisted = Boolean(w);
  }

  res.json({ product: { ...product, views: Number(product.views) + 1 }, related, wishlisted });
});

app.post('/api/products', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
  const categoryId = Number(req.body?.category_id);
  const price = Number(req.body?.price);
  const originalPrice = req.body?.original_price !== undefined && req.body?.original_price !== '' ? Number(req.body.original_price) : null;
  const condition = typeof req.body?.condition === 'string' ? req.body.condition.trim() : '';
  const location = typeof req.body?.location === 'string' ? req.body.location.trim() : '';
  const contactInfo = typeof req.body?.contact_info === 'string' ? req.body.contact_info.trim().slice(0, 160) : '';
  const rawImageUrls = Array.isArray(req.body?.image_urls) ? req.body.image_urls : [];
  const sanitizedGallery = rawImageUrls
    .filter((u: unknown): u is string => typeof u === 'string')
    .map((u: string) => sanitizeImageUrl(u))
    .filter((u: string | null): u is string => Boolean(u))
    .slice(0, 8);
  const imageUrlRaw = typeof req.body?.image_url === 'string' ? req.body.image_url : sanitizedGallery[0] || '';
  const imageUrl = sanitizeImageUrl(imageUrlRaw) || sanitizedGallery[0] || null;
  const finalGallery = sanitizedGallery.length > 0 ? sanitizedGallery : imageUrl ? [imageUrl] : [];

  if (title.length < 3 || title.length > 140) {
    res.status(400).json({ error: 'Product name must be between 3 and 140 characters.' });
    return;
  }
  if (description.length < 10 || description.length > 3000) {
    res.status(400).json({ error: 'Product description must be between 10 and 3,000 characters.' });
    return;
  }
  if (!Number.isInteger(categoryId) || !db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId)) {
    res.status(400).json({ error: 'Please select a valid category.' });
    return;
  }
  if (!Number.isFinite(price) || price < 1 || price > 10000000) {
    res.status(400).json({ error: 'Price must be between ₹1 and ₹1,00,00,000.' });
    return;
  }
  if (originalPrice !== null && (!Number.isFinite(originalPrice) || originalPrice < price)) {
    res.status(400).json({ error: 'Original retail price must be greater than or equal to asking price.' });
    return;
  }
  if (!['New', 'Like New', 'Excellent', 'Good', 'Fair', 'Needs Repair'].includes(condition)) {
    res.status(400).json({ error: 'Invalid product condition selected.' });
    return;
  }
  if (location.length < 2 || location.length > 120) {
    res.status(400).json({ error: 'Seller location must be between 2 and 120 characters.' });
    return;
  }
  if (!imageUrl) {
    res.status(400).json({ error: 'Please upload at least one product image.' });
    return;
  }

  const slug = ensureUniqueSlug('products', title);
  const insert = db
    .prepare(
      `INSERT INTO products (seller_id, category_id, title, slug, description, price, original_price, condition, location, contact_info, image_url, images_json, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available')`
    )
    .run(
      req.user!.id,
      categoryId,
      title,
      slug,
      description,
      price,
      originalPrice,
      condition,
      location,
      contactInfo,
      imageUrl,
      JSON.stringify(finalGallery)
    );

  const created = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(insert.lastInsertRowid));
  res.status(201).json({ product: created });
});

app.patch('/api/products/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }
  if (existing.seller_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'You do not have permission to edit this listing.' });
    return;
  }

  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : String(existing.title);
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : String(existing.description);
  const categoryId = req.body?.category_id !== undefined ? Number(req.body.category_id) : Number(existing.category_id);
  const price = req.body?.price !== undefined ? Number(req.body.price) : Number(existing.price);
  const originalPrice =
    req.body?.original_price !== undefined
      ? req.body.original_price === '' || req.body.original_price === null
        ? null
        : Number(req.body.original_price)
      : (existing.original_price as number | null);
  const condition = typeof req.body?.condition === 'string' ? req.body.condition.trim() : String(existing.condition);
  const location = typeof req.body?.location === 'string' ? req.body.location.trim() : String(existing.location);
  const contactInfo =
    req.body?.contact_info !== undefined
      ? String(req.body.contact_info).trim().slice(0, 160)
      : String(existing.contact_info || '');
  const status = typeof req.body?.status === 'string' ? req.body.status.trim() : String(existing.status);
  const rawImageUrls = Array.isArray(req.body?.image_urls) ? req.body.image_urls : null;
  const sanitizedGallery = rawImageUrls
    ? rawImageUrls
        .filter((u: unknown): u is string => typeof u === 'string')
        .map((u: string) => sanitizeImageUrl(u))
        .filter((u: string | null): u is string => Boolean(u))
        .slice(0, 8)
    : null;
  const imageUrl =
    typeof req.body?.image_url === 'string' && req.body.image_url.trim()
      ? sanitizeImageUrl(req.body.image_url)
      : sanitizedGallery && sanitizedGallery.length > 0
        ? sanitizedGallery[0]
        : String(existing.image_url);
  const imagesJson = sanitizedGallery
    ? JSON.stringify(sanitizedGallery)
    : String(existing.images_json || JSON.stringify([imageUrl]));

  if (title.length < 3 || title.length > 140 || description.length < 10 || !Number.isFinite(price) || price < 1 || !imageUrl) {
    res.status(400).json({ error: 'Invalid listing fields provided.' });
    return;
  }
  if (!['New', 'Like New', 'Excellent', 'Good', 'Fair', 'Needs Repair'].includes(condition)) {
    res.status(400).json({ error: 'Invalid condition.' });
    return;
  }
  if (!['available', 'reserved', 'sold'].includes(status) && req.user!.role !== 'admin') {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }

  db.prepare(
    `UPDATE products
     SET title = ?, description = ?, category_id = ?, price = ?, original_price = ?,
         condition = ?, location = ?, contact_info = ?, image_url = ?, images_json = ?, status = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(title, description, categoryId, price, originalPrice, condition, location, contactInfo, imageUrl, imagesJson, status, id);

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  res.json({ product: updated });
});

app.delete('/api/products/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id, seller_id FROM products WHERE id = ?').get(id) as { id: number; seller_id: number } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }
  if (existing.seller_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'You do not have permission to delete this listing.' });
    return;
  }
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  res.json({ deleted: true });
});

// ==================== WISHLIST ====================

app.get('/api/wishlist', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const items = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug, u.name as seller_name, w.created_at as saved_at
       FROM wishlist w
       JOIN products p ON w.product_id = p.id
       JOIN categories c ON p.category_id = c.id
       JOIN users u ON p.seller_id = u.id
       WHERE w.user_id = ? AND p.status != 'removed'
       ORDER BY w.created_at DESC`
    )
    .all(req.user!.id);
  res.json({ items });
});

app.post('/api/wishlist/toggle', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const productId = Number(req.body?.product_id);
  if (!Number.isInteger(productId) || !db.prepare("SELECT id FROM products WHERE id = ? AND status != 'removed'").get(productId)) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }
  const existing = db.prepare('SELECT id FROM wishlist WHERE user_id = ? AND product_id = ?').get(req.user!.id, productId) as { id: number } | undefined;
  if (existing) {
    db.prepare('DELETE FROM wishlist WHERE id = ?').run(existing.id);
    res.json({ wishlisted: false });
  } else {
    db.prepare('INSERT INTO wishlist (user_id, product_id) VALUES (?, ?)').run(req.user!.id, productId);
    res.json({ wishlisted: true });
  }
});

// ==================== ENQUIRIES (BUYER <-> SELLER) ====================

app.post('/api/enquiries', authenticateOptional, (req: AuthenticatedRequest, res: Response) => {
  const productId = Number(req.body?.product_id);
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const offerPrice = req.body?.offer_price !== undefined && req.body?.offer_price !== '' ? Number(req.body.offer_price) : null;
  const buyerName = req.user ? req.user.name : (typeof req.body?.buyer_name === 'string' ? req.body.buyer_name.trim() : '');
  const buyerEmail = req.user ? req.user.email : (typeof req.body?.buyer_email === 'string' ? req.body.buyer_email.trim().toLowerCase() : '');

  const product = db.prepare("SELECT id, seller_id, status FROM products WHERE id = ? AND status != 'removed'").get(productId) as
    | { id: number; seller_id: number; status: string }
    | undefined;

  if (!product) {
    res.status(404).json({ error: 'Product listing not found.' });
    return;
  }
  if (req.user && product.seller_id === req.user.id) {
    res.status(400).json({ error: 'You cannot send an enquiry on your own listing.' });
    return;
  }
  if (buyerName.length < 2 || !isValidEmail(buyerEmail)) {
    res.status(400).json({ error: 'Please provide your name and a valid email address.' });
    return;
  }
  if (message.length < 8 || message.length > 1200) {
    res.status(400).json({ error: 'Message must be between 8 and 1,200 characters.' });
    return;
  }
  if (offerPrice !== null && (!Number.isFinite(offerPrice) || offerPrice < 1)) {
    res.status(400).json({ error: 'Offer price must be a positive number.' });
    return;
  }

  const insert = db
    .prepare(
      `INSERT INTO enquiries (product_id, buyer_id, seller_id, buyer_name, buyer_email, message, offer_price)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(product.id, req.user?.id ?? null, product.seller_id, buyerName, buyerEmail, message, offerPrice);

  const created = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(Number(insert.lastInsertRowid));
  res.status(201).json({ enquiry: created });
});

app.get('/api/enquiries', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const received = db
    .prepare(
      `SELECT e.*, p.title as product_title, p.slug as product_slug, p.price as product_price, p.image_url as product_image
       FROM enquiries e
       JOIN products p ON e.product_id = p.id
       WHERE e.seller_id = ?
       ORDER BY e.created_at DESC`
    )
    .all(req.user!.id);

  const sent = db
    .prepare(
      `SELECT e.*, p.title as product_title, p.slug as product_slug, p.price as product_price, p.image_url as product_image,
              u.name as seller_name
       FROM enquiries e
       JOIN products p ON e.product_id = p.id
       JOIN users u ON e.seller_id = u.id
       WHERE e.buyer_id = ?
       ORDER BY e.created_at DESC`
    )
    .all(req.user!.id);

  res.json({ received, sent });
});

app.patch('/api/enquiries/:id/reply', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const reply = typeof req.body?.reply === 'string' ? req.body.reply.trim() : '';
  const status = typeof req.body?.status === 'string' ? req.body.status.trim() : 'replied';

  const existing = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id) as { id: number; seller_id: number } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }
  if (existing.seller_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Only the seller can reply to this enquiry.' });
    return;
  }
  if (!['open', 'replied', 'closed'].includes(status)) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }

  db.prepare("UPDATE enquiries SET seller_reply = ?, status = ?, updated_at = datetime('now') WHERE id = ?").run(
    reply.slice(0, 1200),
    status,
    id
  );
  const updated = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id);
  res.json({ enquiry: updated });
});

// ==================== REPORTS ====================

app.post('/api/reports', authenticateOptional, (req: AuthenticatedRequest, res: Response) => {
  const productId = Number(req.body?.product_id);
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
  if (!Number.isInteger(productId) || !db.prepare('SELECT id FROM products WHERE id = ?').get(productId)) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }
  if (reason.length < 6 || reason.length > 500) {
    res.status(400).json({ error: 'Please describe the issue (6–500 characters).' });
    return;
  }
  db.prepare('INSERT INTO reports (product_id, reporter_id, reason) VALUES (?, ?, ?)').run(
    productId,
    req.user?.id ?? null,
    reason
  );
  res.status(201).json({ reported: true });
});

// ==================== BLOG / JOURNAL ====================

app.get('/api/blog', (_req: Request, res: Response) => {
  const posts = db.prepare('SELECT * FROM blog_posts WHERE published = 1 ORDER BY created_at DESC, id DESC').all();
  res.json({ posts });
});

app.get('/api/blog/:slug', (req: Request, res: Response) => {
  const slug = String(req.params.slug || '').trim();
  const post = db.prepare('SELECT * FROM blog_posts WHERE slug = ? AND published = 1').get(slug);
  if (!post) {
    res.status(404).json({ error: 'Article not found.' });
    return;
  }
  res.json({ post });
});

// ==================== CONTACT & NEWSLETTER ====================

app.post('/api/contact', (req: Request, res: Response) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

  if (name.length < 2 || name.length > 80 || !isValidEmail(email) || subject.length < 3 || subject.length > 140 || message.length < 10 || message.length > 2000) {
    res.status(400).json({ error: 'Please complete all fields with valid details.' });
    return;
  }

  db.prepare('INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)').run(
    name,
    email,
    subject,
    message
  );
  res.status(201).json({ success: true });
});

app.post('/api/newsletter', (req: Request, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)').run(email);
  res.status(201).json({ subscribed: true });
});

// ==================== ADMIN ROUTES ====================

app.get('/api/admin/overview', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const counts = {
    users: (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c,
    activeUsers: (db.prepare("SELECT COUNT(*) as c FROM users WHERE status = 'active'").get() as { c: number }).c,
    products: (db.prepare("SELECT COUNT(*) as c FROM products WHERE status != 'removed'").get() as { c: number }).c,
    availableProducts: (db.prepare("SELECT COUNT(*) as c FROM products WHERE status = 'available'").get() as { c: number }).c,
    soldProducts: (db.prepare("SELECT COUNT(*) as c FROM products WHERE status = 'sold'").get() as { c: number }).c,
    enquiries: (db.prepare('SELECT COUNT(*) as c FROM enquiries').get() as { c: number }).c,
    pendingReports: (db.prepare("SELECT COUNT(*) as c FROM reports WHERE status = 'pending'").get() as { c: number }).c,
    unreadMessages: (db.prepare("SELECT COUNT(*) as c FROM contact_messages WHERE status = 'new'").get() as { c: number }).c,
    newsletterCount: (db.prepare('SELECT COUNT(*) as c FROM newsletter_subscribers').get() as { c: number }).c,
    totalInventoryValue: (db.prepare("SELECT COALESCE(SUM(price), 0) as total FROM products WHERE status = 'available'").get() as { total: number }).total,
  };

  const categoryBreakdown = db
    .prepare(
      `SELECT c.id, c.name, c.slug, COUNT(p.id) as count, COALESCE(SUM(p.price), 0) as value
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.status != 'removed'
       GROUP BY c.id
       ORDER BY count DESC`
    )
    .all();

  const users = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.location, u.status, u.created_at,
              (SELECT COUNT(*) FROM products p WHERE p.seller_id = u.id AND p.status != 'removed') as listing_count
       FROM users u ORDER BY u.created_at DESC`
    )
    .all();

  const products = db
    .prepare(
      `SELECT p.*, c.name as category_name, u.name as seller_name, u.email as seller_email
       FROM products p
       JOIN categories c ON p.category_id = c.id
       JOIN users u ON p.seller_id = u.id
       ORDER BY p.created_at DESC`
    )
    .all();

  const reports = db
    .prepare(
      `SELECT r.*, p.title as product_title, p.slug as product_slug, p.status as product_status
       FROM reports r
       JOIN products p ON r.product_id = p.id
       ORDER BY r.created_at DESC`
    )
    .all();

  const messages = db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC').all();
  const posts = db.prepare('SELECT * FROM blog_posts ORDER BY created_at DESC, id DESC').all();
  const categories = db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) as total_products
       FROM categories c ORDER BY c.name ASC`
    )
    .all();
  const settingsRows = db.prepare('SELECT key, value FROM site_settings').all() as Array<{ key: string; value: string }>;
  const settings: Record<string, string> = {};
  for (const r of settingsRows) settings[r.key] = r.value;

  res.json({ counts, categoryBreakdown, users, products, reports, messages, posts, categories, settings });
});

app.patch('/api/admin/users/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const status = typeof req.body?.status === 'string' ? req.body.status : undefined;
  const role = typeof req.body?.role === 'string' ? req.body.role : undefined;

  if (id === req.user!.id && (status === 'suspended' || role === 'user')) {
    res.status(400).json({ error: 'You cannot suspend or demote your own administrator account.' });
    return;
  }

  if (status && ['active', 'suspended'].includes(status)) {
    db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, id);
  }
  if (role && ['user', 'admin'].includes(role)) {
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
  }
  const updated = db.prepare('SELECT id, name, email, role, location, status, created_at FROM users WHERE id = ?').get(id);
  res.json({ user: updated });
});

app.patch('/api/admin/products/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const status = typeof req.body?.status === 'string' ? req.body.status : '';
  if (!['available', 'reserved', 'sold', 'removed'].includes(status)) {
    res.status(400).json({ error: 'Invalid listing status.' });
    return;
  }
  db.prepare("UPDATE products SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
  if (status === 'removed') {
    db.prepare("UPDATE reports SET status = 'resolved' WHERE product_id = ?").run(id);
  }
  res.json({ updated: true });
});

app.patch('/api/admin/reports/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const status = typeof req.body?.status === 'string' ? req.body.status : '';
  if (!['pending', 'resolved', 'dismissed'].includes(status)) {
    res.status(400).json({ error: 'Invalid report status.' });
    return;
  }
  db.prepare('UPDATE reports SET status = ? WHERE id = ?').run(status, id);
  res.json({ updated: true });
});

app.post('/api/admin/categories', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
  if (name.length < 2 || name.length > 60) {
    res.status(400).json({ error: 'Category name must be 2–60 characters.' });
    return;
  }
  const slug = ensureUniqueSlug('categories', name);
  const result = db.prepare('INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)').run(name, slug, description);
  const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ category });
});

app.delete('/api/admin/categories/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const inUse = db.prepare('SELECT COUNT(*) as c FROM products WHERE category_id = ?').get(id) as { c: number };
  if (inUse.c > 0) {
    res.status(400).json({ error: 'Cannot delete a category that still contains product listings.' });
    return;
  }
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  res.json({ deleted: true });
});

app.post('/api/admin/blog', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const excerpt = typeof req.body?.excerpt === 'string' ? req.body.excerpt.trim() : '';
  const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
  const category = typeof req.body?.category === 'string' ? req.body.category.trim() : 'Marketplace Guides';
  const readTime = typeof req.body?.read_time === 'string' ? req.body.read_time.trim() : '4 min read';
  const imageUrl = sanitizeImageUrl(typeof req.body?.image_url === 'string' ? req.body.image_url : '/src/assets/images/hero_resell_marketplace_1797141024166.jpg');
  const published = req.body?.published === false ? 0 : 1;

  if (title.length < 4 || excerpt.length < 10 || content.length < 30 || !imageUrl) {
    res.status(400).json({ error: 'Please complete title, excerpt, content, and valid image URL.' });
    return;
  }

  const slug = ensureUniqueSlug('blog_posts', title);
  const ins = db
    .prepare(
      `INSERT INTO blog_posts (title, slug, excerpt, content, category, author_name, read_time, image_url, published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(title, slug, excerpt, content, category, req.user!.name, readTime, imageUrl, published);

  const post = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(Number(ins.lastInsertRowid));
  res.status(201).json({ post });
});

app.patch('/api/admin/blog/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }
  const published = req.body?.published !== undefined ? (req.body.published ? 1 : 0) : Number(existing.published);
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : String(existing.title);
  const excerpt = typeof req.body?.excerpt === 'string' ? req.body.excerpt.trim() : String(existing.excerpt);
  const content = typeof req.body?.content === 'string' ? req.body.content.trim() : String(existing.content);
  db.prepare('UPDATE blog_posts SET title = ?, excerpt = ?, content = ?, published = ? WHERE id = ?').run(
    title,
    excerpt,
    content,
    published,
    id
  );
  res.json({ post: db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(id) });
});

app.delete('/api/admin/blog/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  db.prepare('DELETE FROM blog_posts WHERE id = ?').run(Number(req.params.id));
  res.json({ deleted: true });
});

app.patch('/api/admin/messages/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const status = typeof req.body?.status === 'string' ? req.body.status : 'resolved';
  if (!['new', 'read', 'resolved'].includes(status)) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').run(status, Number(req.params.id));
  res.json({ updated: true });
});

app.put('/api/admin/settings', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const allowedKeys = ['site_name', 'support_email', 'commission_rate', 'announcement', 'allow_registrations'];
  const stmt = db.prepare(
    "INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')"
  );
  for (const key of allowedKeys) {
    if (req.body?.[key] !== undefined) {
      stmt.run(key, String(req.body[key]).trim().slice(0, 300));
    }
  }
  res.json({ saved: true });
});

// ==================== VITE / STATIC SERVING ====================

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ReSell server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
