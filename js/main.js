/* ==========================================================
   North Star Bakery | Interactive features
   1. Pre-order basket (products.html)            -> localStorage
   2. Basket-to-form helper + validation (contact.html)
   3. Remembered name and email (contact.html)    -> localStorage
   ========================================================== */
'use strict';

/* ---------- Data ---------- */

// Every item customers can add to the basket (array of objects).
const PRODUCTS = [
  { id: 'country-sourdough', name: 'Country sourdough',          category: 'Breads',   low: 5,   high: 9 },
  { id: 'honey-wheat',       name: 'Whole wheat honey loaf',     category: 'Breads',   low: 5,   high: 9 },
  { id: 'baguettes-rolls',   name: 'Baguettes and dinner rolls', category: 'Breads',   low: 5,   high: 9 },
  { id: 'signature-loaf',    name: 'Signature Loaf',             category: 'Breads',   low: 5,   high: 9 },
  { id: 'croissants',        name: 'Butter croissants',          category: 'Pastries', low: 3,   high: 6 },
  { id: 'fruit-danish',      name: 'Seasonal fruit danishes',    category: 'Pastries', low: 3,   high: 6 },
  { id: 'buns-scones',       name: 'Morning buns and scones',    category: 'Pastries', low: 3,   high: 6 },
  { id: 'cookies',           name: 'Cookies',                    category: 'Pastries', low: 2.5, high: 6 },
  { id: 'celebration-cake',  name: 'Celebration cake',           category: 'Cakes',    low: 32,  high: 140 },
  { id: 'tiered-cake',       name: 'Tiered or specialty cake',   category: 'Cakes',    low: 32,  high: 140 },
  { id: 'cupcakes',          name: 'Cupcakes and dessert trays', category: 'Cakes',    low: 32,  high: 140 }
];

// Storage keys and limits (object).
const CONFIG = {
  basketKey: 'northStarBakery.basket',
  draftKey: 'northStarBakery.formDraft',
  maxQuantity: 20
};

// Minimum notice for each request type (object).
const REQUEST_RULES = {
  'pre-order':        { minDays: 2, label: 'pre-order' },
  'custom-cake':      { minDays: 3, label: 'custom cake or event order' },
  'general-question': { minDays: 0, label: 'question' }
};

// The basket is an object that maps product id -> quantity.
let basket = {};

/* ---------- Storage helpers ---------- */

function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    /* Storage unavailable (private mode or blocked): the page still works. */
  }
}

function removeStorage(key) {
  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    /* Nothing to remove. */
  }
}

/* ---------- Basket data ---------- */

function findProduct(id) {
  return PRODUCTS.find(function (product) { return product.id === id; });
}

// Keep only known products with whole-number quantities in range.
function sanitizeBasket(saved) {
  const clean = {};
  Object.keys(saved || {}).forEach(function (id) {
    const qty = Number(saved[id]);
    if (findProduct(id) && Number.isInteger(qty) && qty > 0) {
      clean[id] = Math.min(qty, CONFIG.maxQuantity);
    }
  });
  return clean;
}

function loadBasket() {
  return sanitizeBasket(readStorage(CONFIG.basketKey, {}));
}

function saveBasket() {
  if (Object.keys(basket).length === 0) {
    removeStorage(CONFIG.basketKey);
  } else {
    writeStorage(CONFIG.basketKey, basket);
  }
}

function addItem(id) {
  basket[id] = Math.min((basket[id] || 0) + 1, CONFIG.maxQuantity);
  saveBasket();
}

function changeQuantity(id, amount) {
  const next = (basket[id] || 0) + amount;
  if (next < 1) {
    delete basket[id];
  } else {
    basket[id] = Math.min(next, CONFIG.maxQuantity);
  }
  saveBasket();
}

function removeItem(id) {
  delete basket[id];
  saveBasket();
}

function clearBasket() {
  basket = {};
  saveBasket();
}

