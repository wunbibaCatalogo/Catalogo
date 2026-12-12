/* ==========================================================================
   1. FUNCIONES AUXILIARES Y PROCESAMIENTO DE PRODUCTOS
   ========================================================================== */
const WORD_FIXES = {
  chocker: 'Choker',
  quirurgico: 'Quirúrgico',
  corbatin: 'Corbatín',
  cinturon: 'Cinturón',
  marron: 'Marrón',
  animalprint: 'Animal Print',
  jiraffeprint: 'Jiraffe Print',
  longmandala: 'Long Mandala',
  inlove: 'InLove',
  longsilver: 'Long Silver',
  longwhite: 'Long White'
};

const $ = (id) => document.getElementById(id);

function formatTitle(rawTitle) {
  return rawTitle
    .replace(/\s*10% OFF/i, '')
    .toLowerCase()
    .split(/(\s+|\/|-)/)
    .map((word) => {
      if (WORD_FIXES[word]) return WORD_FIXES[word];
      return word.length > 1 ? word[0].toUpperCase() + word.slice(1) : word;
    })
    .join('')
    .replace(/\s+-\s+/, ' · ');
}

function formatARS(amount) {
  return '$' + amount.toLocaleString('es-AR');
}

function normalizeText(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function buildWhatsAppLink(message) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

// Construimos la lista unificada de productos a partir de RAW_PRODUCTS (data.js)
const PRODUCTS = [];
Object.entries(RAW_PRODUCTS).forEach(([categoryKey, items]) => {
  items.forEach(([rawName, price, imageSlug, isSoldOut = false]) => {
    const isOff = /10% OFF/i.test(rawName);
    const isCombo = /^COMBO/i.test(rawName);
    let name = formatTitle(rawName);
    let subtitle = '';

    if (isCombo) {
      const parts = name.split(' · ');
      name = parts[0];
      subtitle = parts[1] || '';
    }

    PRODUCTS.push({
      id: imageSlug,
      cat: categoryKey,
      raw: rawName,
      name: name,
      sub: subtitle,
      price: price,
      img: `assets/catalogo/${imageSlug}.jpg`,
      off: isOff,
      combo: isCombo,
      soldOut: Boolean(isSoldOut)
    });
  });
});

const getProductById = (id) => PRODUCTS.find((product) => product.id === id);

const ICON_PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>';
const ICON_WA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.5A9 9 0 1 1 21 12z"/></svg>';

/* ==========================================================================
   2. RENDERIZADO DE SECCIONES ESTÁTICAS (MARQUEE, INSTAGRAM, DESTACADOS)
   ========================================================================== */
// Cinta superior
const marqueeTexts = [
  'accesorios & complementos',
  'envíos a todo el país',
  '@wunbi.ba',
  'pedí por whatsapp'
];
$('mq').innerHTML = [...marqueeTexts, ...marqueeTexts, ...marqueeTexts, ...marqueeTexts]
  .map((text) => `<span>${text}</span>`)
  .join('');

// Grilla mini dentro de la tarjeta de perfil de Instagram
const igMiniIndexes = [1, 2, 3, 4, 5, 11];
$('igMini').innerHTML = igMiniIndexes
  .map((postIndex) => {
    const [code, type] = INSTAGRAM_POSTS[postIndex - 1];
    return `
      <a href="https://www.instagram.com/wunbi.ba/${type}/${code}/" target="_blank" rel="noopener">
        <img src="assets/instagram/post-${postIndex}.jpg" alt="Publicación de wunbi.ba" loading="lazy">
      </a>
    `;
  })
  .join('');

// Galería grande de Instagram
const galleryOrder = [1, 3, 5, 2, 4, 7, 8, 6, 10, 9, 11, 12];
$('gal').innerHTML = galleryOrder
  .map((postIndex) => {
    const [code, type] = INSTAGRAM_POSTS[postIndex - 1];
    const reelBadge = type === 'reel'
      ? '<span class="reel"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>'
      : '';

    return `
      <a href="https://www.instagram.com/wunbi.ba/${type}/${code}/" target="_blank" rel="noopener">
        ${reelBadge}
        <img src="assets/instagram/post-${postIndex}.jpg" alt="Publicación de wunbi.ba en Instagram" loading="lazy">
        <span class="lbl">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="5"/>
            <circle cx="12" cy="12" r="4"/>
          </svg>
          Ver en Instagram
        </span>
      </a>
    `;
  })
  .join('');

// Productos destacados (Combos & Off)
$('feat').innerHTML = PRODUCTS
  .filter((product) => product.cat === 'destacados')
  .map((product) => {
    const tagClass = product.combo ? 'tag--combo' : '';
    const tagLabel = product.combo ? 'combo' : '10% off';
    const subtitle = product.sub || (product.off ? 'Precio con 10% de descuento' : '&nbsp;');

    return `
      <div class="fcard">
        <span class="tag ${tagClass}">${tagLabel}</span>
        <div class="pic" data-zoom="${product.id}" tabindex="0" role="button" aria-label="Ver ${product.name}">
          <img src="${product.img}" alt="${product.name}" loading="lazy">
        </div>
        <div class="p-name">${product.name}</div>
        <div class="p-sub">${subtitle}</div>
        <div class="p-row">
          <span class="price">${formatARS(product.price)}</span>
          <button class="add" data-add="${product.id}">${ICON_PLUS}Agregar</button>
        </div>
      </div>
    `;
  })
  .join('');

/* ==========================================================================
   3. CATÁLOGO INTERACTIVO (FILTROS POR CATEGORÍA Y BÚSQUEDA)
   ========================================================================== */
let activeCategory = 'todo';
let searchQuery = '';

const chipsContainer = $('chips');
const chipEntries = [
  ['todo', 'todo', PRODUCTS.length],
  ...Object.entries(CATEGORIES).map(([key, label]) => [
    key,
    label,
    PRODUCTS.filter((p) => p.cat === key).length
  ])
];

chipsContainer.innerHTML = chipEntries
  .map(([key, label, count]) => {
    const activeClass = key === 'todo' ? 'on' : '';
    return `<button class="chip ${activeClass}" data-cat="${key}">${label}<sup>${count}</sup></button>`;
  })
  .join('');

chipsContainer.addEventListener('click', (event) => {
  const chipButton = event.target.closest('.chip');
  if (!chipButton) return;

  activeCategory = chipButton.dataset.cat;
  chipsContainer.querySelectorAll('.chip').forEach((btn) => {
    btn.classList.toggle('on', btn === chipButton);
  });
  renderCatalog(true);
});

$('q').addEventListener('input', (event) => {
  searchQuery = normalizeText(event.target.value.trim());
  renderCatalog(false);
});

function createProductCardHTML(product) {
  const subtitleHTML = product.sub
    ? ` <span style="font-weight:500;color:var(--muted)">· ${product.sub}</span>`
    : '';

  const waText = product.soldOut
    ? `Hola wunbi! Quería consultar si vuelve a entrar el ${product.name}${product.sub ? ` (${product.sub})` : ''}.`
    : `Hola wunbi! Quiero ${product.name}${product.sub ? ` (${product.sub})` : ''} — ${formatARS(product.price)}`;

  const soldOutBadge = product.soldOut
    ? '<span class="sold-badge">Sin stock</span>'
    : '';

  const quickAddOverlay = product.soldOut
    ? ''
    : `<div class="quick"><button class="add" data-add="${product.id}">${ICON_PLUS}Agregar al pedido</button></div>`;

  const mobileAddButton = product.soldOut
    ? ''
    : `<button class="add add-m" data-add="${product.id}" aria-label="Agregar ${product.name} al pedido">${ICON_PLUS}</button>`;

  return `
    <div class="card ${product.soldOut ? 'sold-out' : ''}">
      <div class="pic" data-zoom="${product.id}" tabindex="0" role="button" aria-label="Ver ${product.name}">
        ${soldOutBadge}
        <img src="${product.img}" alt="${product.name}" loading="lazy">
        ${quickAddOverlay}
      </div>
      <div class="p-name">${product.name}${subtitleHTML}</div>
      <div class="p-row">
        <span class="price">${formatARS(product.price)}</span>
        ${mobileAddButton}
        <a class="wa-mini" href="${buildWhatsAppLink(waText)}" target="_blank" rel="noopener">
          ${ICON_WA}<span>${product.soldOut ? 'Consultar stock' : 'Consultar'}</span>
        </a>
      </div>
    </div>
  `;
}

function renderCatalog(shouldScroll) {
  const grid = $('grid');
  const filteredProducts = PRODUCTS.filter((product) => {
    const matchesCategory = activeCategory === 'todo' || product.cat === activeCategory;
    const searchableText = normalizeText(`${product.raw} ${CATEGORIES[product.cat]}`);
    const matchesSearch = !searchQuery || searchableText.includes(searchQuery);
    return matchesCategory && matchesSearch;
  });

  if (!filteredProducts.length) {
    const waSearchUrl = buildWhatsAppLink(`Hola wunbi! Estoy buscando: ${searchQuery}`);
    grid.innerHTML = `
      <div class="empty">
        No encontramos productos con esa búsqueda. Probá con otra palabra o
        <a href="${waSearchUrl}" target="_blank">consultanos por WhatsApp</a>.
      </div>
    `;
    return;
  }

  let html = '';
  if (activeCategory === 'todo' && !searchQuery) {
    Object.keys(CATEGORIES).forEach((catKey) => {
      const categoryItems = filteredProducts.filter((p) => p.cat === catKey);
      html += `<div class="cat-title"><h3 class="limelight">${CATEGORIES[catKey]}</h3></div>`;
      html += categoryItems.map(createProductCardHTML).join('');
    });
  } else {
    html = filteredProducts.map(createProductCardHTML).join('');
  }

  grid.innerHTML = html;

  // Animación escalonada al aparecer las tarjetas
  grid.querySelectorAll('.card').forEach((cardEl, index) => {
    cardEl.style.opacity = 0;
    cardEl.style.transform = 'translateY(18px)';
    setTimeout(() => {
      cardEl.style.opacity = 1;
      cardEl.style.transform = 'none';
    }, 30 + Math.min(index, 16) * 35);
  });

  if (shouldScroll) {
    const catalogTop = $('catalogo').getBoundingClientRect().top + scrollY - 60;
    if (scrollY > catalogTop + 200) {
      scrollTo({ top: catalogTop, behavior: 'smooth' });
    }
  }
}

renderCatalog(false);

/* ==========================================================================
   4. CARRITO DE PEDIDOS (LOCALSTORAGE + DRAWER + WHATSAPP)
   ========================================================================== */
let bag = {};
try {
  bag = JSON.parse(localStorage.getItem('wunbiBag') || '{}') || {};
} catch (error) {
  bag = {};
}

// Limpiar IDs inválidos o cantidades en cero
Object.keys(bag).forEach((id) => {
  const product = getProductById(id);
  if (!product || product.soldOut || !(bag[id] > 0)) {
    delete bag[id];
  }
});

function saveBag() {
  try {
    localStorage.setItem('wunbiBag', JSON.stringify(bag));
  } catch (error) {
    // Ignorar errores de almacenamiento (modo incógnito, etc.)
  }
  renderBag();
}

function syncBodyScrollLock() {
  const isDrawerOpen = $('drawer').classList.contains('on');
  const isLightboxOpen = $('lb').classList.contains('on');
  document.body.classList.toggle('lock', isDrawerOpen || isLightboxOpen);
}

function renderBag() {
  const ids = Object.keys(bag);
  const totalCount = ids.reduce((sum, id) => sum + bag[id], 0);
  const totalPrice = ids.reduce((sum, id) => sum + bag[id] * getProductById(id).price, 0);

  $('bagCount').textContent = totalCount;
  $('bagTotal').textContent = formatARS(totalPrice);

  if (ids.length) {
    $('bagList').innerHTML = ids
      .map((id) => {
        const product = getProductById(id);
        const subtitle = product.sub ? ` · ${product.sub}` : '';
        return `
          <div class="line">
            <img src="${product.img}" alt="">
            <div>
              <b>${product.name}${subtitle}</b>
              <small>${formatARS(product.price)}</small>
              <div class="qty">
                <button data-q="${id}" data-d="-1" aria-label="Quitar uno">−</button>
                <span>${bag[id]}</span>
                <button data-q="${id}" data-d="1" aria-label="Sumar uno">+</button>
              </div>
            </div>
            <button class="rm" data-rm="${id}">quitar</button>
          </div>
        `;
      })
      .join('');
  } else {
    $('bagList').innerHTML = `
      <div class="drawer__empty">
        <span class="limelight">vacío</span>
        Todavía no agregaste productos.<br><br>
        <a href="#catalogo" class="btn btn--line" onclick="closeBag()">Ver catálogo</a>
      </div>
    `;
  }

  const orderLines = ids.map((id) => {
    const product = getProductById(id);
    const sub = product.sub ? ` (${product.sub})` : '';
    return `• ${bag[id]}x ${product.name}${sub} — ${formatARS(product.price * bag[id])}`;
  });

  const fullMessage =
    'Hola wunbi! Quiero hacer este pedido:\n\n' +
    orderLines.join('\n') +
    `\n\nTotal: ${formatARS(totalPrice)}\n\n¿Cómo coordinamos el envío?`;

  const sendButton = $('sendBag');
  sendButton.href = buildWhatsAppLink(fullMessage);
  if (ids.length) {
    sendButton.removeAttribute('disabled');
  } else {
    sendButton.setAttribute('disabled', '');
  }
}

function addToBag(id) {
  bag[id] = (bag[id] || 0) + 1;
  saveBag();

  const badge = $('bagCount');
  badge.classList.remove('bump');
  void badge.offsetWidth; // Reinicia animación CSS
  badge.classList.add('bump');

  showToast(`${getProductById(id).name} agregado a tu pedido`);
}

let toastTimer;
function showToast(message) {
  const toastEl = $('toast');
  toastEl.textContent = message;
  toastEl.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('on'), 2200);
}

