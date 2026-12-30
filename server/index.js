// =====================================================================
// StreamHost — Main server (Express)
// =====================================================================
const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {
  findUserByEmail,
  addUser,
  saveUsers,
  loadUsers,
  addOrder,
  ordersByUser,
  loadOrders,
} = require('./data');

const cookieParser = require('cookie-parser');

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/assets', express.static(path.join(__dirname, '..', 'public', 'assets')));

const PORT = process.env.PORT || 3000;

// ------------------------------ Auth ------------------------------
function tokenFor(userId) {
  return crypto
    .createHash('sha256')
    .update(userId + ':' + Date.now() + ':' + Math.random() + userId)
    .digest('hex')
    .slice(0, 32);
}

function userFromSession(req) {
  const token = req.cookies?.token;
  if (!token) return null;
  const users = loadUsers();
  const idx = users.findIndex((u) => u.sessionToken === token);
  if (idx === -1) return null;
  return users[idx];
}

function signIn(req, user) {
  const newToken = tokenFor(user.id);
  const users = loadUsers();
  const idx = users.findIndex((u) => u.id === user.id);
  if (idx !== -1) {
    users[idx].sessionToken = newToken;
    saveUsers(users);
  }
  return newToken;
}

// ------------------------------ Products (catalog) ------------------------------
const PRODUCTS = [
  {
    id: 'stream-12',
    category: 'streaming',
    name: 'Stream Hosting — 12h',
    description:
      'Multi-streaming (YouTube, Twitch, Trovo, Kick, Facebook) with 12h recording.',
    price: 12.99,
    features: [
      'Multi-streaming: YouTube, Twitch, Trovo, Kick, Facebook',
      '12 hours of recording',
      'Unlimited bandwidth',
      '24/7 support',
    ],
    icon: '📡',
  },
  {
    id: 'stream-24',
    category: 'streaming',
    name: 'Stream Hosting — 24h',
    description:
      'Multi-streaming (YouTube, Twitch, Trovo, Kick, Facebook) with 24h recording.',
    price: 24.99,
    features: [
      'Multi-streaming: YouTube, Twitch, Trovo, Kick, Facebook',
      '24 hours of recording',
      'Unlimited bandwidth',
      'Priority support',
    ],
    icon: '📡',
  },
  {
    id: 'stream-48',
    category: 'streaming',
    name: 'Stream Hosting — 48h',
    description:
      'Multi-streaming (YouTube, Twitch, Trovo, Kick, Facebook) with 48h recording.',
    price: 44.99,
    features: [
      'Multi-streaming: YouTube, Twitch, Trovo, Kick, Facebook',
      '48 hours of recording',
      'Unlimited bandwidth',
      'Priority support',
      'Dedicated streamer',
    ],
    icon: '📡',
  },
  {
    id: 'radio-720',
    category: 'radio',
    name: 'Radio Server — 720k',
    description:
      'Dedicated radio server (720kbps) with unlimited storage and 24/7 uptime.',
    price: 9.99,
    features: [
      'Dedicated radio server (720kbps)',
      'Unlimited storage',
      '24/7 uptime',
      'Free chat included',
    ],
    icon: '🎙️',
  },
  {
    id: 'radio-320',
    category: 'radio',
    name: 'Radio Server — 320k',
    description:
      'Dedicated radio server (320kbps) with unlimited storage and 24/7 uptime.',
    price: 4.99,
    features: [
      'Dedicated radio server (320kbps)',
      'Unlimited storage',
      '24/7 uptime',
      'Free chat included',
    ],
    icon: '🎙️',
  },
  {
    id: 'radio-240',
    category: 'radio',
    name: 'Radio Server — 240k',
    description:
      'Dedicated radio server (240kbps) with unlimited storage and 24/7 uptime.',
    price: 2.99,
    features: [
      'Dedicated radio server (240kbps)',
      'Unlimited storage',
      '24/7 uptime',
      'Free chat included',
    ],
    icon: '🎙️',
  },
];

