import { categoryNames } from './categories.js';
import { purchaseControls, setCatalog } from './cart.js?v=checkout-discount';

const banner = document.querySelector('.video-banner');
if (location.pathname === '/' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const video = banner.querySelector('video');
  video.src = '/assets/minimal-banner.mp4';
  video.play().catch(() => {});
}

const rack = document.querySelector('.rack-items');
const filterBar = document.querySelector('.filters');

for (const [category, [, label]] of Object.entries(categoryNames)) {
  if (['cargo','trousers','outervest'].includes(category)) continue;
  const garment = document.createElement('button');
  garment.type = 'button';
  garment.dataset.category = category;
  garment.setAttribute('aria-label', label);
  garment.setAttribute('aria-pressed', 'false');
  garment.innerHTML = `<span class="garment-images">
    <img class="garment-side" alt="" width="260" height="390" src="/assets/profile-${category}.webp">
    <img class="garment-front" alt="" width="260" height="390" src="/assets/rack-${category}.webp">
  </span>`;
  rack.append(garment);
}

for (const [category, [, label]] of [['all', ['', 'همه']], ...Object.entries(categoryNames)]) {
  const filter = document.createElement('button');
  filter.type = 'button';
  filter.dataset.filter = category;
  filter.textContent = label;
  filter.setAttribute('aria-pressed', String(category === 'all'));
  filterBar.append(filter);
}

const garments = [...document.querySelectorAll('[data-category]')];
const filters = [...document.querySelectorAll('[data-filter]')];
const grid = document.querySelector('#featured');
const catalogMessage = document.querySelector('#catalog-message');
let productFilter = 'all';
let catalogStatus = 'loading';
const productRoute = location.pathname.match(/^\/product\/([^/]+)\/?$/);
const productCode = productRoute ? decodeURIComponent(productRoute[1]) : null;
if (productCode !== null) {
  document.body.classList.add('product-page');
  banner.hidden = true;
  catalogMessage.hidden = false;
  catalogMessage.textContent = 'در حال دریافت محصول…';
}

const englishName = document.querySelector('#category-en');
const persianName = document.querySelector('#category-fa');
const viewCategory = document.querySelector('#view-category');
let selectedCategory = null;

function selectCategory(category) {
  if (category === selectedCategory) return;
  selectedCategory = category;
  const [english, persian] = category
    ? categoryNames[category]
    : ['', 'دسته‌های رگال'];
  englishName.textContent = english;
  englishName.hidden = !category;
  persianName.textContent = persian;
  viewCategory.textContent = category ? 'مشاهده ' + persian : 'مشاهده کالکشن';
  for (const garment of garments) {
    garment.setAttribute('aria-pressed', garment.dataset.category === category);
  }
}

function filterCollection(category) {
  productFilter = category;
  const products = [...grid.querySelectorAll('[data-product]')];
  for (const product of products) {
    product.hidden = category !== 'all' && product.dataset.product !== category;
  }
  const empty = products.every(product => product.hidden);
  catalogMessage.hidden = !empty && catalogStatus !== 'error';
  catalogMessage.textContent = catalogStatus === 'error'
    ? 'دریافت محصولات ثبت‌شده ممکن نشد. صفحه را دوباره بارگذاری کنید.'
    : catalogStatus === 'loading' ? 'در حال دریافت محصولات…' : 'هنوز محصولی در این دسته ثبت نشده است.';
  for (const filter of filters) {
    filter.setAttribute('aria-pressed', filter.dataset.filter === category);
  }
}

for (const garment of garments) {
  const category = garment.dataset.category;
  garment.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') selectCategory(category);
  });
  garment.addEventListener('click', () => selectCategory(category));
  garment.addEventListener('focus', () => selectCategory(category));
}

for (const filter of filters) {
  filter.addEventListener('click', () => filterCollection(filter.dataset.filter));
}

viewCategory.addEventListener('click', () => filterCollection(selectedCategory ?? 'all'));


const colorShades = {
  'مشکی': '#181818', 'سفید': '#ffffff', 'استخوانی': '#f0e8d3',
  'کرم': '#dbccb2', 'بی ام اس کرم': '#caba9f', 'بژ': '#ceb99a',
  'سبز': '#454c32', 'زیتونی': '#606343', 'یشمی': '#305649',
  'طوسی': '#888888', 'طوسی روشن': '#b9b9b9', 'طوسی تیره': '#42494b',
  'ملانژ': '#a4a4a4', 'زغالی': '#353535', 'دودی': '#414143', 'سرمه ای': '#202944',
  'آبی': '#4573a5', 'آبی روشن': '#a2bed6', 'قرمز': '#a52d34',
  'آجری': '#a6543c', 'قهوه ای': '#6b4634', 'شکلاتی': '#49312a',
  'خاکی': '#a69574', 'شتری': '#b58a56', 'صورتی': '#d59ba8',
  'بنفش': '#755b8a', 'زرد': '#d6af43', 'خردلی': '#ac8732',
};

