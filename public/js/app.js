const API = '/api';
const DEMO_USER_ID = 1;
const money = (value) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(Number(value || 0));
const $ = (selector) => document.querySelector(selector);
const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

const demoProducts = [
  { id: 1, name: 'Настольная лампа «Сфера»', categoryId: 1, categoryName: 'Освещение', description: 'Лаконичная лампа с мягким рассеянным светом. Подойдёт для спальни, рабочего стола или уютного уголка для чтения.', price: 3490, oldPrice: 3990, imageUrl: '/images/lamp.jpg', stockQuantity: 8, rating: 4.9, reviewCount: 28, isFeatured: true },
  { id: 2, name: 'Ваза «Олива»', categoryId: 2, categoryName: 'Декор', description: 'Керамическая ваза с матовой фактурой и выразительным силуэтом.', price: 1790, oldPrice: null, imageUrl: '/images/vase.jpg', stockQuantity: 14, rating: 4.8, reviewCount: 19, isFeatured: true },
  { id: 3, name: 'Подушка «Мягкий лён»', categoryId: 3, categoryName: 'Текстиль', description: 'Декоративная подушка в спокойном молочном оттенке с фактурным плетением.', price: 1290, oldPrice: null, imageUrl: '/images/pillow.jpg', stockQuantity: 20, rating: 4.7, reviewCount: 36, isFeatured: false },
  { id: 4, name: 'Комплект постельного белья «Лён»', categoryId: 3, categoryName: 'Текстиль', description: 'Натуральная фактура и спокойная клетка. Комплект для спальни в мягкой нейтральной гамме.', price: 4590, oldPrice: 5290, imageUrl: '/images/linen-set.jpg', stockQuantity: 6, rating: 4.9, reviewCount: 41, isFeatured: true },
  { id: 5, name: 'Корзина плетёная «Рута»', categoryId: 4, categoryName: 'Хранение', description: 'Вместительная корзина для пледов, игрушек или мелочей. Натуральное плетение и удобные ручки.', price: 1490, oldPrice: null, imageUrl: '/images/basket.jpg', stockQuantity: 12, rating: 4.8, reviewCount: 23, isFeatured: false },
  { id: 6, name: 'Чайник электрический «Тихий»', categoryId: 5, categoryName: 'Кухня', description: 'Минималистичный чайник в тёплом кремовом оттенке. Объём 1,5 литра.', price: 3290, oldPrice: 3690, imageUrl: '/images/kettle.jpg', stockQuantity: 7, rating: 4.6, reviewCount: 17, isFeatured: true },
  { id: 7, name: 'Часы настенные «Сканди»', categoryId: 2, categoryName: 'Декор', description: 'Настенные часы с деревянной рамой и простым циферблатом без лишних деталей.', price: 2490, oldPrice: null, imageUrl: '/images/clock.jpg', stockQuantity: 5, rating: 4.7, reviewCount: 12, isFeatured: false },
  { id: 8, name: 'Набор посуды «Терра»', categoryId: 5, categoryName: 'Кухня', description: 'Керамический набор с природной крапчатой глазурью для красивой сервировки.', price: 2890, oldPrice: 3190, imageUrl: '/images/dinnerware.jpg', stockQuantity: 10, rating: 4.9, reviewCount: 32, isFeatured: true },
  { id: 9, name: 'Френч-пресс «Утро»', categoryId: 5, categoryName: 'Кухня', description: 'Стеклянный френч-пресс с металлической рамкой. Для неспешного утреннего кофе или чая.', price: 1190, oldPrice: null, imageUrl: '/images/french-press.jpg', stockQuantity: 16, rating: 4.8, reviewCount: 25, isFeatured: false }
];