// Delegación global de clics para agregar, abrir zoom, cambiar cantidad o quitar
document.addEventListener('click', (event) => {
  const addButton = event.target.closest('[data-add]');
  if (addButton) {
    event.stopPropagation();
    addToBag(addButton.dataset.add);
    addButton.classList.add('ok');
    const originalHTML = addButton.innerHTML;
    addButton.innerHTML = '✓ Agregado';
    setTimeout(() => {
      addButton.classList.remove('ok');
      addButton.innerHTML = originalHTML;
    }, 1300);
    return;
  }

  const zoomTrigger = event.target.closest('[data-zoom]');
  if (zoomTrigger) {
    openLightbox(zoomTrigger.dataset.zoom);
    return;
  }

  const qtyButton = event.target.closest('[data-q]');
  if (qtyButton) {
    const id = qtyButton.dataset.q;
    bag[id] += Number(qtyButton.dataset.d);
    if (bag[id] <= 0) delete bag[id];
    saveBag();
    return;
  }

  const removeButton = event.target.closest('[data-rm]');
  if (removeButton) {
    delete bag[removeButton.dataset.rm];
    saveBag();
  }
});

function openBag() {
  closeMobileMenu();
  $('drawer').classList.add('on');
  $('scrim').classList.add('on');
  syncBodyScrollLock();
  setTimeout(() => $('closeBag').focus(), 50);
}