function countItems() {
  return Object.keys(basket).reduce(function (total, id) { return total + basket[id]; }, 0);
}

function calculateRange() {
  return Object.keys(basket).reduce(function (range, id) {
    const product = findProduct(id);
    range.low += product.low * basket[id];
    range.high += product.high * basket[id];
    return range;
  }, { low: 0, high: 0 });
}

function formatMoney(amount) {
  return '$' + (Number.isInteger(amount) ? amount : amount.toFixed(2));
}

function pluralItems(count) {
  return count + (count === 1 ? ' item' : ' items');
}

// Turns the basket into plain text for the contact form.
function buildItemDetails() {
  return Object.keys(basket).map(function (id) {
    const product = findProduct(id);
    return basket[id] + ' x ' + product.name + ' (' + product.category + ')';
  }).join('\n');
}

/* ---------- Products page: basket display ---------- */

function setBasketStatus(message) {
  const status = document.getElementById('basket-status');
  if (status) { status.textContent = message; }
}

function createButton(label, action, id, ariaLabel) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.dataset.action = action;
  button.dataset.id = id;
  button.setAttribute('aria-label', ariaLabel);
  return button;
}

function createBasketRow(id) {
  const product = findProduct(id);
  const qty = basket[id];
  const row = document.createElement('li');
  row.className = 'basket-item';

  const info = document.createElement('span');
  info.className = 'basket-item-info';
  info.textContent = product.name + ': ' + formatMoney(product.low * qty) + ' to ' + formatMoney(product.high * qty);

  const controls = document.createElement('span');
  controls.className = 'basket-controls';
  const qtyLabel = document.createElement('span');
  qtyLabel.className = 'qty';
  qtyLabel.textContent = 'Qty ' + qty;

  controls.appendChild(createButton('\u2212', 'decrease', id, 'Decrease quantity of ' + product.name));
  controls.appendChild(qtyLabel);
  controls.appendChild(createButton('+', 'increase', id, 'Increase quantity of ' + product.name));
  controls.appendChild(createButton('Remove', 'remove', id, 'Remove ' + product.name + ' from basket'));

  row.appendChild(info);
  row.appendChild(controls);
  return row;
}

function renderBasket() {
  const list = document.getElementById('basket-list');
  if (!list) { return; }

  const total = document.getElementById('basket-total');
  const clearButton = document.getElementById('clear-basket');
  const bar = document.getElementById('basket-bar');
  const ids = Object.keys(basket);

  list.textContent = '';
  ids.forEach(function (id) { list.appendChild(createBasketRow(id)); });

  const count = countItems();
  const range = calculateRange();
  const isEmpty = ids.length === 0;

  total.hidden = isEmpty;
  clearButton.hidden = isEmpty;
  bar.hidden = isEmpty;

  if (isEmpty) {
    total.textContent = '';
  } else {
    total.textContent = 'Estimated total: ' + formatMoney(range.low) + ' to ' + formatMoney(range.high) + ' (' + pluralItems(count) + ')';
    bar.textContent = 'Basket: ' + pluralItems(count) + ' | ' + formatMoney(range.low) + ' to ' + formatMoney(range.high);
  }
}

function handleProductClick(event) {
  const addButton = event.target.closest('.add-btn');
  if (!addButton) { return; }
  const product = findProduct(addButton.dataset.id);
  addItem(product.id);
  renderBasket();
  setBasketStatus('Added ' + product.name + '. You have ' + pluralItems(countItems()) + ' in your basket.');
}

function handleBasketClick(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) { return; }
  const id = button.dataset.id;
  const product = findProduct(id);
  const actions = {
    increase: function () { changeQuantity(id, 1); },
    decrease: function () { changeQuantity(id, -1); },
    remove: function () { removeItem(id); }
  };
  actions[button.dataset.action]();
  renderBasket();
  setBasketStatus('Updated ' + product.name + '. You have ' + pluralItems(countItems()) + ' in your basket.');
}