let products = [...demoProducts];
let categories = [
  { id: 1, name: 'Освещение', slug: 'lighting' },
  { id: 2, name: 'Декор', slug: 'decor' },
  { id: 3, name: 'Текстиль', slug: 'textile' },
  { id: 4, name: 'Хранение', slug: 'storage' },
  { id: 5, name: 'Кухня', slug: 'kitchen' }
];
let cart = { id: null, userId: DEMO_USER_ID, items: [], itemCount: 0, subtotal: 0, shipping: 0, total: 0, freeShippingLimit: 5000, freeShippingRemaining: 5000 };
let apiAvailable = false;
let currentCategory = 'all';
let currentView = 'all';
let searchTerm = '';
let sortOrder = 'popular';
let favorites = new Set(JSON.parse(localStorage.getItem('domuyut-favorites') || '[]').map(Number));
let demoOrders = JSON.parse(localStorage.getItem('domuyut-orders') || '[]');

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error || `Ошибка запроса: ${response.status}`);
  return data;
}

function showToast(message) {
  $('#toastText').textContent = message;
  $('#toast').classList.add('show');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => $('#toast').classList.remove('show'), 2600);
}

function fallbackCart() {
  const saved = JSON.parse(localStorage.getItem('domuyut-cart') || 'null');
  const entries = Array.isArray(saved) ? saved : [{ productId: 1, quantity: 1 }, { productId: 5, quantity: 1 }, { productId: 9, quantity: 1 }];
  const items = entries.map((entry) => {
    const product = products.find((item) => item.id === Number(entry.productId));
    return product ? { productId: product.id, name: product.name, imageUrl: product.imageUrl, price: product.price, stockQuantity: product.stockQuantity, quantity: Number(entry.quantity), subtotal: product.price * Number(entry.quantity) } : null;
  }).filter(Boolean);
  const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
  const shipping = subtotal === 0 || subtotal >= 5000 ? 0 : 390;
  return { id: null, userId: DEMO_USER_ID, items, itemCount: items.reduce((sum, item) => sum + item.quantity, 0), subtotal, shipping, total: subtotal + shipping, freeShippingLimit: 5000, freeShippingRemaining: Math.max(0, 5000 - subtotal) };
}

function saveFallbackCart() {
  localStorage.setItem('domuyut-cart', JSON.stringify(cart.items.map((item) => ({ productId: item.productId, quantity: item.quantity }))));
}

async function refreshCart() {
  if (apiAvailable) {
    cart = await request(`/cart?userId=${DEMO_USER_ID}`);
  } else {
    cart = fallbackCart();
  }
  renderCart();
}

function filteredProducts() {
  let list = [...products];
  if (currentCategory !== 'all') list = list.filter((product) => Number(product.categoryId) === Number(currentCategory));
  if (currentView === 'favorites') list = list.filter((product) => favorites.has(Number(product.id)));
  if (searchTerm) {
    const query = searchTerm.toLocaleLowerCase('ru-RU');
    list = list.filter((product) => `${product.name} ${product.description || ''} ${product.categoryName || ''}`.toLocaleLowerCase('ru-RU').includes(query));
  }
  if (sortOrder === 'price-asc') list.sort((a, b) => a.price - b.price);
  else if (sortOrder === 'price-desc') list.sort((a, b) => b.price - a.price);
  else if (sortOrder === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  else list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || Number(b.rating) - Number(a.rating));
  return list;
}