function closeBag() {
  $('drawer').classList.remove('on');
  $('scrim').classList.remove('on');
  syncBodyScrollLock();
}

$('openBag').onclick = openBag;
$('closeBag').onclick = closeBag;
$('scrim').onclick = closeBag;

renderBag();

/* ==========================================================================
   5. MENÚ MÓVIL Y LIGHTBOX DE PRODUCTO
   ========================================================================== */
const menuBtn = $('menuBtn');
const mobileNav = $('mnav');

function closeMobileMenu() {
  mobileNav.classList.remove('on');
  menuBtn.setAttribute('aria-expanded', 'false');
}

menuBtn.onclick = (event) => {
  event.stopPropagation();
  const isOpen = mobileNav.classList.toggle('on');
  menuBtn.setAttribute('aria-expanded', String(isOpen));
};

mobileNav.addEventListener('click', (event) => {
  if (event.target.closest('a')) closeMobileMenu();
});

document.addEventListener('click', (event) => {
  if (mobileNav.classList.contains('on') && !event.target.closest('#mnav, #menuBtn')) {
    closeMobileMenu();
  }
});

addEventListener('resize', () => {
  if (innerWidth > 1024) closeMobileMenu();
});

// Lightbox de zoom
let currentLightboxId;

function openLightbox(id) {
  const product = getProductById(id);
  currentLightboxId = id;

  $('lbImg').src = product.img;
  $('lbImg').alt = product.name;
  $('lbCat').textContent = product.soldOut
    ? `${CATEGORIES[product.cat]} · Sin stock`
    : CATEGORIES[product.cat];
  $('lbName').textContent = product.name + (product.sub ? ` · ${product.sub}` : '');
  $('lbPrice').textContent = formatARS(product.price);

  const addBtn = $('lbAdd');
  if (product.soldOut) {
    addBtn.textContent = 'Sin stock';
    addBtn.setAttribute('disabled', '');
  } else {
    addBtn.textContent = 'Agregar a mi pedido';
    addBtn.removeAttribute('disabled');
  }

  const waText = product.soldOut
    ? `Hola wunbi! Quería consultar si vuelve a entrar el ${product.name}${product.sub ? ` (${product.sub})` : ''}.`
    : `Hola wunbi! Quiero ${product.name}${product.sub ? ` (${product.sub})` : ''} — ${formatARS(product.price)}`;
  $('lbWa').href = buildWhatsAppLink(waText);

  $('lb').classList.add('on');
  syncBodyScrollLock();
  setTimeout(() => $('lbClose').focus(), 50);
}

