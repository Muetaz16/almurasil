const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

const prisma = new PrismaClient();

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function ensureDefaultAdmin() {
  try {
    const email = 'motaz@gmail.com';
    const plainPassword = 'motaz123';
    const hashedPassword = hashPassword(plainPassword);
    
    const adminExists = await prisma.user.findUnique({
      where: { email }
    });
    
    if (!adminExists) {
      await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          role: 'Admin'
        }
      });
      console.log('✅ Default administrator user (motaz@gmail.com) created successfully!');
    }
  } catch (err) {
    console.error('Error ensuring default admin user:', err);
  }
}
ensureDefaultAdmin();

const app = express();
const PORT = process.env.PORT || 3003;

app.use(cors());
app.use(express.json());

// Serve compiled React SPA from 'frontend/dist' first, then fall back to static assets in 'public'
app.use(express.static(path.join(__dirname, 'frontend', 'dist')));
app.use(express.static(path.join(__dirname, 'public')));

// Ensure public/uploads directory exists
const uploadDir = path.join(__dirname, 'public/uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage engine configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

// Default images mapping if admin doesn't provide one
const categoryImages = {
  'تكنولوجيا': '/assets/images/latest_technology.png',
  'بيئة': '/assets/images/latest_environment.png',
  'اقتصاد': '/assets/images/latest_economy.png',
  'ثقافة': '/assets/images/latest_culture.png',
  'رياضة': '/assets/images/selected_sports.png',
  'علوم': '/assets/images/selected_science.png',
  'صحة': '/assets/images/selected_health.png',
  'أسلوب حياة': '/assets/images/featured_travel.png'
};

// -------------------------------------------------------------
// API ROUTES
// -------------------------------------------------------------

// GET all articles with flexible query params
app.get('/api/articles', async (req, res) => {
  try {
    const { search, category, isHero, isFeatured, limit, sortBy } = req.query;

    const where = {};

    // Filter by category
    if (category) {
      where.category = category;
    }

    // Filter by hero flag
    if (isHero) {
      where.isHero = isHero === 'true';
    }

    // Filter by featured flag
    if (isFeatured) {
      where.isFeatured = isFeatured === 'true';
    }

    // Search query on title and content
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { content: { contains: search } }
      ];
    }

    let orderBy = { publishedAt: 'desc' }; // default order: latest first

    // Sorting overrides (views removed)

    const queryOptions = {
      where,
      orderBy,
    };

    // Apply limit if specified
    if (limit) {
      queryOptions.take = parseInt(limit, 10);
    }

    const articles = await prisma.article.findMany(queryOptions);
    res.json(articles);
  } catch (error) {
    console.error('Error fetching articles:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET single article by ID
app.get('/api/articles/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const article = await prisma.article.findUnique({
      where: { id }
    });

    if (!article) {
      return res.status(404).json({ error: 'Article not found' });
    }

    res.json(article);
  } catch (error) {
    console.error('Error fetching article:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST create a new article
app.post('/api/articles', async (req, res) => {
  try {
    const { title, content, category, image, videoUrl, isHero, isFeatured } = req.body;

    if (!title || !content || !category) {
      return res.status(400).json({ error: 'Title, content, and category are required' });
    }

    // Set fallback image if not provided
    const finalImage = image || categoryImages[category] || '/assets/images/hero_ai.png';

    // Removed constraints to allow multiple Hero and Featured articles

    const newArticle = await prisma.article.create({
      data: {
        title,
        content,
        category,
        image: finalImage,
        videoUrl,
        isHero: isHero === true,
        isFeatured: isFeatured === true
      }
    });

    res.status(201).json(newArticle);
  } catch (error) {
    console.error('Error creating article:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE an article
app.delete('/api/articles/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const existingArticle = await prisma.article.findUnique({
      where: { id }
    });

    if (!existingArticle) {
      return res.status(404).json({ error: 'Article not found' });
    }

    await prisma.article.delete({
      where: { id }
    });

    res.json({ message: 'Article deleted successfully', id });
  } catch (error) {
    console.error('Error deleting article:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST upload an image
app.post('/api/upload', upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    const imageUrl = `/uploads/${req.file.filename}`;
    res.json({ imageUrl });
  } catch (error) {
    console.error('File upload error:', error);
    res.status(500).json({ error: 'Failed to upload image' });
  }
});

// PUT edit an existing article
app.put('/api/articles/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, category, image, videoUrl, isHero, isFeatured } = req.body;

    if (!title || !content || !category) {
      return res.status(400).json({ error: 'Title, content, and category are required' });
    }

    const existingArticle = await prisma.article.findUnique({
      where: { id }
    });

    if (!existingArticle) {
      return res.status(404).json({ error: 'Article not found' });
    }

    // Set fallback image if not provided
    const finalImage = image || categoryImages[category] || '/assets/images/hero_ai.png';

    // Removed constraints to allow multiple Hero and Featured articles

    const updatedArticle = await prisma.article.update({
      where: { id },
      data: {
        title,
        content,
        category,
        image: finalImage,
        videoUrl,
        isHero: isHero === true,
        isFeatured: isFeatured === true
      }
    });

    res.json(updatedArticle);
  } catch (error) {
    console.error('Error updating article:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// -------------------------------------------------------------
// AUTHENTICATION & USER MANAGEMENT API
// -------------------------------------------------------------

// POST Auth Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'البريد الإلكتروني وكلمة المرور مطلوبان!' });
    }

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user || user.password !== hashPassword(password)) {
      return res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة!' });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'حدث خطأ في الخادم أثناء تسجيل الدخول' });
  }
});

// GET all users
app.get('/api/users', async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'تعذر تحميل قائمة المستخدمين.' });
  }
});

// POST create a new user
app.post('/api/users', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password || !role) {
      return res.status(400).json({ error: 'البريد الإلكتروني وكلمة المرور والصلاحية مطلوبة!' });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'هذا البريد الإلكتروني مسجل بالفعل لمستخدم آخر!' });
    }

    const newUser = await prisma.user.create({
      data: {
        email,
        password: hashPassword(password),
        role
      }
    });

    res.status(201).json({
      id: newUser.id,
      email: newUser.email,
      role: newUser.role
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'تعذر إضافة المستخدم الجديد.' });
  }
});

// DELETE a user
app.delete('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const userToDelete = await prisma.user.findUnique({
      where: { id }
    });

    if (!userToDelete) {
      return res.status(404).json({ error: 'المستخدم غير موجود!' });
    }

    if (userToDelete.email === 'motaz@gmail.com') {
      return res.status(400).json({ error: 'لا يمكن حذف حساب المدير الرئيسي للمنصة!' });
    }

    await prisma.user.delete({
      where: { id }
    });

    res.json({ message: 'User deleted successfully', id });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'تعذر حذف المستخدم.' });
  }
});

// Catch-all route to serve the React SPA index.html in production
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'dist', 'index.html'));
});

// Start Server
app.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`🚀 INJAZ News Portal is running at:`);
  console.log(`👉 Web Portal: http://localhost:${PORT}`);
  console.log(`👉 Dashboard:  http://localhost:${PORT}/#/dashboard`);
  console.log(`===============================================`);
});