function renderProducts() {
  const list = filteredProducts();
  $('#productCount').textContent = `${list.length} ${list.length === 1 ? 'товар' : list.length >= 2 && list.length <= 4 ? 'товара' : 'товаров'}`;
  $('#catalogTitle').textContent = currentView === 'favorites' ? 'Избранное' : currentCategory === 'all' ? 'Популярные товары' : categories.find((category) => Number(category.id) === Number(currentCategory))?.name || 'Каталог';
  $('#catalogSubtitle').textContent = currentView === 'favorites' ? 'Ваши сохранённые находки.' : 'Любимые вещи для тёплого и спокойного дома.';
  $('#emptyProducts').hidden = list.length > 0;
  $('#productGrid').innerHTML = list.map((product) => {
    const favorite = favorites.has(Number(product.id));
    const stock = Number(product.stockQuantity) > 0;
    const badge = product.oldPrice ? '<span class="product-badge sale">ВЫГОДНО</span>' : (product.isFeatured ? '<span class="product-badge">ВЫБОР РЕДАКЦИИ</span>' : '');
    return `<article class="product-card" data-product-id="${product.id}">
      <div class="product-photo" data-action="details" data-id="${product.id}">
        <img src="${escapeHtml(product.imageUrl)}" alt="${escapeHtml(product.name)}" loading="lazy">${badge}
        <button class="favorite-button ${favorite ? 'active' : ''}" type="button" data-action="favorite" data-id="${product.id}" aria-label="${favorite ? 'Убрать из избранного' : 'В избранное'}">${favorite ? '♥' : '♡'}</button>
      </div>
      <div class="product-info"><span class="product-category">${escapeHtml(product.categoryName || 'Дом и интерьер')}</span>
        <button class="product-title" type="button" data-action="details" data-id="${product.id}">${escapeHtml(product.name)}</button>
        <div class="product-meta"><span class="rating-star">★</span><strong>${Number(product.rating || 4.8).toFixed(1)}</strong><span>(${Number(product.reviewCount || 0)})</span><span class="stock-label ${stock ? '' : 'out'}">${stock ? `В наличии · ${product.stockQuantity}` : 'Нет в наличии'}</span></div>
        <div class="price-row"><strong class="product-price">${money(product.price)}</strong>${product.oldPrice ? `<span class="old-price">${money(product.oldPrice)}</span>` : ''}</div>
        <button class="add-button" type="button" data-action="add" data-id="${product.id}" ${stock ? '' : 'disabled'}><span>＋</span> ${stock ? 'В корзину' : 'Нет в наличии'}</button>
      </div></article>`;
  }).join('');
}

function renderCart() {
  const items = cart.items || [];
  $('#cartItems').innerHTML = items.map((item) => `<div class="cart-item">
    <img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.name)}" loading="lazy">
    <div class="cart-item-main"><strong class="cart-item-title">${escapeHtml(item.name)}</strong><span class="cart-item-price">${money(item.price)}</span>
      <div class="cart-item-controls"><button class="qty-button" type="button" data-action="decrease" data-id="${item.productId}" aria-label="Уменьшить количество">−</button><span class="qty-number">${item.quantity}</span><button class="qty-button" type="button" data-action="increase" data-id="${item.productId}" aria-label="Увеличить количество">+</button><button class="remove-item" type="button" data-action="remove" data-id="${item.productId}" aria-label="Удалить товар">×</button></div>
    </div></div>`).join('');
  const empty = items.length === 0;
  $('#cartEmpty').hidden = !empty;
  $('#cartItems').hidden = empty;
  $('#cartSummary').hidden = empty;
  $('#cartBadge').textContent = String(cart.itemCount || 0).padStart(2, '0');
  $('#sidebarCartCount').textContent = cart.itemCount || 0;
  $('#cartSubtotal').textContent = money(cart.subtotal);
  $('#cartShipping').textContent = cart.shipping === 0 ? 'Бесплатно' : money(cart.shipping);
  $('#cartTotal').textContent = money(cart.total);
  $('#checkoutTotal').textContent = money(cart.total);
  const remaining = Number(cart.freeShippingRemaining || 0);
  $('#shippingMessage').textContent = remaining > 0 ? 'До бесплатной доставки осталось' : 'Бесплатная доставка доступна';
  $('#shippingRemaining').textContent = remaining > 0 ? money(remaining) : 'Ура!';
  const progress = cart.freeShippingLimit ? Math.min(100, (Number(cart.subtotal || 0) / Number(cart.freeShippingLimit)) * 100) : 0;
  $('#shippingProgress').style.width = `${progress}%`;
  $('#clearCartButton').hidden = empty;
  $('#checkoutButton').disabled = empty;
}

function renderCategories() {
  const labels = [{ id: 'all', name: 'Все товары' }, ...categories];
  $('#categoryList').innerHTML = labels.map((category, index) => {
    const active = String(currentCategory) === String(category.id);
    const count = index === 0 ? products.length : products.filter((p) => Number(p.categoryId) === Number(category.id)).length;
    return `<button class="category-chip ${active ? 'active' : ''}" data-category="${category.id}">${escapeHtml(category.name)}${index === 0 ? `<span>${String(count).padStart(2, '0')}</span>` : ''}</button>`;
  }).join('');
}

