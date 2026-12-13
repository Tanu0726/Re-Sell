import { db } from './db.ts';

export function seedDatabase(): void {
  const existingSettings = db.prepare('SELECT COUNT(*) as count FROM site_settings').get() as { count: number };
  if (existingSettings.count === 0) {
    const insertSetting = db.prepare('INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)');
    insertSetting.run('site_name', 'ReSell');
    insertSetting.run('support_email', 'support@resell.in');
    insertSetting.run('commission_rate', '0');
    insertSetting.run('announcement', 'Zero listing fees across India — buy & sell verified second-hand laptops, phones, furniture & books.');
    insertSetting.run('allow_registrations', 'true');
  }

  const existingCategories = db.prepare('SELECT COUNT(*) as count FROM categories').get() as { count: number };
  if (existingCategories.count === 0) {
    const insertCat = db.prepare(
      'INSERT INTO categories (name, slug, description, icon) VALUES (?, ?, ?, ?)'
    );
    insertCat.run('Laptops & Computers', 'laptops', 'Pre-owned MacBooks, ThinkPads, workstations, and desktop accessories.', 'Laptop');
    insertCat.run('Cameras & Optics', 'cameras', 'Mirrorless bodies, prime lenses, and studio photography gear.', 'Camera');
    insertCat.run('Furniture & Workspace', 'furniture', 'Teak and walnut study chairs, ergonomic seating, and solid wood desks.', 'Armchair');
    insertCat.run('Audio & Electronics', 'audio', 'Studio headphones, DACs, speakers, and portable audio equipment.', 'Headphones');
    insertCat.run('Books & Textbooks', 'books', 'Design monographs, engineering handbooks, and competitive exam textbooks.', 'BookOpen');
    insertCat.run('Mobile & Tablets', 'mobile', 'Unlocked 5G smartphones, e-readers, and certified pre-owned tablets.', 'Smartphone');
  }

  const seedApplied = db.prepare("SELECT value FROM site_settings WHERE key = 'indian_seed_v1'").get() as { value: string } | undefined;

  if (!seedApplied) {
    // Cleanly upgrade legacy showcase-only rows (never touch real user-registered accounts with password_hash != '')
    db.prepare(
      `DELETE FROM products WHERE seller_id IN (SELECT id FROM users WHERE password_hash = '')`
    ).run();
    db.prepare(`DELETE FROM users WHERE password_hash = ''`).run();
    db.prepare(`DELETE FROM blog_posts`).run();

    db.prepare(
      `INSERT INTO site_settings (key, value, updated_at) VALUES ('support_email', 'support@resell.in', datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    ).run();
    db.prepare(
      `INSERT INTO site_settings (key, value, updated_at) VALUES ('announcement', 'Zero listing fees across India — buy & sell verified second-hand laptops, phones, furniture & books.', datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    ).run();

    // Seed 6 Indian community showcase sellers (login disabled until registered)
    const insertSeller = db.prepare(
      'INSERT INTO users (name, email, password_hash, role, phone, location, bio, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    const s1 = Number(
      insertSeller.run(
        'Aarav Sharma',
        'aarav.sharma@resell.in',
        '',
        'user',
        '+91 98450 11234',
        'Indiranagar, Bengaluru',
        'Product designer upgrading studio laptops and design library volumes.',
        'active'
      ).lastInsertRowid
    );
    const s2 = Number(
      insertSeller.run(
        'Ananya Iyer',
        'ananya.iyer@resell.in',
        '',
        'user',
        '+91 98201 44521',
        'Bandra West, Mumbai',
        'Commercial photographer selling lightly used mirrorless kits and prime optics.',
        'active'
      ).lastInsertRowid
    );
    const s3 = Number(
      insertSeller.run(
        'Rohan Kulkarni',
        'rohan.kulkarni@resell.in',
        '',
        'user',
        '+91 97650 88310',
        'Koregaon Park, Pune',
        'Architect curating solid teak and walnut workspace furniture.',
        'active'
      ).lastInsertRowid
    );
    const s4 = Number(
      insertSeller.run(
        'Meera Nair',
        'meera.nair@resell.in',
        '',
        'user',
        '+91 98490 77219',
        'Jubilee Hills, Hyderabad',
        'Audio engineer and hardware hobbyist offering studio headphones and tablets.',
        'active'
      ).lastInsertRowid
    );
    const s5 = Number(
      insertSeller.run(
        'Siddharth Verma',
        'siddharth.verma@resell.in',
        '',
        'user',
        '+91 98111 63402',
        'Hauz Khas, New Delhi',
        'Mechanical engineering postgrad selling unmarked hardcover technical books.',
        'active'
      ).lastInsertRowid
    );
    const s6 = Number(
      insertSeller.run(
        'Karthik Subramanian',
        'karthik.s@resell.in',
        '',
        'user',
        '+91 98401 51908',
        'Adyar, Chennai',
        'Software developer listing unlocked smartphones and university study guides.',
        'active'
      ).lastInsertRowid
    );

    const categories = db.prepare('SELECT id, slug FROM categories').all() as Array<{ id: number; slug: string }>;
    const catMap = new Map(categories.map((c) => [c.slug, c.id]));

    const insertProd = db.prepare(
      `INSERT OR IGNORE INTO products
      (seller_id, category_id, title, slug, description, price, original_price, condition, location, image_url, status, views)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    insertProd.run(
      s1,
      catMap.get('laptops')!,
      '14-inch Aluminum Ultrabook Pro M2 (16GB / 512GB SSD)',
      '14-inch-aluminum-ultrabook-pro-m2',
      'Single-owner 14-inch workstation laptop kept in a padded sleeve since day one in Indiranagar. Battery health sits at 94% with only 64 charge cycles. Spotless display, Indian 67W USB-C MagSafe adapter and original bill included.',
      92500,
      199900,
      'Like New',
      'Indiranagar, Bengaluru',
      '/src/assets/images/product_laptop_macbook_1797141020472.jpg',
      'available',
      312
    );

    insertProd.run(
      s2,
      catMap.get('cameras')!,
      'Fujifilm X-T5 Mirrorless Body + 35mm f/1.4 Prime Lens',
      'fujifilm-x-t5-mirrorless-35mm-kit',
      'Classic silver-and-black APS-C mirrorless kit with crisp tactile dials and fast 35mm f/1.4 prime lens. Shutter count under 4,100 actuations. Zero haze or fungus—stored in a dry cabinet in Bandra. Includes dual charger and leather strap.',
      112000,
      169990,
      'Excellent',
      'Bandra West, Mumbai',
      '/src/assets/images/product_camera_mirrorless_1797141020411.jpg',
      'available',
      284
    );

    insertProd.run(
      s3,
      catMap.get('furniture')!,
      'Mid-Century Solid Teak & Full-Grain Leather Chair',
      'mid-century-solid-teak-leather-chair',
      'Handcrafted solid teakwood frame with supple matte black leather cushions. Zero structural wobble, warm grain finish suited for a study or reading corner. Available for local pickup in Pune or packed courier across Maharashtra.',
      18500,
      38000,
      'Excellent',
      'Koregaon Park, Pune',
      '/src/assets/images/product_chair_ergonomic_1797141020300.jpg',
      'available',
      196
    );

    insertProd.run(
      s4,
      catMap.get('audio')!,
      'Studio Pro Matte Graphite Reference Headphones',
      'studio-pro-graphite-reference-headphones',
      'Closed-back studio monitoring headphones with memory foam pads and detachable braided OFC cable. Neutral acoustic curve ideal for mixing, podcasts, and focused work. Hard travel case included.',
      12400,
      24990,
      'Like New',
      'Jubilee Hills, Hyderabad',
      '/src/assets/images/product_headphones_studio_1797141021637.jpg',
      'available',
      165
    );

    insertProd.run(
      s5,
      catMap.get('books')!,
      'Design & Mechanical Engineering Hardcover Bundle (3 Vols)',
      'design-engineering-hardcover-trio',
      'Clean, unmarked hardcover editions of Grid Systems, Shigley Mechanical Engineering Design, and Product Design. Crisp bindings, zero highlighting, includes brushed stainless bookmark.',
      2850,
      6400,
      'Like New',
      'Hauz Khas, New Delhi',
      '/src/assets/images/product_books_collectible_1797141023498.jpg',
      'available',
      142
    );

    insertProd.run(
      s1,
      catMap.get('laptops')!,
      'Developer Edition 15-inch Matte Laptop (32GB RAM / 1TB)',
      'developer-edition-15-inch-32gb-laptop',
      'High-memory developer workstation with 32GB DDR5 RAM, 1TB NVMe SSD, and anti-glare IPS screen. Light scuff on bottom base; keyboard and battery perform effortlessly. Ideal for coding and ML coursework.',
      54000,
      128000,
      'Good',
      'Koramangala, Bengaluru',
      '/src/assets/images/product_laptop_macbook_1797141020472.jpg',
      'available',
      221
    );

    insertProd.run(
      s6,
      catMap.get('mobile')!,
      'Flagship Unlocked 5G Smartphone (256GB, Titanium Gray)',
      'flagship-unlocked-5g-256gb-titanium',
      'Indian retail unit with original box, tempered glass applied since day 1, and 96% battery health. Works across all Jio and Airtel 5G bands. Available for in-person verification in Adyar, Chennai.',
      58500,
      109900,
      'Like New',
      'Adyar, Chennai',
      '/src/assets/images/product_camera_mirrorless_1797141020411.jpg',
      'available',
      268
    );

    insertProd.run(
      s2,
      catMap.get('cameras')!,
      '35mm F/1.4 Fast Aperture Prime Lens (Mint Optics)',
      '35mm-f14-fast-aperture-prime-lens',
      'Razor-sharp prime lens with metal hood and front/rear caps. Smooth manual focus ring, completely oil-free aperture blades, and clean optical elements.',
      31500,
      52990,
      'Excellent',
      'Powai, Mumbai',
      '/src/assets/images/product_camera_mirrorless_1797141020411.jpg',
      'available',
      154
    );

    insertProd.run(
      s3,
      catMap.get('furniture')!,
      'Minimalist Walnut Reading & Home Office Armchair',
      'minimalist-walnut-home-office-chair',
      'Sculpted walnut reading and desk chair kept in a smoke-free architectural home studio for 14 months. Comfortable upright lumbar angle for long desk sessions.',
      14200,
      29500,
      'Good',
      'Whitefield, Bengaluru',
      '/src/assets/images/product_chair_ergonomic_1797141020300.jpg',
      'reserved',
      118
    );

    insertProd.run(
      s4,
      catMap.get('audio')!,
      'Wired Studio Monitor Headphones + Braided 3.5mm Cable',
      'wired-studio-monitor-headphones-cable',
      'Fresh replacement velour pads installed last month. Clean mid-range clarity and sturdy aluminum yokes. Great value for home recording setups.',
      9800,
      19990,
      'Good',
      'Kothrud, Pune',
      '/src/assets/images/product_headphones_studio_1797141021637.jpg',
      'available',
      98
    );

    insertProd.run(
      s5,
      catMap.get('books')!,
      'Architectural & Mechanical Systems Reference Pair',
      'architectural-mechanical-reference-pair',
      'Two thick studio reference volumes kept on an enclosed bookshelf in South Delhi. Crisp pages and tight spines—ideal for B.Tech / B.Des students.',
      1950,
      4500,
      'Excellent',
      'Anna Nagar, Chennai',
      '/src/assets/images/product_books_collectible_1797141023498.jpg',
      'available',
      89
    );

    insertProd.run(
      s4,
      catMap.get('mobile')!,
      'Pro Tablet 11-inch Wi-Fi + Cellular (256GB) with Stylus',
      'pro-tablet-11-inch-256gb-stylus',
      'Crisp 120Hz laminated display with matte paper-feel protector and magnetic stylus included. Used lightly for digital sketching and PDF annotations.',
      41000,
      79900,
      'Excellent',
      'Banjara Hills, Hyderabad',
      '/src/assets/images/product_laptop_macbook_1797141020472.jpg',
      'available',
      177
    );

    // Seed Indian Journal articles
    const insertPost = db.prepare(
      `INSERT INTO blog_posts (title, slug, excerpt, content, category, author_name, read_time, image_url, published)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
    );

    insertPost.run(
      'How to Inspect a Used Laptop Battery and Display Before Buying in India',
      'inspect-used-laptop-battery-display',
      'A practical 10-minute checklist covering battery cycle counts, Indian GST invoice checks, USB-C ports, and screen uniformity.',
      `Buying a pre-owned laptop in cities like Bengaluru, Mumbai, or Delhi can cut hardware costs by 40% to 55% compared to showroom prices. Here is how to inspect a unit confidently before paying.\n\n1. Verify Battery Health & Original GST Bill\nAsk the seller for a screenshot of system battery cycle count and confirm the serial number matches the original purchase invoice.\n\n2. Test Every Port and Keyboard Key\nBring a small USB-C drive and earphones to verify every Thunderbolt, HDMI, and audio port. Type a quick paragraph to confirm responsive key travel.\n\n3. Check Display Uniformity\nOpen a plain white and dark gray background at full brightness to rule out bright spots, backlight bleed, or dead pixels.\n\n4. Confirm Cloud & Firmware Locks Are Cleared\nEnsure the laptop is signed out of all Apple ID / Microsoft / MDM profiles before completing the handoff.`,
      'Buying Guides',
      'Aarav Sharma',
      '5 min read',
      '/src/assets/images/product_laptop_macbook_1797141020472.jpg'
    );

    insertPost.run(
      'Why Refurbished Studio Audio Gear Saves ₹10,000+ Without Compromise',
      'refurbished-studio-audio-gear-value',
      'Unlike fast-churning smartphones, studio headphones and monitors age gracefully when earpads and cables are replaced.',
      `Acoustic drivers evolve far slower than mobile processors. A well-built pair of studio headphones purchased for ₹25,000 three years ago delivers the exact same clarity today.\n\nModular parts like earpads and detachable cables are inexpensive to refresh. When browsing second-hand audio on ReSell, check headband stitching, swivel hinges, and original braided cables.\n\nBuying directly from studio owners lets Indian creators save ₹10,000 to ₹15,000 off retail while keeping durable gear in circulation.`,
      'Audio & Tech',
      'Meera Nair',
      '4 min read',
      '/src/assets/images/product_headphones_studio_1797141021637.jpg'
    );

    insertPost.run(
      'Photographing and Pricing Solid Wood Furniture for Faster Local Sales',
      'photographing-pricing-pre-owned-furniture',
      'Natural daylight photos, exact measurements, and 45–55% retail pricing help teak and walnut pieces sell in days.',
      `Solid teak and walnut chairs hold remarkable resale value across Pune, Bengaluru, and Hyderabad because quality timber far outlasts engineered particle board.\n\nShoot in Natural Daylight\nPlace the chair or desk near a bright window against a clean wall rather than using flash.\n\nInclude Exact Dimensions\nMention width, depth, and seat height in centimeters or inches so buyers can verify doorway and desk clearance immediately.\n\nPrice Around 45–55% of Retail\nHonest condition notes and fair INR pricing bring serious enquiries within 48 hours.`,
      'Seller Tips',
      'Rohan Kulkarni',
      '6 min read',
      '/src/assets/images/product_chair_ergonomic_1797141020300.jpg'
    );

    insertPost.run(
      'The Circular Desk: Building a Complete Home Studio Under ₹95,000',
      'circular-desk-home-studio-under-95000',
      'Combining pre-owned workstations, solid teak seating, and studio headphones gives you flagship hardware at half the cost.',
      `Setting up a full work-from-home studio with brand-new retail hardware easily crosses ₹2,20,000. On ReSell, buyers regularly assemble an aluminum ultrabook, solid wood chair, studio headphones, and reference books for under ₹95,000.\n\nStart with Durable Materials\nSolid hardwood furniture and aluminum laptops remain dependable for years when maintained carefully.\n\nBuy Local, Inspect First\nUsing city filters and direct seller enquiries makes local verification straightforward and transparent.`,
      'Sustainability',
      'Ananya Iyer',
      '5 min read',
      '/src/assets/images/hero_resell_marketplace_1797141024166.jpg'
    );

    // Seed a couple of sample buyer enquiries & contact messages if empty so Admin & Activity stats feel populated
    const enqCount = (db.prepare('SELECT COUNT(*) as c FROM enquiries').get() as { c: number }).c;
    if (enqCount === 0) {
      const firstProd = db.prepare("SELECT id, seller_id FROM products WHERE slug = '14-inch-aluminum-ultrabook-pro-m2'").get() as { id: number; seller_id: number } | undefined;
      const secondProd = db.prepare("SELECT id, seller_id FROM products WHERE slug = 'fujifilm-x-t5-mirrorless-35mm-kit'").get() as { id: number; seller_id: number } | undefined;
      if (firstProd) {
        db.prepare(
          `INSERT INTO enquiries (product_id, buyer_id, seller_id, buyer_name, buyer_email, message, offer_price, status, seller_reply)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'replied', ?)`
        ).run(
          firstProd.id,
          s6,
          firstProd.seller_id,
          'Karthik Subramanian',
          'karthik.s@resell.in',
          'Hi Aarav, is the original Apple/retail invoice available and can we inspect it near Indiranagar Metro tomorrow?',
          89000,
          'Yes, original GST bill and box are both available. Happy to meet at 5 PM tomorrow.'
        );
      }
      if (secondProd) {
        db.prepare(
          `INSERT INTO enquiries (product_id, buyer_id, seller_id, buyer_name, buyer_email, message, offer_price, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'open')`
        ).run(
          secondProd.id,
          s3,
          secondProd.seller_id,
          'Rohan Kulkarni',
          'rohan.kulkarni@resell.in',
          'Would you consider ₹1,06,000 for the body and 35mm lens together if I pick up in Bandra this weekend?',
          106000
        );
      }
    }

    const msgCount = (db.prepare('SELECT COUNT(*) as c FROM contact_messages').get() as { c: number }).c;
    if (msgCount === 0) {
      db.prepare(
        `INSERT INTO contact_messages (name, email, subject, message, status)
         VALUES (?, ?, ?, ?, 'new')`
      ).run(
        'Vikramaditya Rao',
        'vikram.rao@example.in',
        'Campus Studio Verification Inquiry',
        'Hello team, our design institute in Pune would like to list 12 gently used monitors and reference textbooks under Studio Verified.'
      );
    }

    const subCount = (db.prepare('SELECT COUNT(*) as c FROM newsletter_subscribers').get() as { c: number }).c;
    if (subCount === 0) {
      db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)').run('priya.desai@example.in');
      db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)').run('arjun.menon@example.in');
    }

    db.prepare(
      `INSERT INTO site_settings (key, value, updated_at) VALUES ('indian_seed_v1', 'true', datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    ).run();
  }

  // Additive seed: named customer profiles (Tanu, Yashika, Vandana, Vanshika, Tripti) + requested Sell form categories
  const customerSeed = db.prepare("SELECT value FROM site_settings WHERE key = 'customer_seed_v1'").get() as { value: string } | undefined;
  if (!customerSeed) {
    const insertCatIgnore = db.prepare(
      'INSERT OR IGNORE INTO categories (name, slug, description, icon) VALUES (?, ?, ?, ?)'
    );
    insertCatIgnore.run('Furniture', 'furniture-home', 'Sofas, study tables, wardrobes, and solid wood home furniture.', 'Armchair');
    insertCatIgnore.run('Electronics', 'electronics', 'Laptops, TVs, cameras, headphones, and personal gadgets.', 'Laptop');
    insertCatIgnore.run('Books', 'books-general', 'Novels, academic textbooks, entrance guides, and reference sets.', 'BookOpen');
    insertCatIgnore.run('Clothing', 'clothing', 'Ethnic wear, jackets, footwear, and gently worn designer apparel.', 'Shirt');
    insertCatIgnore.run('Vehicles', 'vehicles', 'Scooters, bicycles, motorcycles, and commuter two-wheelers.', 'Car');
    insertCatIgnore.run('Home Appliances', 'home-appliances', 'Microwave ovens, air purifiers, coffee makers, and washing machines.', 'Refrigerator');
    insertCatIgnore.run('Other', 'other', 'Sports gear, musical instruments, luggage, and everyday essentials.', 'Package');

    const insertCustomer = db.prepare(
      `INSERT OR IGNORE INTO users (name, email, password_hash, role, phone, location, bio, status)
       VALUES (?, ?, '', 'user', ?, ?, ?, 'active')`
    );
    insertCustomer.run('Tanu', 'tanu@resell.in', '+91 98102 45120', 'Bengaluru, Karnataka', 'Buyer & seller upgrading workspace electronics and studio gear.');
    insertCustomer.run('Yashika', 'yashika@resell.in', '+91 98204 77115', 'Mumbai, Maharashtra', 'Curating pre-owned home decor, books, and clothing.');
    insertCustomer.run('Vandana', 'vandana@resell.in', '+91 98114 33290', 'New Delhi, Delhi', 'Listing gently used home appliances and study furniture.');
    insertCustomer.run('Vanshika', 'vanshika@resell.in', '+91 97654 19820', 'Pune, Maharashtra', 'Selling cameras, accessories, and engineering textbooks.');
    insertCustomer.run('Tripti', 'tripti@resell.in', '+91 98492 60411', 'Hyderabad, Telangana', 'Community member buying & selling everyday essentials.');

    const tanuRow = db.prepare("SELECT id FROM users WHERE email = 'tanu@resell.in'").get() as { id: number } | undefined;
    const yashikaRow = db.prepare("SELECT id FROM users WHERE email = 'yashika@resell.in'").get() as { id: number } | undefined;
    const electronicsCat = db.prepare("SELECT id FROM categories WHERE slug = 'electronics'").get() as { id: number } | undefined;
    const furnitureCat = db.prepare("SELECT id FROM categories WHERE slug = 'furniture-home'").get() as { id: number } | undefined;

    if (tanuRow && electronicsCat) {
      db.prepare(
        `INSERT OR IGNORE INTO products
        (seller_id, category_id, title, slug, description, price, original_price, condition, location, contact_info, image_url, images_json, status, views)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', 64)`
      ).run(
        tanuRow.id,
        electronicsCat.id,
        'Ultrabook 14-inch Work Laptop (16GB RAM, Original Box)',
        'tanu-ultrabook-14-inch-work-laptop',
        'Carefully used by Tanu in Bengaluru for design work. Includes original charger, box, and sleeve. Zero scratches on screen.',
        68500,
        118000,
        'Like New',
        'Koramangala, Bengaluru',
        'Phone / WhatsApp: +91 98102 45120',
        '/src/assets/images/product_laptop_macbook_1797141020472.jpg',
        JSON.stringify([
          '/src/assets/images/product_laptop_macbook_1797141020472.jpg',
          '/src/assets/images/hero_resell_marketplace_1797141024166.jpg',
        ])
      );
    }

    if (yashikaRow && furnitureCat) {
      db.prepare(
        `INSERT OR IGNORE INTO products
        (seller_id, category_id, title, slug, description, price, original_price, condition, location, contact_info, image_url, images_json, status, views)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', 48)`
      ).run(
        yashikaRow.id,
        furnitureCat.id,
        'Solid Teak & Leather Accent Study Chair',
        'yashika-solid-teak-leather-study-chair',
        'Comfortable reading and work chair in Mumbai. Clean leather cushion and sturdy solid wood legs.',
        15500,
        31000,
        'Good',
        'Andheri West, Mumbai',
        'Call / Message: +91 98204 77115',
        '/src/assets/images/product_chair_ergonomic_1797141020300.jpg',
        JSON.stringify(['/src/assets/images/product_chair_ergonomic_1797141020300.jpg'])
      );
    }

    db.prepare(
      `INSERT INTO site_settings (key, value, updated_at) VALUES ('customer_seed_v1', 'true', datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    ).run();
  }
}