function closeLightbox() {
  $('lb').classList.remove('on');
  syncBodyScrollLock();
}

$('lbClose').onclick = closeLightbox;
$('lb').onclick = (event) => {
  if (event.target.id === 'lb') closeLightbox();
};
$('lbAdd').onclick = () => {
  addToBag(currentLightboxId);
  closeLightbox();
};

// Accesibilidad por teclado (Escape y Enter/Espacio)
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeLightbox();
    closeBag();
    closeMobileMenu();
    return;
  }
  if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-zoom]')) {
    event.preventDefault();
    openLightbox(event.target.dataset.zoom);
  }
});

/* ==========================================================================
   6. FORMULARIO DE CONTACTO, FOOTER Y EFECTOS DE SCROLL
   ========================================================================== */
$('form').onsubmit = (event) => {
  event.preventDefault();
  const form = event.target;
  const text = `Hola wunbi! Soy ${form.n.value}.\nConsulta: ${form.t.value}\n\n${form.m.value}`;
  window.open(buildWhatsAppLink(text), '_blank');
};

$('yr').textContent = new Date().getFullYear();

// Efecto glassmorphism en la barra superior al hacer scroll
const navBar = $('nav');
addEventListener(
  'scroll',
  () => navBar.classList.toggle('scrolled', scrollY > 40),
  { passive: true }
);