function findProduct(id) {
  return PRODUCTS.find((p) => p.id === id);
}

// ------------------------------ Products (catalog) ------------------------------
app.get('/products', (req, res) => {
  res.json(PRODUCTS);
});

// ------------------------------ Admin ------------------------------
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@streamhost.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
function isUserAdmin(email) {
  return email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

// ------------------------------ Middleware ------------------------------
function requireAuth(req, res, next) {
  const user = userFromSession(req);
  if (!user) {
    res.redirect('/login');
    return;
  }
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  const user = userFromSession(req);
  if (!user || !isUserAdmin(user.email)) {
    res.redirect('/');
    return;
  }
  req.user = user;
  next();
}
// ------------------------------ Pages ------------------------------
app.get('/', (req, res) => {
  const user = userFromSession(req);
  const isAdmin = user && isUserAdmin(user.email);
  const userNav = user
    ? `<span style="color:var(--text-dim);font-size:15px;">${user.email}</span><a href="/dashboard" class="btn btn-outline btn-sm">Dashboard</a>${isAdmin ? ' <a href="/admin" class="btn btn-outline btn-sm">Admin</a>' : ''} <form method="POST" action="/logout" style="display:inline;"> <button type="submit" class="btn btn-danger btn-sm">Logout</button> </form>`
    : `<a href="/register" class="btn btn-outline btn-sm">Register</a><a href="/login" class="btn btn-primary btn-sm">Login</a>`;
  const view = path.join(__dirname, '..', 'public', 'views', 'index.html');
  const content = fs.readFileSync(view, 'utf8');
  res.send(
    content
      .replace(/@@USER_NAV@@/g, userNav)
  );
});

// ------------------------------ Auth pages ------------------------------
app.get('/login', (req, res) => {
  const view = path.join(__dirname, '..', 'public', 'views', 'login.html');
  const content = fs.readFileSync(view, 'utf8');
  res.send(content.replace(/@@USER_NAME@@/g, ''));
});

app.get('/register', (req, res) => {
  const view = path.join(__dirname, '..', 'public', 'views', 'register.html');
  const content = fs.readFileSync(view, 'utf8');
  res.send(content.replace(/@@USER_NAME@@/g, ''));
});

// POST /register
app.post('/register', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password || password.length < 6) {
    return res.redirect(
      '/register?error=Please enter a valid email and a password (min 6 characters).'
    );
  }
  if (findUserByEmail(email)) {
    return res.redirect('/register?error=Email already registered. Please log in.');
  }
  const user = addUser({
    id: crypto.randomUUID(),
    email,
    password,
    sessionToken: crypto.randomBytes(16).toString('hex'),
    createdAt: new Date().toISOString(),
  });
  res.cookie('token', user.sessionToken, { httpOnly: true, path: '/' });
  res.redirect('/dashboard');
});

// POST /login
app.post('/login', (req, res) => {
  const { email, password } = req.body;
  const user = findUserByEmail(email);
  if (!user || user.password !== password) {
    return res.redirect('/login?error=Invalid email or password.');
  }
  const token = signIn(req, user);
  res.cookie('token', token, { httpOnly: true, path: '/' });
  res.redirect('/dashboard');
});

app.post('/logout', (req, res) => {
  res.cookie('token', '', { maxAge: -1 });
  res.redirect('/');
});

// ------------------------------ Dashboard ------------------------------
app.get('/dashboard', requireAuth, (req, res) => {
  const orders = ordersByUser(req.user.id);
  const view = path.join(__dirname, '..', 'public', 'views', 'dashboard.html');
  const content = fs.readFileSync(view, 'utf8');
  const isAdmin = isUserAdmin(req.user.email);
  const adminHidden = isAdmin ? '' : ' style="display:none;" ';
  res.send(
    content
      .replace(/@@USER_NAME@@/g, req.user.email)
      .replace(/@@ORDERS_JSON@@/g, JSON.stringify(orders))
      .replace(/@@ADMIN_HIDDEN@@/g, adminHidden)
  );
});