function handleClearClick() {
  clearBasket();
  renderBasket();
  setBasketStatus('Your basket is empty. Choose \u201cAdd to pre-order\u201d on any item above.');
}

function initProductsPage() {
  if (!document.getElementById('basket-list')) { return; }
  basket = loadBasket();
  renderBasket();
  if (countItems() > 0) {
    setBasketStatus('Welcome back. Your saved basket has ' + pluralItems(countItems()) + '.');
  }
  document.addEventListener('click', handleProductClick);
  document.getElementById('basket-list').addEventListener('click', handleBasketClick);
  document.getElementById('clear-basket').addEventListener('click', handleClearClick);
}

/* ---------- Contact page: date helpers ---------- */

function toISODate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return date.getFullYear() + '-' + month + '-' + day;
}

function getMinDate(requestType) {
  const rule = REQUEST_RULES[requestType] || REQUEST_RULES['general-question'];
  const date = new Date();
  date.setDate(date.getDate() + rule.minDays);
  return toISODate(date);
}

function formatDateText(isoDate) {
  const parts = isoDate.split('-').map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric'
  });
}

/* ---------- Contact page: validation ---------- */

// One validator per field. Each returns an error message, or '' when valid.
const VALIDATORS = {
  name: function (value) {
    if (value === '') { return 'Please enter your full name.'; }
    if (value.length < 2) { return 'Your name must be at least 2 characters.'; }
    if (!/^[\p{L}][\p{L}\s'.-]*$/u.test(value)) { return 'Your name can only include letters, spaces, apostrophes, periods, and hyphens.'; }
    return '';
  },
  email: function (value) {
    if (value === '') { return 'Please enter your email address.'; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) { return 'Please enter a valid email address, such as name@example.com.'; }
    return '';
  },
  'pickup-date': function (value, form) {
    if (value === '') { return 'Please choose a pickup date.'; }
    const type = form.elements['request-type'].value;
    const minDate = getMinDate(type);
    if (value < minDate) {
      const rule = REQUEST_RULES[type] || REQUEST_RULES['general-question'];
      if (rule.minDays === 0) { return 'Pickup date cannot be in the past.'; }
      return 'A ' + rule.label + ' needs at least ' + rule.minDays + ' days\u2019 notice. Please choose ' + formatDateText(minDate) + ' or later.';
    }
    return '';
  },
  'request-type': function (value) {
    return value === '' ? 'Please select a request type.' : '';
  },
  'item-details': function (value) {
    if (value === '') { return 'Please describe the items you would like.'; }
    if (value.length < 10) { return 'Please add a little more detail (at least 10 characters).'; }
    if (value.length > 500) { return 'Please keep item details under 500 characters.'; }
    return '';
  },
  'allergy-notes': function (value) {
    return value.length > 300 ? 'Please keep allergy notes under 300 characters.' : '';
  }
};

function showError(field, message) {
  const output = document.getElementById(field.id + '-error');
  output.textContent = message;
  field.classList.add('invalid');
  field.setAttribute('aria-invalid', 'true');
}

function clearError(field) {
  const output = document.getElementById(field.id + '-error');
  output.textContent = '';
  field.classList.remove('invalid');
  field.removeAttribute('aria-invalid');
}

function validateField(form, id) {
  const field = form.elements[id];
  const message = VALIDATORS[id](field.value.trim(), form);
  if (message) { showError(field, message); } else { clearError(field); }
  return message === '';
}

function validateForm(form) {
  let firstInvalid = null;
  Object.keys(VALIDATORS).forEach(function (id) {
    if (!validateField(form, id) && !firstInvalid) { firstInvalid = form.elements[id]; }
  });
  if (firstInvalid) { firstInvalid.focus(); }
  return firstInvalid === null;
}

function clearAllErrors(form) {
  Object.keys(VALIDATORS).forEach(function (id) { clearError(form.elements[id]); });
}

/* ---------- Contact page: remembered details ---------- */

function saveDraft(form) {
  const draft = { name: form.elements.name.value.trim(), email: form.elements.email.value.trim() };
  if (draft.name === '' && draft.email === '') {
    removeStorage(CONFIG.draftKey);
  } else {
    writeStorage(CONFIG.draftKey, draft);
  }
}

function restoreDraft(form) {
  const draft = readStorage(CONFIG.draftKey, null);
  if (!draft) { return false; }
  form.elements.name.value = draft.name || '';
  form.elements.email.value = draft.email || '';
  return true;
}

/* ---------- Contact page: basket helper ---------- */

function updateBasketHelper() {
  const helper = document.getElementById('basket-helper');
  const text = document.getElementById('basket-helper-text');
  const count = countItems();
  helper.hidden = count === 0;
  if (count > 0) {
    text.textContent = 'You have ' + pluralItems(count) + ' saved in your pre-order basket.';
  }
}

function useBasketInForm(form) {
  form.elements['item-details'].value = buildItemDetails();
  if (form.elements['request-type'].value === '') {
    form.elements['request-type'].value = 'pre-order';
  }
  updateDateMin(form);
  validateField(form, 'item-details');
  form.elements['item-details'].focus();
}

function updateDateMin(form) {
  form.elements['pickup-date'].min = getMinDate(form.elements['request-type'].value);
}

/* ---------- Contact page: submit ---------- */

function showSuccess(form) {
  const status = document.getElementById('form-status');
  const firstName = form.elements.name.value.trim().split(/\s+/)[0];
  const type = REQUEST_RULES[form.elements['request-type'].value];
  status.textContent = 'Thank you, ' + firstName + '. Your ' + type.label + ' request for ' +
    formatDateText(form.elements['pickup-date'].value) + ' has been received. ' +
    'We will confirm by email at ' + form.elements.email.value.trim() + '.';
  status.hidden = false;
  status.focus();
}

function handleSubmit(event) {
  const form = event.target;
  event.preventDefault();
  document.getElementById('form-status').hidden = true;

  if (!validateForm(form)) { return; }

  saveDraft(form);
  showSuccess(form);
  clearBasket();
  form.reset();
  clearAllErrors(form);
  restoreDraft(form);
  updateDateMin(form);
  updateBasketHelper();
}

function handleFieldEvent(form, event) {
  const id = event.target.id;
  if (!VALIDATORS[id]) { return; }
  const wasInvalid = event.target.classList.contains('invalid');
  if (event.type === 'change' || wasInvalid) { validateField(form, id); }
  if (id === 'request-type') {
    updateDateMin(form);
    if (form.elements['pickup-date'].value !== '') { validateField(form, 'pickup-date'); }
  }
  if (id === 'name' || id === 'email') { saveDraft(form); }
}

function initContactPage() {
  const form = document.querySelector('form');
  if (!form || !document.getElementById('basket-helper')) { return; }

  form.noValidate = true; // JavaScript shows the messages instead of the browser
  basket = loadBasket();
  restoreDraft(form);
  updateBasketHelper();
  updateDateMin(form);

  form.addEventListener('submit', handleSubmit);
  form.addEventListener('input', function (event) { handleFieldEvent(form, event); });
  form.addEventListener('change', function (event) { handleFieldEvent(form, event); });
  document.getElementById('use-basket').addEventListener('click', function () { useBasketInForm(form); });
  form.querySelector('button[type="reset"]').addEventListener('click', function () {
    removeStorage(CONFIG.draftKey);
    setTimeout(function () {
      clearAllErrors(form);
      document.getElementById('form-status').hidden = true;
      updateDateMin(form);
    }, 0);
  });
}

/* ---------- Start ---------- */

initProductsPage();
initContactPage();