function renderFavoritesCount() {
  $('#favoriteCount').textContent = favorites.size;
  localStorage.setItem('domuyut-favorites', JSON.stringify([...favorites]));
}

async function initialize() {
  const defaultCategories = [
    { id: 1, name: 'Освещение' }, { id: 2, name: 'Декор' },
    { id: 3, name: 'Текстиль' }, { id: 4, name: 'Хранение' }, { id: 5, name: 'Кухня' }
  ];

  try {
    const health = await request('/health');
    if (health.database !== 'connected') throw new Error('PostgreSQL не подтвердил подключение');

    // После успешной проверки БД больше не переключаем оформление заказов
    // в localStorage-демо из-за отдельной ошибки загрузки каталога/корзины.
    apiAvailable = true;
    $('#connectionStatus').textContent = 'PostgreSQL подключён';
    $('.status-dot').style.background = '#7d9862';
    $('#demoNotice').hidden = true;

    try {
      const [productData, categoryData] = await Promise.all([
        request('/products?limit=60&sort=popular'),
        request('/categories')
      ]);
      products = productData.items;
      categories = categoryData;
      await refreshCart();
    } catch (dataError) {
      console.error('Ошибка загрузки данных магазина из PostgreSQL:', dataError);
      products = [...demoProducts];
      categories = defaultCategories;
      cart = { id: null, userId: DEMO_USER_ID, items: [], itemCount: 0, subtotal: 0, shipping: 0, total: 0, freeShippingLimit: 5000, freeShippingRemaining: 5000 };
      renderCart();
      showToast(`База подключена, но данные магазина не загрузились: ${dataError.message}`);
    }
  } catch (error) {
    console.error('Не удалось подключить интерфейс к API:', error);
    apiAvailable = false;
    $('#connectionStatus').textContent = 'Нет связи с базой';
    $('.status-dot').style.background = '#c9a45b';
    $('#demoNotice').hidden = true;
    products = [...demoProducts];
    categories = defaultCategories;
    cart = fallbackCart();
    renderCart();
  }

  renderCategories();
  renderProducts();
  renderFavoritesCount();
}

async function addToCart(productId) {
  const product = products.find((item) => Number(item.id) === Number(productId));
  if (!product) return;
  try {
    if (apiAvailable) cart = await request('/cart/items', { method: 'POST', body: JSON.stringify({ userId: DEMO_USER_ID, productId, quantity: 1 }) });
    else {
      const existing = cart.items.find((item) => Number(item.productId) === Number(productId));
      if (existing) {
        if (existing.quantity >= product.stockQuantity) throw new Error('Больше товара нет на складе');
        existing.quantity += 1;
      } else cart.items.push({ productId: product.id, name: product.name, imageUrl: product.imageUrl, price: product.price, stockQuantity: product.stockQuantity, quantity: 1, subtotal: product.price });
      cart = fallbackCartFromItems(cart.items);
      saveFallbackCart();
    }
    renderCart();
    showToast('Товар добавлен в корзину');
  } catch (error) { showToast(error.message); }
}

function fallbackCartFromItems(items) {
  const normalized = items.map((item) => {
    const product = products.find((p) => Number(p.id) === Number(item.productId));
    return product ? { productId: product.id, name: product.name, imageUrl: product.imageUrl, price: product.price, stockQuantity: product.stockQuantity, quantity: item.quantity, subtotal: product.price * item.quantity } : null;
  }).filter(Boolean);
  const subtotal = normalized.reduce((sum, item) => sum + item.subtotal, 0);
  const shipping = subtotal === 0 || subtotal >= 5000 ? 0 : 390;
  return { ...cart, items: normalized, itemCount: normalized.reduce((sum, item) => sum + item.quantity, 0), subtotal, shipping, total: subtotal + shipping, freeShippingLimit: 5000, freeShippingRemaining: Math.max(0, 5000 - subtotal) };
}