function normalizeColor(name) {
  return name.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\s\u200c]+/g, ' ').trim();
}

function colorSwatches(product, selectColor, name) {
  const colors = new Map((product.colors ?? '').split(/[،,]/)
    .map(label => [normalizeColor(label), label.trim()]).filter(([key]) => key));
  if (!colors.size) return null;

  const group = document.createElement('div');
  group.className = 'color-swatches';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'رنگ‌بندی ' + name);
  const row = document.createElement('div');
  row.className = 'swatch-row';
  const status = document.createElement('span');
  status.className = 'swatch-status';
  status.setAttribute('aria-live', 'polite');
  for (const [key, label] of colors) {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = label;
    button.dataset.color = key;
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-pressed', 'false');
    const shade = colorShades[key] ?? colorShades[key.split(' ')[0]];
    if (shade) button.style.setProperty('--swatch', shade);
    else button.textContent = label.slice(0, 1);

    button.addEventListener('click', () => selectColor(key, label));
    row.append(button);
  }
  group.append(row, status);
  return group;
}

function productSlideshow(product, link, photo, name) {
  const slides = product.photos?.length ? product.photos : [{url: product.image}];
  const frame = document.createElement('section');
  frame.className = 'product-slideshow';
  frame.setAttribute('aria-label', 'عکس‌های ' + name);
  frame.append(link);
  let current = 0;
  const dots = [];

  function updateColor(key, label) {
    if (!swatches) return;
    for (const button of swatches.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.color === key));
    }
    swatches.querySelector('.swatch-status').textContent = label;
  }

  function show(index) {
    current = (index + slides.length) % slides.length;
    for (const [position, dot] of dots.entries()) {
      dot.setAttribute('aria-pressed', String(position === current));
    }
    const {url, label} = slides[current];
    photo.src = url;
    photo.alt = label ? name + '، ' + label : name;
    const key = normalizeColor(label ?? '');
    updateColor(key, label ?? '');
  }

  const swatches = colorSwatches(product, (key, label) => {
    const index = slides.findIndex(item => normalizeColor(item.label ?? '') === key);
    if (index >= 0) show(index);
    else updateColor(key, label + ' · عکس جداگانه ندارد');
  }, name);

  if (slides.length > 1) {
    const pagination = document.createElement('nav');
    pagination.className = 'slide-dots';
    pagination.setAttribute('aria-label', 'انتخاب عکس ' + name);
    for (const [index, item] of slides.entries()) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', item.label || 'عکس ' + (index + 1));
      dot.setAttribute('aria-pressed', String(index === current));
      dot.addEventListener('click', () => show(index));
      dots.push(dot);
      pagination.append(dot);
    }
    frame.append(pagination);

    let start;
    let swiped = false;
    link.addEventListener('pointerdown', event => {
      swiped = false;
      if (event.pointerType !== 'mouse' && event.isPrimary) start = event;
    });
    link.addEventListener('pointercancel', () => { start = null; });
    link.addEventListener('pointerup', event => {
      if (!start || start.pointerId !== event.pointerId) return;
      const dx = event.clientX - start.clientX;
      const dy = event.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) < 28 || Math.abs(dx) <= Math.abs(dy)) return;
      swiped = true;
      show(current + (dx > 0 ? 1 : -1));
    });
    link.addEventListener('click', event => {
      if (swiped && event.detail > 0) event.preventDefault();
      swiped = false;
    });
  }
  return swatches ? [frame, swatches] : [frame];
}

