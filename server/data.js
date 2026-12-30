// =====================================================================
// Data store with JSON-file persistence (no database required)
// =====================================================================
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function load(filename) {
  const file = path.join(DATA_DIR, filename);
  try {
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    }
  } catch (e) {
    console.warn(`Failed to load ${filename}:`, e.message);
  }
  return null;
}

function save(filename, value) {
  ensureDir();
  const file = path.join(DATA_DIR, filename);
  fs.writeFileSync(file, JSON.stringify(value, null, 2));
}

// ---------------- Users ----------------
function loadUsers() {
  return load('users.json') || [];
}

function saveUsers(users) {
  save('users.json', users);
}

function findUserByEmail(email) {
  if (!email) return null;
  const users = loadUsers();
  return users.find((u) => u.email && u.email.toLowerCase() === email.toLowerCase());
}

function addUser(user) {
  const users = loadUsers();
  users.push(user);
  saveUsers(users);
  return user;
}

// ---------------- Orders ----------------
function loadOrders() {
  return load('orders.json') || [];
}

function saveOrders(orders) {
  save('orders.json', orders);
}

function addOrder(order) {
  const orders = loadOrders();
  orders.push(order);
  saveOrders(orders);
  return order;
}

function ordersByUser(userId) {
  const orders = loadOrders();
  return orders.filter((o) => o.userId === userId);
}

module.exports = {
  findUserByEmail,
  addUser,
  saveUsers,
  loadUsers,
  loadOrders,
  addOrder,
  ordersByUser,
};