// ------------------------------ Cart (server-side) ------------------------------
app.get('/cart', (req, res) => {
  const cart = JSON.parse(req.cookies.cart || '[]');
  const user = userFromSession(req);
  const isAdmin = user && isUserAdmin(user.email);
  const userNav = user
    ? `<span style="color:var(--text-dim);font-size:15px;">${user.email}</span><a href="/cart" class="btn btn-outline btn-sm">Cart</a>`
    : `<a href="/login" class="btn btn-outline btn-sm">Login</a><a href="/register" class="btn btn-primary btn-sm">Register</a>`;
  const view = path.join(__dirname, '..', 'public', 'views', 'cart.html');
  const content = fs.readFileSync(view, 'utf8');
  res.send(
    content
      .replace(/@@CART_JSON@@/g, JSON.stringify(cart))
      .replace(/@@USER_NAV@@/g, userNav)
  );
});

// POST /cart/add
app.post('/cart/add', (req, res) => {
  const { id } = req.body;
  let cart = JSON.parse(req.cookies.cart || '[]');
  const item = cart.find((c) => c.id === id);
  if (item) item.qty += 1;
  else cart.push({ id, qty: 1 });
  res.cookie('cart', JSON.stringify(cart), { path: '/' });
  res.redirect('/cart');
});

// POST /cart/remove
app.post('/cart/remove', (req, res) => {
  const { id } = req.body;
  let cart = JSON.parse(req.cookies.cart || '[]').filter((c) => c.id !== id);
  res.cookie('cart', JSON.stringify(cart), { path: '/' });
  res.redirect('/cart');
});

// POST /cart/clear
app.post('/cart/clear', (req, res) => {
  res.cookie('cart', '[]', { path: '/' });
  res.redirect('/cart');
});

// ------------------------------ Checkout ------------------------------
app.post('/checkout', requireAuth, (req, res) => {
  const cart = JSON.parse(req.cookies.cart || '[]');
  if (cart.length === 0) {
    return res.redirect('/cart?empty=1');
  }

  let total = 0;
  const orderItems = [];
  for (const item of cart) {
    const product = findProduct(item.id);
    if (!product) {
      res.cookie('cart', '[]', { path: '/' });
      return res.redirect('/cart?error=Invalid cart item.');
    }
    const price = product.price * item.qty;
    total += price;
    orderItems.push({
      id: product.id,
      name: product.name,
      category: product.category,
      price,
      qty: item.qty,
    });
  }

  const order = addOrder({
    id: crypto.randomUUID(),
    userId: req.user.id,
    email: req.user.email,
    items: orderItems,
    total,
    status: 'paid',
    createdAt: new Date().toISOString(),
  });

  res.cookie('cart', '[]', { path: '/' });
  res.redirect('/dashboard?order=' + order.id);
});

// ------------------------------ Admin ------------------------------
app.get('/admin', requireAdmin, (req, res) => {
  const orders = loadOrders();
  const users = loadUsers();
  const revenue = orders.reduce((s, o) => s + o.total, 0).toFixed(2);
  const view = path.join(__dirname, '..', 'public', 'views', 'admin.html');
  const content = fs.readFileSync(view, 'utf8');
  res.send(
    content
      .replace(/@@USER_NAME@@/g, req.user.email)
      .replace(/@@ORDERS_JSON@@/g, JSON.stringify(orders))
      .replace(/@@USERS_JSON@@/g, JSON.stringify(users))
      .replace(/@@ORDERS_COUNT@@/g, String(orders.length))
      .replace(/@@USERS_COUNT@@/g, String(users.length))
      .replace(/@@REVENUE@@/g, revenue)
  );
});

// ============================= Start =============================
app.listen(PORT, () => {
  console.log('StreamHost running at http://localhost:' + PORT);
});

module.exports = app;