async function loadProducts() {
  const price = new Intl.NumberFormat('fa-IR');
  try {
    const response = await fetch('/api/products');
    if (!response.ok) throw new Error('Could not load products');
    const products = await response.json();
    const visibleProducts = productCode === null ? products : products.filter(product => product.code === productCode);
    const cards = visibleProducts.map(product => {
      const card = document.createElement('article');
      const photo = document.createElement('img');
      const caption = document.createElement('div');
      const title = document.createElement('h3');
      const details = document.createElement('p');
      card.dataset.product = product.category;
      card.id = "product-" + product.code;
      photo.src = product.image;
      photo.alt = product.name || categoryNames[product.category][1];
      photo.loading = 'lazy';
      title.textContent = product.name || categoryNames[product.category][1];
      details.textContent = product.code.startsWith('digify-')
        ? `قیمت دیجیفای: ${price.format(product.price)}${product.sourceMax > product.price ? ' تا ' + price.format(product.sourceMax) : ''} تومان`
        : `هر عدد ${price.format(product.price)} تومان`;
      caption.append(title, details);
      if (productCode === null) {
        const link = document.createElement('a');
        link.className = 'product-summary';
        link.href = '/product/' + encodeURIComponent(product.code);
        if (product.pack) {
          const pack = document.createElement('p');
          pack.textContent = `سری ${price.format(Number(product.pack))} تایی`;
          caption.append(pack);
        }
        link.append(photo);
        const captionLink = document.createElement('a');
        captionLink.className = 'product-summary';
        captionLink.href = link.href;
        captionLink.append(caption);
        card.append(...productSlideshow(product, link, photo, title.textContent), captionLink);
        return card;
      }
      document.title = title.textContent + ' | مینیمال';
      card.append(photo, caption);
      const isFitPhoto = label => /^(تنخور|تن خور|روی مدل)$/.test(normalizeColor(label ?? ''));
      const needsColor = Boolean(product.colors && product.photos?.some(item => isFitPhoto(item.label)));
      const purchase = product.code.startsWith('digify-') ? null : purchaseControls(product, {requireColor: needsColor});
      const colorSelect = purchase?.querySelector('select');
      function selectPhotoColor(item) {
        if (!colorSelect || !needsColor) return;
        const key = normalizeColor(item.label ?? '');
        const option = [...colorSelect.options].find(entry => normalizeColor(entry.value) === key);
        if (!option && !isFitPhoto(item.label)) return;
        colorSelect.value = option?.value ?? '';
        colorSelect.dispatchEvent(new Event('change'));
      }
      if (product.photos?.length) selectPhotoColor(product.photos[0]);
      if (product.photos?.length > 1) {
        const gallery = document.createElement('nav');
        gallery.className = 'product-gallery';
        gallery.setAttribute('aria-label', 'عکس‌های ' + title.textContent);
        for (const [index, item] of product.photos.entries()) {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = item.label || `عکس ${price.format(index + 1)}`;
          button.setAttribute('aria-pressed', String(index === 0));
          button.addEventListener('click', () => {
            photo.src = item.url;
            selectPhotoColor(item);
            photo.alt = title.textContent + '، ' + button.textContent;
            for (const other of gallery.children) other.setAttribute('aria-pressed', String(other === button));
          });
          gallery.append(button);
        }
        photo.className = 'gallery-cover';
        card.append(gallery);
      }
      const specs = [
        ['کد محصول', product.code], ['توضیحات', product.description], ['پارچه', product.fabric], ['رنگ‌بندی', product.colors], ['سایز', product.sizes],
        ['سری', product.pack && `${price.format(Number(product.pack))}تایی · ${price.format(product.price * Number(product.pack))} تومان`],
      ];
      const specList = document.createElement('dl');
      specList.className = 'product-specs';
      for (const [label, value] of specs) {
        if (!value) continue;
        const term = document.createElement('dt');
        const description = document.createElement('dd');
        term.textContent = label;
        description.textContent = value;
        specList.append(term, description);
      }
      if (specList.children.length) card.append(specList);
      if (product.code.startsWith('digify-')) {
        const note = document.createElement('p');
        note.textContent = product.sourceStock === '0' ? 'ناموجود در دیجیفای' : 'برای سفارش عمده، موجودی و تعداد در سری را استعلام کنید.';
        card.append(note);
      } else {
        card.append(purchase);
      }
      return card;
    });
    grid.prepend(...cards);
    setCatalog(products);
    catalogStatus = 'ready';
  } catch {
    catalogStatus = 'error';
  }
  if (productCode !== null) {
    catalogMessage.hidden = grid.children.length > 0;
    catalogMessage.textContent = catalogStatus === 'error'
      ? 'دریافت مشخصات محصول ممکن نشد. صفحه را دوباره بارگذاری کنید.'
      : 'این محصول یافت نشد.';
    return;
  }
  filterCollection(productFilter);
  if (location.hash.startsWith('#product-')) {
    const card = [...grid.children].find(item => '#' + encodeURI(item.id) === location.hash);
    if (card) {
      filterCollection(card.dataset.product);
      card.scrollIntoView({block:'start'});
    }
  }
}
loadProducts();
