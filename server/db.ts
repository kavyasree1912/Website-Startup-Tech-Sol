import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';

const isServerless = Boolean(
  process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.LAMBDA_TASK_ROOT ||
    process.env.NETLIFY ||
    process.env.VERCEL
);

const bundledDataDir = path.resolve(process.cwd(), 'data');
const dataDir = isServerless ? path.join('/tmp', 'startuptech-data') : bundledDataDir;

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'startuptech.sqlite');
if (isServerless && !fs.existsSync(dbPath)) {
  const bundledDbPath = path.join(bundledDataDir, 'startuptech.sqlite');
  if (fs.existsSync(bundledDbPath)) {
    try {
      fs.copyFileSync(bundledDbPath, dbPath);
    } catch {
      // Fallback to fresh SQLite database initialization in /tmp
    }
  }
}

export const db = new Database(dbPath);

// Enable WAL mode for high concurrency
db.pragma('journal_mode = WAL');

export function initDatabase() {
  // 1. Admin users
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      name TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 2. Services
  db.exec(`
    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      tagline TEXT,
      description TEXT NOT NULL,
      detailed_content TEXT NOT NULL,
      icon_name TEXT NOT NULL,
      image_url TEXT,
      features_json TEXT,
      deliverables_json TEXT,
      display_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 3. Projects
  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      client_name TEXT,
      year TEXT,
      summary TEXT NOT NULL,
      challenge TEXT NOT NULL,
      solution TEXT NOT NULL,
      results TEXT NOT NULL,
      tech_stack_json TEXT NOT NULL,
      image_url TEXT NOT NULL,
      live_url TEXT,
      is_featured INTEGER DEFAULT 0,
      display_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 4. Blog Posts
  db.exec(`
    CREATE TABLE IF NOT EXISTS blog_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      content TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL,
      category TEXT NOT NULL,
      reading_time TEXT NOT NULL,
      published_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      is_published INTEGER DEFAULT 1,
      tags_json TEXT,
      image_url TEXT
    );
  `);

  // 5. Jobs & Careers
  db.exec(`
    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      department TEXT NOT NULL,
      location TEXT NOT NULL,
      job_type TEXT NOT NULL,
      experience_level TEXT NOT NULL,
      salary_range TEXT,
      description TEXT NOT NULL,
      requirements_json TEXT NOT NULL,
      responsibilities_json TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 6. Job Applications
  db.exec(`
    CREATE TABLE IF NOT EXISTS job_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id INTEGER,
      job_title TEXT NOT NULL,
      applicant_name TEXT NOT NULL,
      applicant_email TEXT NOT NULL,
      applicant_phone TEXT NOT NULL,
      linkedin_url TEXT,
      portfolio_url TEXT,
      resume_note TEXT,
      resume_file_name TEXT,
      resume_file_data TEXT,
      resume_file_size TEXT,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  try {
    db.exec(`ALTER TABLE job_applications ADD COLUMN resume_file_name TEXT;`);
  } catch (e) {}
  try {
    db.exec(`ALTER TABLE job_applications ADD COLUMN resume_file_data TEXT;`);
  } catch (e) {}
  try {
    db.exec(`ALTER TABLE job_applications ADD COLUMN resume_file_size TEXT;`);
  } catch (e) {}

  // 7. Enquiries (Contact, Service & Project)
  db.exec(`
    CREATE TABLE IF NOT EXISTS enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL DEFAULT 'contact', -- 'contact', 'service', 'project'
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      service_requested TEXT,
      budget_range TEXT,
      timeline TEXT,
      message TEXT NOT NULL,
      status TEXT DEFAULT 'new', -- 'new', 'contacted', 'in_progress', 'resolved'
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 8. Newsletter subscribers
  db.exec(`
    CREATE TABLE IF NOT EXISTS newsletter (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      subscribed_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 9. Client Reviews & Testimonials
  db.exec(`
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      rating INTEGER DEFAULT 5,
      is_approved INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 10. Site Settings (e.g. Google Review URL)
  db.exec(`
    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 11. Email Outbox & Delivery Logs
  db.exec(`
    CREATE TABLE IF NOT EXISTS email_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipient TEXT NOT NULL,
      from_email TEXT NOT NULL,
      subject TEXT NOT NULL,
      type TEXT NOT NULL,
      body_text TEXT,
      body_html TEXT,
      status TEXT DEFAULT 'sent',
      error_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  seedDefaultData();
}

function seedDefaultData() {
  // Check if admin exists
  const adminCount = db.prepare('SELECT count(*) as count FROM users').get() as { count: number };
  if (adminCount.count === 0) {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync('Admin@STS2026!', salt);
    db.prepare(`
      INSERT INTO users (email, password_hash, role, name)
      VALUES (?, ?, ?, ?)
    `).run('admin@startuptechsolutions.in', hash, 'admin', 'Startup Tech Admin');
  }

  // Seed or update Google Review URL to the user requested URL
  db.prepare(`
    INSERT INTO site_settings (key, value, updated_at)
    VALUES ('google_review_url', 'https://share.google/CVuKDIQy2w9mLWps3', CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET value = 'https://share.google/CVuKDIQy2w9mLWps3', updated_at = CURRENT_TIMESTAMP
  `).run();

  // Seed Services (Use ON CONFLICT DO UPDATE so existing databases automatically update)
  const insertService = db.prepare(`
    INSERT INTO services (slug, title, tagline, description, detailed_content, icon_name, image_url, features_json, deliverables_json, display_order)
    VALUES (@slug, @title, @tagline, @description, @detailed_content, @icon_name, @image_url, @features_json, @deliverables_json, @display_order)
    ON CONFLICT(slug) DO UPDATE SET
      title = excluded.title,
      tagline = excluded.tagline,
      description = excluded.description,
      detailed_content = excluded.detailed_content,
      icon_name = excluded.icon_name,
      image_url = excluded.image_url,
      features_json = excluded.features_json,
      deliverables_json = excluded.deliverables_json,
      display_order = excluded.display_order
  `);

  const seedServices = [
      {
        slug: 'web-development',
        title: 'Full-Stack Web Development',
        tagline: 'High-Performance, Scalable & Conversion-Engineered Platforms',
        description: 'Bespoke web applications, high-converting portals, and enterprise websites engineered for sub-second load times, superior SEO, and flawless responsiveness across all devices.',
        detailed_content: 'At Startup Tech Solutions, our web engineering goes far beyond static brochure sites. We architect bespoke web ecosystems tailored for mission-critical operations. Utilizing cutting-edge stacks including React, TypeScript, Next.js, Node.js, and high-performance databases, our systems are optimized for organic search rankings, strict security standards, and high user engagement.',
        icon_name: 'Globe',
        image_url: '/portfolio-enterprise-web.png',
        features_json: JSON.stringify([
          'Architected for sub-second Google Core Web Vitals',
          'Responsive design engineered for all viewport dimensions',
          'Microservice and headless CMS integrations',
          'Automated CI/CD pipelines with zero-downtime deployment',
          'Robust REST & GraphQL API integrations with secure authentication',
          'Enterprise SEO architecture with Schema.org JSON-LD structured data'
        ]),
        deliverables_json: JSON.stringify([
          'Full production deployment on Cloud infrastructure',
          'Fully documented codebase and architecture blueprints',
          'Content management integration (CMS) for real-time updates',
          'Analytics, conversion tracking, and performance telemetry',
          '30-day post-launch warranty and continuous maintenance roadmap'
        ]),
        display_order: 1
      },
      {
        slug: 'mobile-apps',
        title: 'Mobile App Development',
        tagline: 'Native & Cross-Platform Experiences for iOS & Android',
        description: 'End-to-end mobile development using Flutter and React Native. Fluid animations, offline capability, biometrics, and verified App Store / Play Store compliance.',
        detailed_content: 'We craft high-retention mobile applications that deliver smooth 60fps performance and intuitive user experiences. From initial wireframing to App Store and Google Play publication, our mobile engineering team builds responsive, offline-ready apps equipped with push notification engines, secure payment SDKs, and hardware acceleration.',
        icon_name: 'Smartphone',
        image_url: '/portfolio-mobile-app.png',
        features_json: JSON.stringify([
          'Single-codebase cross-platform efficiency with Flutter and React Native',
          'Native hardware integration (Camera, GPS, Biometrics, Bluetooth)',
          'Offline-first architecture with background sync',
          'Push notifications and retention trigger funnels',
          'Complete App Store (iOS) and Play Store (Android) compliance and release management'
        ]),
        deliverables_json: JSON.stringify([
          'Signed iOS IPA and Android APK/AAB release packages',
          'Published listings on Apple App Store & Google Play Console',
          'Interactive Figma UI/UX design prototype & design tokens',
          'Scalable backend API integration and push notification server setup'
        ]),
        display_order: 2
      },
      {
        slug: 'erp-systems',
        title: 'ERP & Custom Enterprise Systems',
        tagline: 'Tailored Automation, Workflow Efficiency & Cost Reduction',
        description: 'Comprehensive ERP platforms tailored to unique business processes. Multi-department workflows, inventory tracking, financial auditing, and proven 40% reduction in operating costs.',
        detailed_content: 'Off-the-shelf software often forces businesses into rigid workflows. Our custom Enterprise Resource Planning (ERP) systems are built around your exact operational processes. We unite customer relationships, billing, supply chain, automated invoicing, payroll, and departmental reporting into a unified, secure dashboard.',
        icon_name: 'Database',
        image_url: '/portfolio-erp-system.png',
        features_json: JSON.stringify([
          'Custom modular architecture (Inventory, CRM, HR, Accounting, Analytics)',
          'Role-based granular access control (RBAC) with audit logging',
          'Automated multi-currency billing, GST & tax calculations',
          'Real-time inventory sync across multiple warehouse locations',
          'Automated email/SMS notification triggers for critical events'
        ]),
        deliverables_json: JSON.stringify([
          'Custom enterprise software tailored to your company workflow',
          'Data migration assistance from legacy spreadsheets or old systems',
          'Staff training sessions and comprehensive administrator documentation',
          'Dedicated SLA support and incremental feature expansion roadmap'
        ]),
        display_order: 3
      },
      {
        slug: 'ai-solutions',
        title: 'AI Solutions & Machine Learning',
        tagline: 'Intelligent Automations, Custom LLMs & Predictive Analytics',
        description: 'Transform operations with customized generative AI, contextual chatbots, document intelligence, and predictive models that drive engagement and automate repetitive tasks.',
        detailed_content: 'We empower modern enterprises with real, measurable artificial intelligence. Whether building custom customer support agents trained on proprietary enterprise knowledge bases, computer vision pipelines, or automated document extraction engines, we deliver safe, reliable, and ROI-positive AI capabilities.',
        icon_name: 'Cpu',
        image_url: '/portfolio-ai-solutions.png',
        features_json: JSON.stringify([
          'Custom RAG (Retrieval-Augmented Generation) trained on company data',
          'Intelligent conversational customer support agents (24/7 autonomous resolution)',
          'Document parsing, OCR, and automated structured data extraction',
          'Predictive sales forecasting and user behavior pattern detection',
          'Strict data privacy protocols with enterprise API controls'
        ]),
        deliverables_json: JSON.stringify([
          'Production-ready AI microservice with secure API gateway',
          'Fine-tuned model / vector database configuration and embeddings index',
          'Intuitive administration portal for monitoring bot interactions and accuracy',
          'Integration with WhatsApp, Web Chat, Slack, or internal CRM systems'
        ]),
        display_order: 4
      },
      {
        slug: 'e-commerce',
        title: 'E-Commerce Solutions',
        tagline: 'High-Converting Digital Stores & Omnichannel Commerce',
        description: 'Scalable e-commerce platforms engineered for conversion. Instant search, localized payment gateway integrations, real-time inventory management, and cart abandonment recovery.',
        detailed_content: 'Turn casual visitors into loyal repeat customers. Our e-commerce platforms combine lightning-fast load speeds, intuitive mobile checkouts, multi-currency support, and seamless payment gateway integrations (Razorpay, Stripe, UPI, PayPal) with robust backend stock management.',
        icon_name: 'ShoppingBag',
        image_url: '/portfolio-ecommerce.png',
        features_json: JSON.stringify([
          'Ultra-fast product catalog search and faceted filtering',
          'One-click checkout and UPI/Credit Card/Netbanking payment gateways',
          'Automated cart recovery funnels and coupon/promotion rules',
          'Real-time inventory alerts, order status tracking, and courier API sync',
          'Customer loyalty accounts, wishlist, and verified review system'
        ]),
        deliverables_json: JSON.stringify([
          'Fully configured e-commerce storefront and admin back-office',
          'Payment gateway approvals and webhook configuration',
          'Product catalog upload & category structuring',
          'Shipping provider integration and automated invoice generation'
        ]),
        display_order: 5
      },
      {
        slug: 'llc-creation',
        title: 'LLC Creation & Business Compliance',
        tagline: 'Global Incorporation, EIN, GST & Operations Scaling',
        description: 'Seamless corporate formation for founders expanding internationally. US LLC registration, Registered Agent service, EIN acquisition, bank account assistance, and GST compliance.',
        detailed_content: 'Expanding internationally or formalizing your venture shouldn\'t be hindered by administrative roadblocks. Startup Tech Solutions provides end-to-end company formation services. We manage Delaware/Wyoming US LLC incorporation, Registered Agent setup, IRS EIN procurement, US business banking guidance, and domestic Indian GST/MSME compliance.',
        icon_name: 'Building2',
        image_url: '/service-llc-formation.jpg',
        features_json: JSON.stringify([
          'US LLC filing in Wyoming, Delaware, or tailored states',
          'IRS EIN (Employer Identification Number) acquisition for non-residents',
          'One full year of certified Registered Agent service',
          'Guidance on setting up international business bank accounts (Mercury, Wise)',
          'Indian company registration, GST filing, and trademark filing advisory'
        ]),
        deliverables_json: JSON.stringify([
          'Official Articles of Organization & Certificate of Formation',
          'Operating Agreement tailored to your ownership structure',
          'Official IRS EIN confirmation letter (CP 575 / 147C)',
          'Complete compliance calendar with annual report reminders'
        ]),
        display_order: 6
      },
      {
        slug: 'client-advertising-promotion',
        title: 'Client Advertising & Targeted Promotion',
        tagline: 'Real-Client Ad Showcases, Multi-Channel Brand Campaigns & Lead Generation',
        description: 'We gather your specific advertisement requirements directly from you as a real client, craft high-converting creative assets, and actively launch and showcase your promotions across Google Ads, Meta (Instagram/Facebook), YouTube, and our business network.',
        detailed_content: 'Accelerate your enterprise visibility with real, high-impact advertising tailored for client acquisition. At Startup Tech Solutions, we work closely with you to understand your target audience and value proposition. We craft custom ad creatives, high-converting copy, and launch targeted promotional campaigns across Google Ads, Instagram, Facebook, and our network showcase to drive measurable inbound leads and verified customer reach.',
        icon_name: 'Sparkles',
        image_url: '/service-digital-ads.jpg',
        features_json: JSON.stringify([
          'Real-Client advertisement intake, strategy blueprint, and target audience persona setup',
          'Multi-channel promotional distribution across Google Search, Display, Meta Ads & YouTube',
          'Sponsored client advertisement showcase placement across our high-traffic business network',
          'High-converting ad banner design, video reel creatives, and compelling marketing copy',
          'Hyper-targeted geo-location reach (Local Kadapa/AP, India-wide, or Global US/UK/UAE markets)',
          'Transparent conversion tracking, lead attribution, and weekly ROI analytics'
        ]),
        deliverables_json: JSON.stringify([
          'Complete creative ad asset pack in 1:1, 9:16 vertical reels, and 16:9 banner formats',
          'Configured and live advertising campaigns on Google Ads and Meta Ads Manager',
          'Dedicated client promotional showcase feature on Startup Tech Solutions platforms',
          'Weekly performance dashboard with impressions, clicks, cost-per-lead, and inquiries'
        ]),
        display_order: 7
      },
      {
        slug: 'feedback-rating-review-management',
        title: 'Customer Feedback, Rating & Review Management',
        tagline: 'Accelerate 5-Star Google Reviews, Automate Feedback & Elevate Brand Trust',
        description: 'End-to-end online reputation and customer review management. We collect genuine client feedback, accelerate your Google Business Profile (GMB) 5-star ratings, handle review responses, and build rock-solid social proof.',
        detailed_content: 'In modern business, your online rating is your single most valuable conversion driver. Startup Tech Solutions provides comprehensive feedback, rating, and review management solutions. We deploy automated post-service review collection via WhatsApp and SMS, optimize and grow your 5-star Google Business ratings, intercept constructive feedback privately, and broadcast verified testimonials across your digital properties.',
        icon_name: 'Star',
        image_url: '/service-review-mgmt.jpg',
        features_json: JSON.stringify([
          'Automated customer review request workflows via WhatsApp, SMS, and direct email triggers',
          'Google Business Profile (GMB) 5-star rating growth and local Map Pack SEO acceleration',
          'Real-time customer satisfaction feedback forms and sentiment analysis reporting',
          'Private negative feedback interception and fast dispute resolution workflow',
          'Professional, brand-aligned public responses for all customer reviews and ratings',
          'Embeddable 5-star customer review widgets for website landing pages'
        ]),
        deliverables_json: JSON.stringify([
          'Automated customer review solicitation system with branded QR codes and direct links',
          'Online reputation monitoring dashboard with multi-platform review tracking',
          'GMB 5-star review acceleration guide and staff review collection protocols',
          'Custom live 5-star review showcase widget integrated onto your website'
        ]),
        display_order: 8
      },
      {
        slug: 'google-business-growth',
        title: 'Google Business Profile & Local Search Optimization',
        tagline: 'Get More Customers from Google! Maps Visibility, Ranking & Local SEO',
        description: 'Take your business forward on Google! Complete Google Business Profile setup, local SEO map 3-pack visibility, keyword strategy, and 5-star review growth.',
        detailed_content: 'Accelerate your local customer reach with our Google Business Profile & Local SEO Optimization service. We set up, verify, and optimize your Google listing to dominate Google Maps 3-Pack search rankings, attract local customers, build trust with 5-star review workflows, and generate inbound call inquiries. Choose from our packages: Basic Profile Setup, Growth Local Visibility, or Premium Ranking & Growth with monthly performance reporting and ongoing support.',
        icon_name: 'MapPin',
        image_url: '/service-google-business.jpg',
        features_json: JSON.stringify([
          'BASIC Profile Setup Package: Profile Setup, Business Details & Category Selection, Location/Contact Config, Basic Photos, Description & Map Listing Assistance',
          'GROWTH Local Visibility Package: Profile Optimization, Photos & Videos Upload (Up to 15), 4 Monthly Posts, Review Management Guidance, Local Keyword Optimization & Competitor Analysis',
          'PREMIUM Ranking & Growth Package: Advanced Local SEO Optimization, Keyword Research & Strategy, 8 Monthly Posts, Review Support, Competitor & Market Analysis & Insights Reports',
          'Google Maps 3-Pack Local Visibility & Search Ranking Optimization',
          'Inbound Call & WhatsApp Inquiry Generation (Call / WhatsApp: +91 8688450435)',
          '5-Star Google Rating Acceleration & Customer Trust Building'
        ]),
        deliverables_json: JSON.stringify([
          'Verified Google Business Profile listing with optimized category & keywords',
          'High-converting business photo/video media gallery setup',
          'Monthly Google Posts content calendar & promotional posts',
          'Competitor keyword ranking analysis and monthly performance report',
          'Dedicated local SEO consultation and phone support'
        ]),
        display_order: 9
      },
      {
        slug: 'video-editing-real-human',
        title: 'Video Editing with Real Human',
        tagline: 'Professional Real Human Video Editing, Reels & Cinematic Cuts',
        description: 'High-retention video editing using real human footage, dynamic pacing, custom sound design, animated subtitles, color grading, and multi-format vertical/widescreen exports.',
        detailed_content: 'Elevate your brand content with authentic real human video editing. Our video editors refine raw real human footage into high-converting Instagram Reels, YouTube Shorts, podcast highlights, and promotional brand videos complete with studio audio mastering and graphic callouts.',
        icon_name: 'Video',
        image_url: '/service-video-ugc.jpg',
        features_json: JSON.stringify([
          'Real Human Video Editing: Dynamic pacing, cuts, transitions & animated captions',
          'Instagram Reels, YouTube Shorts & TikTok vertical 9:16 high-retention formats',
          'Studio audio mastering, background noise cleanup & sound effect accents',
          'Cinematic color grading & professional multi-camera sync',
          'Custom brand intro/outro motion graphics & overlay badges'
        ]),
        deliverables_json: JSON.stringify([
          'Exported 1080p/4K master video files in 9:16, 16:9 & 1:1 ratios',
          'Clean audio tracks & subtitle caption files (.srt)',
          'Commercial usage license for social media & digital marketing'
        ]),
        display_order: 10
      },
      {
        slug: 'ugc-presentation-ads-ai',
        title: 'UGC and Presentation Ads with AI',
        tagline: 'AI-Powered Creator UGC & Synthetic Presentation Video Ads',
        description: 'High-converting AI-powered user-generated content (UGC), avatar-driven product presentations, synthetic voiceovers, and rapid split-test video ad variants.',
        detailed_content: 'Scale your direct-response advertising with AI-driven UGC and presentation video ads. We combine natural AI presenter avatars, realistic voice synthesis, and direct-response script hooks to produce high-performing social video ads for Facebook, Instagram, TikTok, and YouTube.',
        icon_name: 'Sparkles',
        image_url: '/service-digital-ads.jpg',
        features_json: JSON.stringify([
          'AI-Powered UGC Creation: Persona-matched AI avatar selection & realistic synthetic voices',
          'Direct-response ad hook writing & automated multi-variant script execution',
          'Interactive product presentation slides & 3D device screen overlays',
          'Multi-format optimization for Meta Ads, YouTube Shorts & TikTok ad campaigns',
          'Rapid A/B testing ad cutdowns for maximum Return on Ad Spend (ROAS)'
        ]),
        deliverables_json: JSON.stringify([
          'High-definition AI video ad variants for rapid testing',
          'Direct-response ad copy & script hook variations',
          'Commercial licensing for digital advertising campaigns'
        ]),
        display_order: 11
      },
      {
        slug: 'human-presentation-video-ads',
        title: 'Human Presentation Video Ads',
        tagline: 'Professional On-Camera Spokesperson & Human Video Commercials',
        description: 'High-trust human presentation video ads featuring live on-camera spokespersons, studio lighting, multi-camera angles, teleprompter recording, and custom brand scripts.',
        detailed_content: 'Build instant brand authority with dedicated human presentation video ads. Our on-camera brand presenters record tailored video commercials and product walkthroughs that establish trust and drive immediate customer inquiries.',
        icon_name: 'Film',
        image_url: '/portfolio-enterprise-web.png',
        features_json: JSON.stringify([
          'Live On-Camera Spokesperson: Professional human presenters & brand advocates',
          'Studio lighting, multi-angle camera recording & teleprompter script delivery',
          'Tailored corporate, e-commerce & SaaS product presentation scripts',
          'High-converting call-to-action overlays & lower-third graphics',
          'Vertical 9:16 reels & widescreen 16:9 commercial ad packages'
        ]),
        deliverables_json: JSON.stringify([
          'Studio-recorded human presenter commercial video ad pack',
          'High-definition master video files for web & ad channels',
          'Commercial copyright license'
        ]),
        display_order: 12
      },
      {
        slug: 'graphic-design-branding',
        title: 'Graphic Design, Logo & Brand Collaterals',
        tagline: 'Logo Design, Business Cards, Brochures, Social Posts & Flyers',
        description: 'Full-suite graphics designing covering custom vector logos, executive business cards, print/digital brochures, social media post graphics, and flyer/poster designs.',
        detailed_content: 'Stand out from competitors with cohesive, high-impact graphic design. Our design team creates custom logos, luxury business cards, multi-page print & digital brochures, engaging social media post carousels, and eye-catching marketing flyers and posters for events and promotions.',
        icon_name: 'Palette',
        image_url: '/service-graphic-design.jpg',
        features_json: JSON.stringify([
          'Graphics Designing: Full suite of visual branding and promotional collateral',
          'Logo Design: 3 primary vector logo concept variations & brand identity style guide',
          'Business Card Design: Luxury double-sided print-ready business cards',
          'Brochure Design: Bifold, trifold & multi-page product & company brochures',
          'Social Media Post Design: Instagram carousels, Facebook & LinkedIn graphics',
          'Flyer & Poster Design: High-impact marketing flyers and event poster designs'
        ]),
        deliverables_json: JSON.stringify([
          'Print-ready CMYK PDF and vector SVG/PNG/EPS source files',
          'Editable Canva and Figma source templates',
          'Complete typography, color palette, and brand usage documentation'
        ]),
        display_order: 13
      }
    ];

    // Delete legacy merged video service if present
    db.prepare(`DELETE FROM services WHERE slug = 'video-editing-ugc-ads'`).run();

    seedServices.forEach(s => insertService.run(s));

    // Seed Reviews if table is empty
    const reviewsCount = db.prepare('SELECT count(*) as count FROM reviews').get() as { count: number };
    if (reviewsCount.count === 0) {
      const insertReview = db.prepare(`
        INSERT INTO reviews (name, role, content, rating, is_approved)
        VALUES (@name, @role, @content, @rating, @is_approved)
      `);

      const seedReviews = [
        {
          name: 'Rajesh Kumar',
          role: 'CEO, TechVista Inc.',
          content: 'Startup Tech Solutions transformed our entire digital infrastructure. Their ERP system reduced our operational costs by 40% and the team\'s dedication was truly exceptional.',
          rating: 5,
          is_approved: 1
        },
        {
          name: 'Sarah Mitchell',
          role: 'Founder, Elevate Learning',
          content: 'The school management platform they built for us is phenomenal. It handles 5,000+ students seamlessly and the parent portal has received incredible feedback.',
          rating: 5,
          is_approved: 1
        },
        {
          name: 'David Chen',
          role: 'CTO, Nexus Global',
          content: 'Their AI integration expertise is world-class. The chatbot and recommendation system they developed increased our customer engagement by 65%.',
          rating: 5,
          is_approved: 1
        },
        {
          name: 'Priya Sharma',
          role: 'Director, Bright Horizons NGO',
          content: 'Working with Startup Tech Solutions was a game-changer for our organization. They delivered a stunning website and donor management system within our budget.',
          rating: 5,
          is_approved: 1
        },
        {
          name: 'Michael Torres',
          role: 'VP Engineering, CloudScale',
          content: 'The mobile app they developed for us has a 4.8-star rating on both app stores. Their attention to UX detail and performance optimization is unmatched.',
          rating: 5,
          is_approved: 1
        },
        {
          name: 'Anita Desai',
          role: 'COO, Urban Foods',
          content: 'From concept to launch, the team delivered our e-commerce platform in record time. Sales increased 200% in the first quarter after deployment.',
          rating: 5,
          is_approved: 1
        }
      ];

      seedReviews.forEach(r => insertReview.run(r));
    }

  // Seed Projects
  const projectsCount = db.prepare('SELECT count(*) as count FROM projects').get() as { count: number };
  if (projectsCount.count === 0) {
    const insertProject = db.prepare(`
      INSERT INTO projects (slug, title, category, client_name, year, summary, challenge, solution, results, tech_stack_json, image_url, live_url, is_featured, display_order)
      VALUES (@slug, @title, @category, @client_name, @year, @summary, @challenge, @solution, @results, @tech_stack_json, @image_url, @live_url, @is_featured, @display_order)
    `);

    const seedProjects = [
      {
        slug: 'school-management-platform',
        title: 'Comprehensive School Management Platform',
        category: 'EdTech Platform',
        client_name: 'Elevate Learning Academy',
        year: '2025',
        summary: 'All-in-one digital education suite managing 5,000+ active students, 200+ faculty members, automated report card generation, and live parent communication portals.',
        challenge: 'The institution was burdened by disconnected legacy spreadsheets, delayed fee collection notices, and high administrative overhead during admissions and exam evaluations.',
        solution: 'Built a responsive multi-role cloud platform with dedicated portals for Administrators, Teachers, Students, and Parents. Included automated SMS/WhatsApp fee reminders, instant grade calculations, and online examination modules.',
        results: 'Eliminated 95% of manual paper forms, reduced fee collection delays by 60%, and processed 5,000+ student records with zero server downtime.',
        tech_stack_json: JSON.stringify(['React', 'Node.js', 'PostgreSQL', 'Tailwind CSS', 'Razorpay', 'Twilio SMS']),
        image_url: '/portfolio-school-mgmt.png',
        live_url: 'https://startuptechsolutions.in',
        is_featured: 1,
        display_order: 1
      },
      {
        slug: 'enterprise-cloud-erp',
        title: 'Enterprise Multi-Branch ERP System',
        category: 'Enterprise Software',
        client_name: 'TechVista Industries',
        year: '2025',
        summary: 'Integrated operational ERP consolidating procurement, inventory distribution across 8 regional warehouses, GST compliance, and real-time executive analytics.',
        challenge: 'Discrepancies in warehouse inventory were creating order delays and inflated storage expenses, while manual accounting led to frequent month-end audit bottlenecks.',
        solution: 'Engineered a real-time inventory ledger with barcode tracking, automated purchase reorders, and a role-based financial ledger integrated directly with GST and banking gateways.',
        results: 'Reduced operational costs by 40%, cut order fulfillment cycle time from 72 hours to 18 hours, and automated 100% of GST e-invoices.',
        tech_stack_json: JSON.stringify(['React', 'TypeScript', 'Express', 'Redis', 'Docker', 'SQLite/Postgres']),
        image_url: '/portfolio-erp-system.png',
        live_url: 'https://startuptechsolutions.in',
        is_featured: 1,
        display_order: 2
      },
      {
        slug: 'ai-customer-engagement-suite',
        title: 'Intelligent AI Customer Concierge',
        category: 'Artificial Intelligence',
        client_name: 'Nexus Global Logistics',
        year: '2025',
        summary: 'Generative AI platform delivering 24/7 multi-channel customer support, automated package tracking inquiries, and personalized service recommendations.',
        challenge: 'Support ticket volumes during peak hours overwhelmed human agents, resulting in 4-hour wait times and frustrated enterprise shippers.',
        solution: 'Deployed a custom RAG-powered AI model connected to the enterprise shipment tracking database, resolving 82% of customer inquiries instantaneously.',
        results: 'Increased customer engagement by 65%, reduced average response time to under 3 seconds, and saved $120,000 annually in support team overhead.',
        tech_stack_json: JSON.stringify(['Python', 'Google Gemini API', 'Vector Embeddings', 'Node.js', 'WebSockets']),
        image_url: '/portfolio-ai-solutions.png',
        live_url: 'https://startuptechsolutions.in',
        is_featured: 1,
        display_order: 3
      },
      {
        slug: 'luxury-ecommerce-marketplace',
        title: 'High-Converting Omnichannel E-Commerce',
        category: 'Digital Commerce',
        client_name: 'Urban Foods & Lifestyle',
        year: '2025',
        summary: 'Modern, ultra-fast online shopping portal engineered for 100,000+ SKUs with lightning-fast search, localized payment gateways, and automated logistics sync.',
        challenge: 'Slow product pages and high checkout friction caused a 74% cart abandonment rate on their prior platform.',
        solution: 'Re-architected the store as a headless commerce application with sub-second page transitions, dynamic inventory badges, and single-click UPI checkout.',
        results: '200% surge in quarterly sales post-launch, mobile conversion rate jumped by 3.2x, and page bounce rate decreased by 58%.',
        tech_stack_json: JSON.stringify(['Next.js', 'Tailwind CSS', 'Stripe', 'Razorpay', 'Elasticsearch', 'Node.js']),
        image_url: '/portfolio-ecommerce.png',
        live_url: 'https://startuptechsolutions.in',
        is_featured: 1,
        display_order: 4
      },
      {
        slug: 'fintech-mobile-application',
        title: 'Next-Gen Mobile Financial Suite',
        category: 'Mobile Development',
        client_name: 'PaySprint Technologies',
        year: '2024',
        summary: 'Cross-platform mobile banking and digital wallet app featuring biometric authentication, instant micro-transfers, and interactive spending insights.',
        challenge: 'Needed bank-grade encryption, zero latency on transaction processing, and a modern UI that appeals to digital-native millennials.',
        solution: 'Built a sleek Flutter application with native biometric cryptographic storage, end-to-end encrypted API tunnels, and interactive financial charts.',
        results: 'Maintained a 4.8-star rating on both Google Play and Apple App Store, with over 150,000 active monthly transactions verified.',
        tech_stack_json: JSON.stringify(['Flutter', 'Dart', 'Go', 'Firebase', 'Secure Enclave Biometrics']),
        image_url: '/portfolio-mobile-app.png',
        live_url: 'https://startuptechsolutions.in',
        is_featured: 0,
        display_order: 5
      },
      {
        slug: 'enterprise-corporate-portal',
        title: 'Global Corporate Brand & Portal Ecosystem',
        category: 'Web Development',
        client_name: 'CloudScale International',
        year: '2024',
        summary: 'High-authority digital presence and investor portal with interactive revenue calculators, international localization, and ISO-grade security compliance.',
        challenge: 'The client possessed an outdated web presence that did not convey enterprise credibility to Fortune 500 decision-makers and global investors.',
        solution: 'Designed and engineered an elite editorial web portal featuring custom micro-animations, fast load times, and an encrypted client resource room.',
        results: 'Enterprise inquiry rate rose by 140% within 90 days of rollout, securing 4 major multinational pilot partnerships.',
        tech_stack_json: JSON.stringify(['React', 'TypeScript', 'Motion', 'Tailwind CSS', 'Express']),
        image_url: '/portfolio-enterprise-web.png',
        live_url: 'https://startuptechsolutions.in',
        is_featured: 0,
        display_order: 6
      }
    ];

    seedProjects.forEach(p => insertProject.run(p));
  }

  // Seed Blog Posts
  const blogCount = db.prepare('SELECT count(*) as count FROM blog_posts').get() as { count: number };
  if (blogCount.count === 0) {
    const insertBlog = db.prepare(`
      INSERT INTO blog_posts (slug, title, excerpt, content, author_name, author_role, category, reading_time, is_published, tags_json, image_url)
      VALUES (@slug, @title, @excerpt, @content, @author_name, @author_role, @category, @reading_time, @is_published, @tags_json, @image_url)
    `);

    const seedBlogs = [
      {
        slug: 'how-custom-erp-cuts-costs',
        title: 'How Custom ERP Systems Can Reduce Operational Expenses by 40%',
        excerpt: 'Discover why standard off-the-shelf software leads to hidden inefficiencies, and how tailor-made ERP architectures consolidate workflows to unlock substantial margins.',
        content: `When scaling past the initial startup stage, spreadsheets and fragmented SaaS subscriptions become the biggest barrier to profitability. Different departments maintain conflicting datasets, invoices fall through the cracks, and inventory audits consume days of manual effort.

### The True Cost of Software Fragmentation
Companies often start with separate tools for invoicing, CRM, project management, and warehouse logs. As transaction volumes multiply, staff spend 20% to 30% of their working hours manually copying data between systems.

### What Makes a Custom ERP Different?
A bespoke ERP developed specifically for your operational model brings several critical advantages:
1. **Single Source of Truth**: Every sales order instantly reserves inventory, alerts logistics, and logs a ledger entry.
2. **Automated Compliance**: Tax rates, GST filing codes, and export compliance checks are computed without human intervention.
3. **Role-Tailored Portals**: Warehouse crews see clear barcode picking lists, while the CFO sees live cash flow forecasts.

### Proven ROI
In our implementation for TechVista Industries, replacing three disconnected legacy portals with our unified ERP reduced operating expenses by 40% while quadrupling order throughput.`,
        author_name: 'Syed Abdul Azeez',
        author_role: 'Founder & CEO',
        category: 'Enterprise Tech',
        reading_time: '5 min read',
        is_published: 1,
        tags_json: JSON.stringify(['ERP', 'Automation', 'Business Operations', 'Cost Optimization']),
        image_url: '/portfolio-erp-system.png'
      },
      {
        slug: 'incorporating-us-llc-from-india-guide',
        title: 'Incorporating a US LLC from India: The 2026 Founder\'s Guide',
        excerpt: 'A comprehensive step-by-step roadmap for Indian founders seeking US incorporation, EIN registration, Stripe access, and international banking.',
        content: `For founders targeting global customers, incorporating a United States Limited Liability Company (LLC) is one of the most effective strategies to accept global payments, establish international trust, and access global capital.

### Why Indian Entrepreneurs Choose a US LLC
- **Global Payment Gateways**: Direct access to Stripe, PayPal, and international merchant accounts without prohibitive currency exchange hurdles.
- **US Venture Ecosystem**: Many international accelerators and angel investors require a US legal entity.
- **Tax Flexibility**: Pass-through taxation and single-member LLC structures offer predictable, transparent reporting when managed correctly.

### Selecting the Right State: Delaware vs. Wyoming
- **Delaware**: Best if you plan to seek venture capital funding soon and convert to a C-Corp down the road.
- **Wyoming**: Best for bootstrapped startups, digital agencies, and e-commerce founders seeking low annual franchise taxes and privacy protection.

### Essential Steps We Handle at Startup Tech Solutions
1. Filing Articles of Organization with the Secretary of State.
2. Appointing a verified registered agent with a US physical address.
3. Securing an IRS EIN (Employer Identification Number) for non-residents.
4. Assisting with digital business bank accounts like Mercury or Wise.`,
        author_name: 'Chappali Shaik Shahnawaz Hussain',
        author_role: 'LLC & Digital Strategy Expert',
        category: 'Business Formation',
        reading_time: '6 min read',
        is_published: 1,
        tags_json: JSON.stringify(['US LLC', 'EIN', 'Startup Legal', 'Global Expansion']),
        image_url: '/sts-logo-original.png'
      },
      {
        slug: 'practical-ai-integrations-roi',
        title: 'Beyond the Hype: Practical AI Integrations That Deliver Immediate ROI',
        excerpt: 'Cut through marketing buzzwords and learn how pragmatic AI implementations solve real customer service, document parsing, and search problems today.',
        content: `Artificial intelligence has moved rapidly from experimental research to an essential operational component. However, many enterprises waste budgets on speculative experiments that lack clear business utility.

### Three High-Impact AI Implementations
1. **RAG-Powered Customer Support**:
Rather than generic chatbots that hallucinate answers, modern Retrieval-Augmented Generation binds language models strictly to your internal verified knowledge base. Customers receive accurate, immediate answers 24/7.

2. **Automated Document Intelligence**:
Extracting invoice details, contracts, or identification documents manually takes minutes per file. Modern computer vision and language models can extract structured JSON in milliseconds with 99%+ accuracy.

3. **Smart Search & Recommendation**:
Replacing keyword-only search with semantic vector search lets customers find exactly what they need even with typos or descriptive queries.

Startup Tech Solutions designs custom AI pipelines that integrate with existing APIs, respecting your data privacy and yielding measurable results within the first 30 days.`,
        author_name: 'Zaheer Abbas',
        author_role: 'Head of Engineering',
        category: 'Artificial Intelligence',
        reading_time: '4 min read',
        is_published: 1,
        tags_json: JSON.stringify(['AI Solutions', 'LLMs', 'Customer Support', 'Machine Learning']),
        image_url: '/portfolio-ai-solutions.png'
      }
    ];

    seedBlogs.forEach(b => insertBlog.run(b));
  }

  // Seed/Sync Jobs (Ensuring the 4 specified positions exist and match)
  const targetJobs = [
    {
      slug: 'digital-marketing-growth-specialization',
      title: 'Digital Marketing and Growth Specialization',
      department: 'Marketing & Growth Operations',
      location: 'Hybrid / Proddatur / Remote',
      job_type: 'Full-time',
      experience_level: '2 - 5 Years',
      salary_range: 'Competitive (INR 6 - 10 LPA + Incentives)',
      description: 'Drive high-conversion digital marketing campaigns, full-funnel customer acquisition, organic search engine optimization (SEO), and Google My Business (GMB) reputation scaling for enterprise and startup clients.',
      requirements_json: JSON.stringify([
        'Proven expertise in Google Ads, Meta Ads Manager, and performance marketing funnels',
        'Demonstrated success with SEO optimization, content strategies, and local business ranking',
        'Proficiency with Google Analytics 4, Tag Manager, Search Console, and conversion attribution',
        'Data-driven mindset with sharp copywriting and campaign experimentation skills'
      ]),
      responsibilities_json: JSON.stringify([
        'Plan, launch, and optimize high-converting multi-channel ad campaigns',
        'Scale client brand visibility and organic inbound lead generation',
        'Continuously conduct A/B testing on landing pages, ad creatives, and conversion funnels',
        'Provide weekly analytics, ROI tracking, and executive growth summaries'
      ]),
      is_active: 1
    },
    {
      slug: 'alm-ml-solution-engineering',
      title: 'ALM & ML Solution Engineering',
      department: 'AI, ALM & Machine Learning',
      location: 'Remote / Hybrid / Proddatur',
      job_type: 'Full-time',
      experience_level: '2 - 6 Years',
      salary_range: 'Competitive (INR 10 - 18 LPA)',
      description: 'Architect, engineer, and deploy robust Application Lifecycle Management (ALM) pipelines and production-grade Machine Learning & Generative AI solutions for enterprise platforms.',
      requirements_json: JSON.stringify([
        'Hands-on experience with modern LLMs, Gemini APIs, PyTorch, and vector databases (pgvector, Chroma)',
        'Deep understanding of Application Lifecycle Management (ALM), CI/CD automation, and MLOps',
        'Strong programming capabilities in Python, TypeScript, and backend architectures',
        'Proven ability to build Retrieval-Augmented Generation (RAG) and autonomous agent workflows'
      ]),
      responsibilities_json: JSON.stringify([
        'Engineer custom AI pipelines and intelligent enterprise automation services',
        'Establish automated ALM workflows spanning code validation, model training, and continuous deployment',
        'Optimize model inference speed, memory efficiency, and API response latency',
        'Collaborate with product designers and full-stack engineers on seamless integration'
      ]),
      is_active: 1
    },
    {
      slug: 'senior-full-stack-engineer',
      title: 'Senior Full Stack Engineer',
      department: 'Core Engineering',
      location: 'Hybrid / Proddatur / Remote (India)',
      job_type: 'Full-time',
      experience_level: '4 - 7 Years',
      salary_range: 'Competitive (INR 12 - 20 LPA + Performance Bonus)',
      description: 'Lead the architecture, technical design, and delivery of mission-critical cloud applications, distributed microservices, and high-performance digital platforms for global enterprises.',
      requirements_json: JSON.stringify([
        'Extensive experience with modern full-stack architectures (TypeScript, React, Node.js, Express)',
        'Strong database engineering skills in PostgreSQL, SQLite, and caching layers (Redis)',
        'Deep architectural understanding of secure REST/GraphQL APIs, microservices, and Docker/Cloud deployment',
        'Leadership background in code reviews, technical mentoring, and system design'
      ]),
      responsibilities_json: JSON.stringify([
        'Architect scalable, fault-tolerant enterprise software systems and client portals',
        'Establish and enforce engineering best practices, security standards, and CI/CD pipelines',
        'Work closely with company leadership to translate enterprise client goals into technical roadmaps',
        'Mentor engineering colleagues and drive technical excellence across projects'
      ]),
      is_active: 1
    },
    {
      slug: 'react-and-node-js',
      title: 'React and Node JS',
      department: 'Web & Platform Engineering',
      location: 'Proddatur / Remote / Hybrid',
      job_type: 'Full-time',
      experience_level: '2 - 5 Years',
      salary_range: 'Competitive (INR 7 - 14 LPA)',
      description: 'Build fast, responsive web applications in React and high-throughput, secure backend APIs and microservices in Node.js for client ecosystems.',
      requirements_json: JSON.stringify([
        'Strong proficiency in React (hooks, state management, modern styling, performance tuning)',
        'Proficiency in Node.js, Express, async programming, and RESTful service architecture',
        'Experience with relational databases (SQL, schema design, queries, migrations)',
        'Understanding of modern web security, JWT/session auth, and third-party API integrations'
      ]),
      responsibilities_json: JSON.stringify([
        'Develop fluid, high-speed user interfaces and responsive web layouts',
        'Build and maintain reliable Node.js endpoints, webhooks, and backend services',
        'Collaborate with UI/UX designers to implement pixel-perfect user flows',
        'Optimize Core Web Vitals and frontend responsiveness for all devices'
      ]),
      is_active: 1
    }
  ];

  for (const job of targetJobs) {
    const existing = db.prepare('SELECT id FROM jobs WHERE slug = ?').get(job.slug);
    if (existing) {
      db.prepare(`
        UPDATE jobs SET
          title = @title,
          department = @department,
          location = @location,
          job_type = @job_type,
          experience_level = @experience_level,
          salary_range = @salary_range,
          description = @description,
          requirements_json = @requirements_json,
          responsibilities_json = @responsibilities_json,
          is_active = @is_active
        WHERE slug = @slug
      `).run(job);
    } else {
      db.prepare(`
        INSERT INTO jobs (slug, title, department, location, job_type, experience_level, salary_range, description, requirements_json, responsibilities_json, is_active)
        VALUES (@slug, @title, @department, @location, @job_type, @experience_level, @salary_range, @description, @requirements_json, @responsibilities_json, @is_active)
      `).run(job);
    }
  }

  // Ensure only the 4 target roles are active
  db.prepare(`
    UPDATE jobs
    SET is_active = 0
    WHERE slug NOT IN (
      'digital-marketing-growth-specialization',
      'alm-ml-solution-engineering',
      'senior-full-stack-engineer',
      'react-and-node-js'
    )
  `).run();
}
