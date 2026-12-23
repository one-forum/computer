'use strict';

const variants = {
  base: { storage: '512 ГБ', price: 59990 },
  plus: { storage: '1 ТБ', price: 64990 },
};
const delivery = {
  pickup: { label: 'Самовывоз', price: 0 },
  courier: { label: 'Курьер', price: 490 },
};
const storageKey = 'one-shop-data-v1';
const currency = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', maximumFractionDigits: 0,
});
const money = amount => currency.format(amount);
const byId = id => document.getElementById(id);
const shop = byId('shop-dialog');
const photo = byId('photo-dialog');
const reveal = byId('reveal-dialog');
const revealAudio = byId('reveal-audio');
const form = byId('checkout-form');
const views = [byId('cart-view'), form, byId('success-view'), byId('history-view')];

function readState() {
  const empty = { cart: {}, orders: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved || typeof saved !== 'object') return empty;
    for (const id of Object.keys(variants)) {
      const quantity = saved.cart?.[id];
      if (Number.isInteger(quantity) && quantity > 0) empty.cart[id] = Math.min(quantity, 9);
    }
    if (Array.isArray(saved.orders)) empty.orders = saved.orders;
  } catch {
    return empty;
  }
  return empty;
}

let state = readState();
let toastTimer;

function saveState(next) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
    state = next;
    return true;
  } catch {
    return false;
  }
}

function announce(message) {
  clearTimeout(toastTimer);
  byId('toast').textContent = message;
  toastTimer = setTimeout(() => { byId('toast').textContent = ''; }, 2500);
}

function selectedVariant() {
  return document.querySelector('input[name="variant"]:checked').value;
}

function renderProduct() {
  const variant = variants[selectedVariant()];
  byId('product-price').textContent = money(variant.price);
  byId('spec-storage').textContent = 'SSD ' + variant.storage;
}

function subtotal() {
  return Object.entries(state.cart).reduce((total, [id, quantity]) => total + variants[id].price * quantity, 0);
}

function updateQuantity(id, amount) {
  const cart = { ...state.cart };
  const quantity = (cart[id] || 0) + amount;
  if (quantity > 9) {
    announce('До 9 ноутбуков одной комплектации в корзине');
    return false;
  }
  if (quantity > 0) cart[id] = quantity;
  else delete cart[id];
  if (!saveState({ ...state, cart })) {
    announce('Браузер заблокировал сохранение корзины');
    return false;
  }
  renderCart();
  return true;
}

function renderCart() {
  const entries = Object.entries(state.cart);
  const items = byId('cart-items');
  const focus = items.contains(document.activeElement) ? document.activeElement.dataset.cartAction : '';
  byId('cart-count').textContent = entries.reduce((sum, [, quantity]) => sum + quantity, 0);
  byId('cart-actions').hidden = !entries.length;
  byId('cart-total').textContent = money(subtotal());
  items.innerHTML = entries.length ? entries.map(([id, quantity]) => {
    const { storage, price } = variants[id];
    return '<article class="cart-line">' +
      '<img src="./one-15.png" alt="" width="64" height="53">' +
      '<div><strong>ONE 15</strong><p class="line-note">SSD ' + storage + ' · ' + money(price) + ' за шт.</p>' +
      '<div class="quantity"><button aria-label="Уменьшить количество, ' + storage +
      '" data-cart-action="' + id + ' minus">−</button><span>' + quantity +
      '</span><button aria-label="Увеличить количество, ' + storage + '" data-cart-action="' + id + ' plus">+</button></div></div>' +
      '<strong>' + money(price * quantity) + '</strong></article>';
  }).join('') : '<p>Корзина пуста.</p>';
  if (focus) {
    const replacement = items.querySelector('[data-cart-action="' + focus + '"]');
    (replacement || shop.querySelector('[data-close]')).focus();
  }
}

function openView(view, title) {
  for (const element of views) element.hidden = element !== view;
  byId('dialog-title').textContent = title;
  if (!shop.open) shop.showModal();
  else shop.querySelector('[data-close]').focus();
}

function openCart() {
  renderCart();
  openView(byId('cart-view'), 'Корзина');
}

function selectedDelivery() {
  return form.elements.shipping.value;
}

function renderCheckout() {
  const method = selectedDelivery();
  const address = byId('address');
  byId('address-field').hidden = method !== 'courier';
  address.required = method === 'courier';
  address.setCustomValidity('');
  byId('checkout-total').textContent = money(subtotal() + delivery[method].price);
}

