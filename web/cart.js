import { categoryNames } from './categories.js';

const storageKey = 'minimal-cart-v1';
const dialog = document.querySelector('#cart-dialog');
const open = document.querySelector('#cart-open');
const count = document.querySelector('#cart-count');
const lines = document.querySelector('#cart-lines');
const total = document.querySelector('#cart-total');
const notice = document.querySelector('#cart-notice');
const shipping = document.querySelector('#cart-shipping');
const carrier = document.querySelector('#delivery-carrier');
const checkoutStatus = document.querySelector('#checkout-status');
const discountForm = document.querySelector('#cart-discount');
const discountCode = document.querySelector('#discount-code');
const discountStatus = document.querySelector('#discount-status');
const discountTotal = document.querySelector('#discount-total');
let subtotalAmount = 0;
let discountPercent = 0;

function updateDiscountTotal() {
  discountTotal.hidden = !discountPercent || discountForm.hidden;
  if (discountTotal.hidden) return;
  const savings = Math.round(subtotalAmount * discountPercent / 100);
  discountTotal.textContent = `تخفیف ${format.format(discountPercent)}٪ · ${format.format(savings)} تومان | مبلغ پس از تخفیف: ${format.format(subtotalAmount - savings)} تومان`;
}

discountForm.addEventListener('submit', async event => {
  event.preventDefault();
  const button = discountForm.querySelector('button');
  button.disabled = true;
  discountCode.readOnly = true;
  discountPercent = 0;
  updateDiscountTotal();
  discountStatus.textContent = 'در حال بررسی کد…';
  try {
    const response = await fetch('/api/discount', {
      method: 'POST', body: new URLSearchParams({code: discountCode.value.trim()}),
    });
    const result = await response.json();
    discountPercent = response.ok ? result.percent : 0;
    discountStatus.textContent = response.ok ? 'کد تخفیف اعمال شد.' : result.error;
    updateDiscountTotal();
  } catch {
    discountStatus.textContent = 'بررسی کد ممکن نشد. دوباره امتحان کنید.';
  } finally {
    button.disabled = false;
    discountCode.readOnly = false;
  }
});

const format = new Intl.NumberFormat('fa-IR');
const maxQuantity = 99;
let catalog;

function restoreCart() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    const items = Array.isArray(stored.items) ? stored.items : [];
    return {
      items: items.filter(item => item && typeof item.code === 'string' &&
        typeof item.color === 'string' && Number.isInteger(item.quantity) &&
        item.quantity >= 1 && item.quantity <= maxQuantity),
      carrier: [...carrier.options].some(option => option.value === stored.carrier) ? stored.carrier : '',
    };
  } catch {
    return {items:[], carrier:''};
  }
}

const basket = restoreCart();
carrier.value = basket.carrier;

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(basket));
  } catch {
    notice.textContent = 'ذخیرهٔ سبد در این مرورگر در دسترس نیست.';
    notice.hidden = false;
  }
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function colors(product) {
  return [...new Set((product.colors ?? '').split(/[،,]/).map(color => color.trim()).filter(Boolean))];
}

function saleSize(product) {
  return Number(product.pack) || 1;
}

function saleLabel(product) {
  return saleSize(product) > 1 ? 'سری' : 'عدد';
}

function quantityInput(label, value) {
  const input = element('input');
  input.type = 'number';
  input.inputMode = 'numeric';
  input.min = '1';
  input.max = String(maxQuantity);
  input.required = true;
  input.value = String(value);
  input.setAttribute('aria-label', label);
  return input;
}

function quantityStepper(input, onStep) {
  const stepper = element('span', '', 'quantity-stepper');
  for (const [step, symbol, label] of [[1, '+', 'افزایش تعداد'], [-1, '−', 'کاهش تعداد']]) {
    const button = element('button', symbol);
    button.type = 'button';
    button.dataset.step = String(step);
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => {
      const current = input.valueAsNumber;
      const next = Math.min(maxQuantity, Math.max(1, (Number.isFinite(current) ? current : 1) + step));
      input.value = String(next);
      onStep?.(next, button.dataset.step);
    });
    if (step === -1) stepper.append(input);
    stepper.append(button);
  }
  return stepper;
}

function updateCount() {
  count.textContent = format.format(basket.items.reduce((sum, item) => sum + item.quantity, 0));
}