async function changeQuantity(productId, delta) {
  const item = cart.items.find((entry) => Number(entry.productId) === Number(productId));
  if (!item) return;
  const next = item.quantity + delta;
  if (next < 1) return removeFromCart(productId);
  try {
    if (apiAvailable) cart = await request(`/cart/items/${productId}`, { method: 'PUT', body: JSON.stringify({ userId: DEMO_USER_ID, quantity: next }) });
    else { item.quantity = next; cart = fallbackCartFromItems(cart.items); saveFallbackCart(); }
    renderCart();
  } catch (error) { showToast(error.message); }
}

async function removeFromCart(productId) {
  try {
    if (apiAvailable) cart = await request(`/cart/items/${productId}?userId=${DEMO_USER_ID}`, { method: 'DELETE' });
    else { cart = fallbackCartFromItems(cart.items.filter((item) => Number(item.productId) !== Number(productId))); saveFallbackCart(); }
    renderCart();
    showToast('Позиция удалена');
  } catch (error) { showToast(error.message); }
}

async function clearCart() {
  if (!window.confirm('Очистить корзину?')) return;
  try {
    if (apiAvailable) cart = await request(`/cart?userId=${DEMO_USER_ID}`, { method: 'DELETE' });
    else { cart = fallbackCartFromItems([]); saveFallbackCart(); }
    renderCart();
    showToast('Корзина очищена');
  } catch (error) { showToast(error.message); }
}

function toggleFavorite(productId) {
  const id = Number(productId);
  if (favorites.has(id)) favorites.delete(id); else favorites.add(id);
  renderFavoritesCount();
  renderProducts();
}

function showProductDetails(productId) {
  const product = products.find((item) => Number(item.id) === Number(productId));
  if (!product) return;
  $('#productDialogContent').innerHTML = `<div class="product-detail"><img src="${escapeHtml(product.imageUrl)}" alt="${escapeHtml(product.name)}"><div><span class="section-kicker">${escapeHtml(product.categoryName || 'Дом и интерьер')}</span><h2>${escapeHtml(product.name)}</h2><p>${escapeHtml(product.description || '')}</p><div class="product-meta"><span class="rating-star">★</span><strong>${Number(product.rating || 4.8).toFixed(1)}</strong><span>· ${Number(product.reviewCount || 0)} отзывов</span></div><div class="product-detail-price">${money(product.price)}</div><button class="add-button" type="button" data-action="add" data-id="${product.id}" ${Number(product.stockQuantity) > 0 ? '' : 'disabled'}>＋ В корзину</button></div></div>`;
  $('#productDialog').showModal();
}

function openCheckout() {
  if (!apiAvailable) return showToast('Нет подключения к базе данных. Заказ пока нельзя сохранить.');
  if (!cart.items.length) return showToast('Сначала добавьте товары в корзину');
  $('#checkoutTotal').textContent = money(cart.total);
  $('#checkoutNote').textContent = 'Итоговая стоимость и наличие будут повторно проверены сервером.';
  $('#checkoutDialog').showModal();
}

async function submitCheckout(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  const button = form.querySelector('button[type="submit"]');
  if (!apiAvailable) return showToast('Нет подключения к PostgreSQL. Заказ не отправлен.');

  button.disabled = true;
  button.textContent = 'Оформляем...';
  try {
    const order = await request('/orders', {
      method: 'POST',
      body: JSON.stringify({
        userId: DEMO_USER_ID,
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        customerPhone: data.customerPhone,
        address: data.address
      })
    });

    $('#checkoutDialog').close();
    form.reset();
    showToast(`Заказ ${order.orderNumber} сохранён в PostgreSQL`);

    // Заказ уже зафиксирован. Обновление витрины не должно маскировать успех.
    try {
      await refreshCart();
      const freshProducts = await request('/products?limit=60&sort=popular');
      products = freshProducts.items;
      renderProducts();
      renderCategories();
    } catch (refreshError) {
      console.error('Заказ сохранён, но обновить витрину не удалось:', refreshError);
    }
  } catch (error) {
    console.error('Ошибка оформления заказа:', error);
    showToast(`Не удалось сохранить заказ: ${error.message}`);
  } finally {
    button.disabled = false;
    button.innerHTML = 'Подтвердить заказ <span>↗</span>';
  }
}