function renderHistory() {
  const history = byId('history-view');
  history.replaceChildren();
  if (!state.orders.length) history.textContent = 'Здесь появятся оформленные демо-заказы.';
  for (const order of state.orders) {
    const entry = document.createElement('article');
    const heading = document.createElement('strong');
    const details = document.createElement('p');
    entry.className = 'history-entry';
    heading.textContent = order.number + ' · ' + money(order.total);
    details.className = 'line-note';
    details.textContent = order.items.join(', ') + ' · ' + order.shipping +
      ' · ' + new Date(order.date).toLocaleDateString('ru-RU');
    entry.append(heading, details);
    history.append(entry);
  }
  openView(history, 'Мои заказы');
}

document.querySelectorAll('input[name="variant"]').forEach(input => input.addEventListener('change', renderProduct));
document.querySelectorAll('[data-open-cart]').forEach(button => button.addEventListener('click', openCart));
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
byId('open-photo').addEventListener('click', () => photo.showModal());

byId('add').addEventListener('click', () => {
  if (updateQuantity(selectedVariant(), 1)) announce('ONE 15 добавлен в корзину');
});
let finish;
for (const side of [-1,1]) {
  byId('eyes').innerHTML += `<g transform="translate(${side*187} -185) rotate(${-side*20})"><ellipse rx="101" ry="62" fill="url(#eye)"/><ellipse rx="24" ry="49"/><circle cx="-10" cy="-19" r="7" fill="white"/></g>`;
}
for(const sign of [1,-1]){
  const row=byId(sign===1?'upper':'lower');
  for(let i=-13;i<=13;i++){
    const x=i*31, y=119-196*(i/13)**2;
    const h=(84+35*Math.cos(i*4)**2+(Math.abs(i)===7?48:0))*(1-.55*Math.abs(i)/13);
    row.innerHTML+=`<path transform="translate(${x} ${y}) rotate(${-i*3.1}) scale(1 ${sign})" fill="url(#fang)" stroke="#210c07" d="M-19 -${h} Q0 -${h+20} 19 -${h} Q18 -32 ${i%3*3} 0 Q-13 -21 -19 -${h}"/>`;
  }
}
byId('buy').addEventListener('click', () => {
  if (reveal.open) return;
  reveal.showModal();
  finish=setTimeout(()=>reveal.close(),3200);
  revealAudio.currentTime = 0;
  revealAudio.volume = 1;
  revealAudio.play().catch(() => {});
});
reveal.addEventListener('close', () => {
  clearTimeout(finish);
  byId('game').showModal();
  revealAudio.pause();
  revealAudio.currentTime = 0;
});
byId('cart-items').addEventListener('click', event => {
  const button = event.target.closest('[data-cart-action]');
  if (!button) return;
  const [id, direction] = button.dataset.cartAction.split(' ');
  updateQuantity(id, direction === 'plus' ? 1 : -1);
});
byId('checkout').addEventListener('click', () => {
  byId('checkout-error').hidden = true;
  renderCheckout();
  openView(form, 'Оформление заказа');
});
byId('back-to-cart').addEventListener('click', openCart);
byId('history').addEventListener('click', renderHistory);
byId('view-orders').addEventListener('click', renderHistory);
form.addEventListener('input', renderCheckout);
shop.addEventListener('close', () => form.reset());

form.addEventListener('submit', event => {
  event.preventDefault();
  if (!subtotal()) {
    openCart();
    return;
  }
  const method = selectedDelivery();
  const address = byId('address');
  if (method === 'courier' && !address.value.trim()) {
    address.setCustomValidity('Введите тестовый адрес доставки.');
    address.reportValidity();
    return;
  }
  const order = {
    number: 'ONE-' + (Date.now().toString(36)).toUpperCase(),
    date: Date.now(),
    items: Object.entries(state.cart).map(([id, quantity]) => 'ONE 15 ' + variants[id].storage + ' × ' + quantity),
    shipping: delivery[method].label,
    total: subtotal() + delivery[method].price,
  };
  if (!saveState({ cart: {}, orders: [order, ...state.orders] })) {
    const error = byId('checkout-error');
    error.textContent = 'Не удалось сохранить заказ в браузере. Корзина сохранена.';
    error.hidden = false;
    return;
  }
  renderCart();
  form.reset();
  byId('order-number').textContent = order.number;
  byId('success-details').textContent = order.shipping + ' · ' + money(order.total) + '. Демо-заказ сохранён.';
  openView(byId('success-view'), 'Заказ оформлен');
});

window.addEventListener('storage', event => {
  if (event.key !== storageKey && event.key !== null) return;
  state = readState();
  renderCart();
  if (shop.open && !form.hidden) {
    if (subtotal()) renderCheckout();
    else openCart();
  }
  if (shop.open && !byId('history-view').hidden) renderHistory();
});

renderProduct();
renderCart();