function render() {
  updateCount();
  lines.replaceChildren();
  shipping.hidden = true;
  discountForm.hidden = true;
  updateDiscountTotal();
  total.textContent = '';
  checkoutStatus.hidden = true;
  if (!basket.items.length) {
    lines.append(element('p', 'سبد خرید خالی است.'));
    return;
  }
  if (!catalog) {
    lines.append(element('p', 'برای نمایش قیمت‌های به‌روز، صفحه را دوباره بارگذاری کنید.'));
    return;
  }
  let amount = 0;
  let available = true;
  for (const item of basket.items) {
    const product = catalog.get(item.code);
    const name = product?.name || categoryNames[product?.category]?.[1] || item.code;
    const row = element('div', '', 'cart-row');
    const details = element('section');
    const remove = element('button', 'حذف', 'cart-remove');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'حذف ' + name);
    remove.addEventListener('click', () => {
      basket.items = basket.items.filter(entry => entry !== item);
      persist();
      render();
      dialog.querySelector('button').focus();
    });
    const colorPhoto = item.color && product?.photos?.find(photo => photo.label === item.color)?.url;
    if (product?.image || colorPhoto) {
      const photo = element('img', '', 'cart-product-image');
      photo.src = colorPhoto || product.image;
      photo.alt = colorPhoto ? name + '، ' + item.color : name;
      row.append(photo);
    }
    details.className = 'cart-row-details';
    details.append(element('h3', name));
    if (item.color) details.append(element('p', item.color));
    const options = product ? colors(product) : [];
    const valid = product && (options.length ? options.includes(item.color) : !item.color);
    if (!valid) {
      available = false;
      details.append(element('p', 'این گزینه در کالکشن فعلی موجود نیست.'));
    } else {
      const label = saleLabel(product);
      const subtotal = product.price * saleSize(product) * item.quantity;
      amount += subtotal;
      const summary = element('p', '', 'cart-line-summary');
      summary.append(
        element('span', 'تعداد: ' + format.format(item.quantity) + ' ' + label),
        element('strong', 'مبلغ: ' + format.format(subtotal) + ' تومان'),
      );
      details.append(summary);
      const controls = element('form', '', 'cart-line-edit');
      const quantity = quantityInput('تعداد ' + label + ' ' + name, item.quantity);
      const stepper = quantityStepper(quantity, (next, step) => {
        if (next === item.quantity) return;
        const index = basket.items.indexOf(item);
        item.quantity = next;
        persist();
        render();
        lines.children[index]?.querySelector(`[data-step="${step}"]`)?.focus({preventScroll: true});
      });
      controls.append(element('span', 'تعداد ' + label), stepper);
      let color;
      if (options.length) {
        color = element('select');
        color.setAttribute('aria-label', 'رنگ ' + name);
        for (const option of options) color.add(new Option(option, option));
        color.value = item.color;
        controls.append(color);
      }
      controls.addEventListener('submit', event => {
        event.preventDefault();
        if (!controls.reportValidity()) return;
        const selected = color?.value ?? '';
        if (selected === item.color && quantity.valueAsNumber === item.quantity) return;
        const target = basket.items.find(entry => entry !== item && entry.code === item.code && entry.color === selected);
        const quantitySum = quantity.valueAsNumber + (target?.quantity ?? 0);
        if (quantitySum > maxQuantity) {
          notice.textContent = 'حداکثر تعداد هر گزینه ۹۹ است.';
          notice.hidden = false;
          return;
        }
        if (target) basket.items = basket.items.filter(entry => entry !== target);
        item.quantity = quantitySum;
        item.color = selected;
        persist();
        render();
        dialog.querySelector('button').focus();
      });
      controls.addEventListener('change', () => controls.requestSubmit());
      details.append(controls);
    }
    row.append(details, remove);
    lines.append(row);
  }
  total.textContent = 'جمع کالاها: ' + format.format(amount) + ' تومان';
  shipping.hidden = !available;
  discountForm.hidden = !available;
  subtotalAmount = amount;
  updateDiscountTotal();
}

export function setCatalog(products) {
  catalog = new Map(products.map(product => [product.code, product]));
  if (dialog.open) render();
}

export function purchaseControls(product, {requireColor = false} = {}) {
  const form = element('form', '', 'purchase-controls');
  const options = colors(product);
  const label = saleLabel(product);
  const quantity = quantityInput('تعداد ' + label, 1);
  const submit = element('button', 'افزودن به سبد', 'action');
  let color;
  if (options.length) {
    color = element('select');
    color.setAttribute('aria-label', 'انتخاب رنگ');
    if (requireColor) {
      color.add(new Option('رنگ مورد نظر را انتخاب کنید', ''));
      color.required = true;
      submit.hidden = true;
      color.addEventListener('change', () => { submit.hidden = !color.value; });
    }
    for (const option of options) color.add(new Option(option, option));
    form.append(color);
  }
  const feedback = element('p', '', 'purchase-feedback');
  feedback.setAttribute('role', 'status');
  let feedbackTimer;
  form.append(element('span', label), quantityStepper(quantity), submit, feedback);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const selected = color?.value ?? '';
    const existing = basket.items.find(item => item.code === product.code && item.color === selected);
    const requested = quantity.valueAsNumber;
    const sum = requested + (existing?.quantity ?? 0);
    clearTimeout(feedbackTimer);
    feedback.classList.remove('is-success');
    if (sum > maxQuantity) {
      feedback.textContent = 'حداکثر تعداد هر گزینه ۹۹ است.';
      return;
    }
    if (existing) existing.quantity = sum;
    else basket.items.push({code:product.code, color:selected, quantity:requested});
    persist();
    updateCount();
    feedback.classList.add('is-success');
    feedback.textContent = '✓ به سبد خرید افزوده شد';
    feedbackTimer = setTimeout(() => {
      feedback.textContent = '';
      feedback.classList.remove('is-success');
    }, 3500);
  });
  return form;
}

open.addEventListener('click', () => {
  notice.hidden = true;
  render();
  dialog.showModal();
});
carrier.addEventListener('change', () => {
  basket.carrier = carrier.value;
  checkoutStatus.hidden = true;
  persist();
});
shipping.addEventListener('submit', event => {
  event.preventDefault();
  checkoutStatus.hidden = false;
});
updateCount();