// Animaciones de aparición al scrollear (Reveal + Stagger)
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const element = entry.target;
      if (element.classList.contains('st')) {
        [...element.children].forEach((child, index) => {
          child.style.transitionDelay = `${index * 90}ms`;
        });
      }
      element.classList.add('in');
      revealObserver.unobserve(element);
    });
  },
  { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
);
document.querySelectorAll('.rv, .st').forEach((el) => revealObserver.observe(el));

// Contadores animados en la banda de estadísticas
const counterObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.querySelectorAll('[data-count]').forEach((counterEl) => {
        const targetValue = Number(counterEl.dataset.count);
        const startTime = performance.now();
        const duration = 1600;

        const animateCounter = (now) => {
          const progress = Math.min(1, (now - startTime) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          counterEl.textContent = Math.round(targetValue * eased).toLocaleString('es-AR');
          if (progress < 1) requestAnimationFrame(animateCounter);
        };
        requestAnimationFrame(animateCounter);
      });
      counterObserver.unobserve(entry.target);
    });
  },
  { threshold: 0.4 }
);
document.querySelectorAll('.band').forEach((el) => counterObserver.observe(el));

// Efecto parallax sutil en la palabra gigante de fondo
const parallaxElements = [...document.querySelectorAll('[data-speed]')];
let isTicking = false;

function updateParallax() {
  parallaxElements.forEach((el) => {
    const parentRect = el.parentElement.getBoundingClientRect();
    const offset = (parentRect.top + parentRect.height / 2 - innerHeight / 2) * Number(el.dataset.speed);
    el.style.transform = `translate3d(0, ${offset}px, 0)`;
  });
  isTicking = false;
}

addEventListener(
  'scroll',
  () => {
    if (!isTicking) {
      requestAnimationFrame(updateParallax);
      isTicking = true;
    }
  },
  { passive: true }
);
updateParallax();