async function openOrders() {
  $('#ordersDialog').showModal();
  const host = $('#ordersContent');
  host.innerHTML = '<p>Загрузка...</p>';
  try {
    if (!apiAvailable) throw new Error('История заказов доступна после подключения PostgreSQL.');
    const orders = await request(`/orders?userId=${DEMO_USER_ID}`);
    if (!orders.length) { host.innerHTML = '<p class="form-note">Заказов пока нет. Они появятся здесь после оформления покупки.</p>'; return; }
    host.innerHTML = orders.map((order) => `<div class="order-row"><div><strong>${escapeHtml(order.orderNumber)}</strong><br><small>${new Date(order.createdAt).toLocaleDateString('ru-RU')} · <span class="order-status">${escapeHtml(order.status)}</span></small></div><b>${money(order.total)}</b></div>`).join('');
  } catch (error) { host.innerHTML = `<p class="form-note">${escapeHtml(error.message)}</p>`; }
}

function setView(view) {
  currentView = view;
  currentCategory = 'all';
  document.querySelectorAll('.side-nav .nav-link').forEach((link) => link.classList.toggle('active', link.dataset.view === view));
  $('#currentCrumb').textContent = view === 'favorites' ? 'Избранное' : 'Главная';
  renderCategories();
  renderProducts();
  $('#catalog').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

document.addEventListener('click', async (event) => {
  const actionElement = event.target.closest('[data-action]');
  if (actionElement) {
    const { action, id } = actionElement.dataset;
    if (action === 'add') { event.preventDefault(); await addToCart(Number(id)); }
    else if (action === 'favorite') { event.preventDefault(); event.stopPropagation(); toggleFavorite(id); }
    else if (action === 'details') showProductDetails(Number(id));
    else if (action === 'increase') await changeQuantity(Number(id), 1);
    else if (action === 'decrease') await changeQuantity(Number(id), -1);
    else if (action === 'remove') await removeFromCart(Number(id));
    else if (action === 'orders') openOrders();
    else if (action === 'profile') showToast('Профиль демонстрационного покупателя');
    else if (action === 'scroll-cart') $('#cartPanel').scrollIntoView({ behavior: 'smooth' });
    else if (action === 'reset-filters') { currentCategory = 'all'; currentView = 'all'; searchTerm = ''; $('#searchInput').value = ''; renderCategories(); renderProducts(); }
  }
  const categoryButton = event.target.closest('[data-category]');
  if (categoryButton) {
    currentCategory = categoryButton.dataset.category;
    currentView = 'all';
    renderCategories();
    renderProducts();
  }
  const viewButton = event.target.closest('[data-view]');
  if (viewButton && !viewButton.dataset.action) setView(viewButton.dataset.view);
  const closeButton = event.target.closest('[data-close]');
  if (closeButton) document.getElementById(closeButton.dataset.close)?.close();
});

$('#searchInput').addEventListener('input', (event) => { searchTerm = event.target.value.trim(); renderProducts(); });
$('#sortSelect').addEventListener('change', (event) => { sortOrder = event.target.value; renderProducts(); });
$('#clearCartButton').addEventListener('click', clearCart);
$('#checkoutButton').addEventListener('click', openCheckout);
$('#checkoutForm').addEventListener('submit', submitCheckout);
$('#mobileMenu').addEventListener('click', () => $('.sidebar').classList.toggle('mobile-open'));
document.addEventListener('click', (event) => {
  if (event.target.closest('.sidebar .nav-link') && window.innerWidth <= 680) $('.sidebar').classList.remove('mobile-open');
});
document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); $('#searchInput').focus(); }
  if (event.key === 'Escape') $('.sidebar').classList.remove('mobile-open');
});

initialize();
