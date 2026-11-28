import { categoryNames } from './categories.js';

const form = document.querySelector('#product-form');
const { category, image, code, price, name } = Object.fromEntries(
  ['category','image','code','price','name'].map(key => [key, form.elements.namedItem(key)])
);
const preview = document.querySelector('#preview');
const status = document.querySelector('#save-status');
const listStatus = document.querySelector('#list-status');
const list = document.querySelector('#product-list');
const submit = form.querySelector('[type=submit]');
const cancel = form.querySelector('[type=reset]');
const title = document.querySelector('#form-title');
const formatter = new Intl.NumberFormat('fa-IR');
let previewUrl;

for (const [value, [, label]] of Object.entries(categoryNames)) {
  category.add(new Option(label, value));
}

function previewImage(url) {
  if (previewUrl?.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
  previewUrl = url;
  preview.hidden = !url;
  if (url) preview.src = url;
  else preview.removeAttribute('src');
}

image.addEventListener('change', () => {
  if (image.files[0]) previewImage(URL.createObjectURL(image.files[0]));
});

form.addEventListener('reset', () => {
  code.readOnly = false;
  cancel.hidden = true;
  title.textContent = 'ثبت محصول';
  previewImage();
  status.textContent = '';
});

function edit(product) {
  form.reset();
  code.value = product.code;
  code.readOnly = true;
  category.value = product.category;
  price.value = product.price;
  name.value = product.name;
  for (const key of ['fabric','colors','pack','description']) {
    form.elements.namedItem(key).value = product[key] ?? '';
  }
  const sizeInputs = [...form.querySelectorAll('[name="standardSize"]')];
  const labels = {SMALL:'S', MEDIUM:'M', LARGE:'L', 'X LARGE':'XL', 'XXL LARGE':'XXL', '2XL':'XXL'};
  const sizes = (product.sizes ?? '').split(/[،,\/–-]/).map(size => size.trim()).filter(Boolean);
  const canonical = sizes.map(size => labels[size.toUpperCase()] ?? size.toUpperCase());
  const standard = new Set(sizeInputs.map(input => input.value));
  for (const input of sizeInputs) input.checked = canonical.includes(input.value);
  form.elements.namedItem('otherSizes').value = sizes.filter((_, index) => !standard.has(canonical[index])).join('، ');
  cancel.hidden = false;
  title.textContent = 'ویرایش محصول';
  previewImage(product.image);
  form.scrollIntoView({block:'start'});
  name.focus({preventScroll:true});
}

async function refresh() {
  try {
    const response = await fetch('/api/products');
    if (!response.ok) throw new Error();
    const products = await response.json();
    list.replaceChildren(...products.map(product => {
      const row = document.createElement('div');
      const photo = document.createElement('img');
      const caption = document.createElement('div');
      const heading = document.createElement('strong');
      const metadata = document.createElement('p');
      const button = document.createElement('button');
      row.className = 'product-row';
      photo.src = product.image;
      photo.alt = '';
      photo.loading = 'lazy';
      heading.textContent = product.name || categoryNames[product.category][1];
      metadata.textContent = `کد ${product.code} · ${formatter.format(product.price)} تومان`;
      button.type = 'button';
      button.className = 'action small';
      button.textContent = 'ویرایش';
      button.addEventListener('click', () => edit(product));
      caption.append(heading, metadata);
      row.append(photo, caption, button);
      return row;
    }));
    listStatus.textContent = products.length ? '' : 'هنوز محصولی ثبت نشده است.';
  } catch {
    listStatus.textContent = 'دریافت فهرست ممکن نشد. صفحه را دوباره بارگذاری کنید.';
  }
}

function normalizePrice(value) {
  return value.replace(/[۰-۹]/g, digit => '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit))
    .replace(/[٠-٩]/g, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit)).replace(/[٬,\s]/g, '');
}

async function preparePhoto(file) {
  if (['image/jpeg','image/png','image/webp'].includes(file.type) && file.size <= 8 * 1024 * 1024) return file;
  const img = new Image();
  const url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const drawing = canvas.getContext('2d');
    drawing.fillStyle = '#fff';
    drawing.fillRect(0, 0, canvas.width, canvas.height);
    drawing.drawImage(img, 0, 0, canvas.width, canvas.height);
    const jpeg = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .88));
    if (!jpeg) throw new Error();
    return new File([jpeg], 'product.jpg', {type:'image/jpeg'});
  } catch {
    throw new Error('این عکس باز نشد. لطفاً یک عکس JPEG، PNG یا WebP انتخاب کنید.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  submit.disabled = true;
  status.textContent = 'در حال ذخیره…';
  try {
    const data = new FormData(form);
    data.set('price', normalizePrice(price.value));
    data.set('pack', normalizePrice(data.get('pack')));
    const sizes = [...data.getAll('standardSize'), String(data.get('otherSizes') ?? '').trim()].filter(Boolean);
    data.set('sizes', sizes.join('، '));
    data.delete('standardSize');
    data.delete('otherSizes');
    if (image.files.length) {
      if (image.files.length > 7) throw new Error('حداکثر ۷ عکس انتخاب کنید.');
      data.delete('image');
      for (const file of image.files) data.append('image', await preparePhoto(file));
    }
    const response = await fetch('/api/products', {method:'POST', body:data});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    form.reset();
    status.textContent = `محصول با کد ${result.code} در کالکشن ذخیره شد.`;
    await refresh();
  } catch (error) {
    status.textContent = error.message || 'ذخیره نشد. دوباره تلاش کنید.';
  } finally {
    submit.disabled = false;
  }
});

refresh();
