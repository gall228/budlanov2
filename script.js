/* ============================================================
   Никита Шарпан — мужской фотограф. Логика сайта.
   ============================================================ */

// 1. Мобильное меню (бургер)
const burger = document.getElementById('burger');
const nav = document.getElementById('nav');

if (burger && nav) {
  const closeMenu = () => {
    nav.classList.remove('is-open');
    burger.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
  };

  burger.addEventListener('click', () => {
    const opened = nav.classList.toggle('is-open');
    burger.classList.toggle('is-open', opened);
    burger.setAttribute('aria-expanded', String(opened));
  });

  nav.addEventListener('click', (event) => {
    if (event.target.closest('.nav__link')) closeMenu();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      closeMenu();
      burger.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (!nav.classList.contains('is-open')) return;
    if (event.target.closest('#nav') || event.target.closest('#burger')) return;
    closeMenu();
  });
}

// 2. Подсветка активного пункта меню при прокрутке
const links = [...document.querySelectorAll('.nav__link')];
const sections = links
  .map((link) => {
    const href = link.getAttribute('href');
    if (href && !href.startsWith('#') && !href.includes('#')) return null;
    return document.querySelector(href.split('#').pop() === '' ? 'body' : href);
  })
  .filter(Boolean);

const setActive = () => {
  if (!sections.length || !window.location.pathname.includes('index.html') && window.location.pathname !== '/') return;

  const header = document.querySelector('.header');
  const offset = (header ? header.offsetHeight : 64) + 24;
  const fromTop = window.scrollY + offset;

  let current = sections[0];
  for (const section of sections) {
    if (section && section.offsetTop <= fromTop) current = section;
  }

  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
    current = sections[sections.length - 1];
  }

  links.forEach((link) => {
    const isActive = current && link.getAttribute('href').includes(current.id);
    link.classList.toggle('is-active', isActive);
    if (isActive) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
};

window.addEventListener('scroll', setActive, { passive: true });
window.addEventListener('resize', setActive);
setActive();

// 3. Кнопка «наверх»
const toTop = document.getElementById('toTop');
if (toTop) {
  window.addEventListener('scroll', () => {
    toTop.classList.toggle('is-visible', window.scrollY > 500);
  }, { passive: true });

  toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// 4. Текущий год в подвале
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// 5. Слайдер в герое
(() => {
  const slider = document.getElementById('heroSlider');
  if (!slider) return;

  const track = slider.querySelector('.hero-slider__track');
  if (!track) return;

  const slides = [...track.children];
  if (!slides.length) return;

  const hasMultiple = slides.length > 1;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (hasMultiple) {
    const firstClone = slides[0].cloneNode(true);
    const lastClone = slides[slides.length - 1].cloneNode(true);
    firstClone.dataset.clone = 'true';
    lastClone.dataset.clone = 'true';
    firstClone.setAttribute('aria-hidden', 'true');
    lastClone.setAttribute('aria-hidden', 'true');
    track.appendChild(firstClone);
    track.insertBefore(lastClone, slides[0]);
  }

  const all = [...track.children];
  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;

  let index = hasMultiple ? 1 : 0; 
  let slideW = 0;
  let baseOffset = 0;
  let animating = false;
  let settleTimer = 0;
  let paused = false;

  const measure = () => {
    const firstReal = all[hasMultiple ? 1 : 0];
    slideW = firstReal.getBoundingClientRect().width;
    baseOffset = (slider.clientWidth - slideW) / 2;
  };

  const apply = (animate = true) => {
    track.style.transition = animate ? '' : 'none';
    const x = baseOffset - index * (slideW + gap);
    track.style.transform = `translate3d(${x}px, 0, 0)`;

    if (!animate) {
      void track.offsetWidth;
      track.style.transition = '';
    }
  };

  const normalize = () => {
    if (!hasMultiple || !all[index]?.dataset.clone) return;
    index = index === all.length - 1 ? 1 : all.length - 2;
  };

  const settle = () => {
    if (!animating) return;
    const wasClone = Boolean(all[index]?.dataset.clone);
    normalize();
    if (wasClone) apply(false);

    animating = false;
    clearTimeout(settleTimer);
  };

  const step = (dir) => {
    if (!hasMultiple || animating) return;
    animating = true;
    index += dir;
    apply(!reduceMotion);

    if (reduceMotion) {
      settle();
      return;
    }

    clearTimeout(settleTimer);
    settleTimer = window.setTimeout(settle, 700);
  };

  track.addEventListener('transitionend', (event) => {
    if (event.target === track && event.propertyName === 'transform') settle();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    const rect = slider.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= window.innerHeight) return;
    event.preventDefault();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  });

  let startX = null;
  let startY = null;

  slider.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    startX = event.clientX;
    startY = event.clientY;
  });

  const endSwipe = (event) => {
    if (startX === null) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      step(dx < 0 ? 1 : -1);
    }
    startX = null;
    startY = null;
  };

  window.addEventListener('pointerup', endSwipe);
  window.addEventListener('pointercancel', () => { startX = null; startY = null; });

  const pause = () => { paused = true; };
  const resume = () => { paused = false; };

  slider.addEventListener('focusin', pause);
  slider.addEventListener('focusout', resume);
  document.addEventListener('visibilitychange', () => { paused = document.hidden; });

  if (!reduceMotion && hasMultiple) {
    setInterval(() => {
      if (!paused && !animating) step(1);
    }, 3000);
  }

  const onResize = () => {
    normalize();
    measure();
    apply(false);
  };

  window.addEventListener('resize', onResize);
  window.addEventListener('load', onResize);

  measure();
  apply(false);
})();

// 6. Модальное окно заказа
(() => {
  const modal = document.getElementById('orderModal');
  if (!modal) return;

  const openBtns = document.querySelectorAll('.open-modal-btn');
  const closeBtn = modal.querySelector('.modal__close');
  const overlay = modal.querySelector('.modal__overlay');
  const form = document.getElementById('orderForm');
  const nameInput = document.getElementById('modalName');
  const messageInput = document.getElementById('modalMessage'); // НОВОЕ ПОЛЕ

  openBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      modal.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      setTimeout(() => { if (nameInput) nameInput.focus(); }, 300);
    });
  });

  const closeModal = () => {
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
  };

  closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', closeModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const selectedService = form.querySelector('input[name="service"]:checked').value;
    const name = nameInput.value.trim();
    const message = messageInput ? messageInput.value.trim() : '';
    
    const isRu = document.documentElement.lang === 'ru';
    
    let msg = isRu 
      ? `Спасибо, ${name}!\n\nВаша заявка на съёмку в формате "${selectedService}" успешно отправлена.`
      : `Thank you, ${name}!\n\nYour request for the "${selectedService}" photoshoot has been successfully sent.`;

    if (message) {
      msg += isRu ? `\n\nВаше сообщение: "${message}"` : `\n\nYour message: "${message}"`;
    }

    msg += isRu ? `\n\nЯ свяжусь с вами в ближайшее время.` : `\n\nI will contact you soon.`;
      
    alert(msg);
    form.reset();
    closeModal();
  });
})();


// ============================================================
// 7. ЛОГИКА ПЕРЕВОДА (i18n) И ПАНЕЛЬ ДОСТУПНОСТИ (A11Y)
// ============================================================

const translations = {
  ru: {
    "nav_home": "Главная",
    "nav_about": "Обо мне",
    "nav_portfolio": "Портфолио",
    "nav_services": "Услуги",
    "nav_reviews": "Отзывы",
    "nav_contacts": "Контакты",
    "hero_role": "Мужской фотограф в Москве",
    "hero_btn": "Обо мне",
    "back_home": "На главную",
    "portfolio_title": "Портфолио",
    "services_title": "Услуги",
    "reviews_title": "Отзывы",
    "about_facts_title": "Хаотичные факты обо мне",
    "about_shoot_title": "Что я снимаю",
    "cta_btn": "Написать мне",
    "footer_disclaimer": "Данный сайт разработан в рамках учебного процесса и является учебным проектом.",
    "footer_meta": "*Meta (Instagram) признана экстремистской организацией и запрещена на территории РФ.",
    "a11y_title": "Доступность",
    "a11y_speak": "Озвучить текст",
    "a11y_stop": "Остановить",
    "a11y_font_up": "A+",
    "a11y_font_down": "A-",
    "a11y_lang": "Язык:"
  },
  en: {
    "nav_home": "Home",
    "nav_about": "About me",
    "nav_portfolio": "Portfolio",
    "nav_services": "Services",
    "nav_reviews": "Reviews",
    "nav_contacts": "Contacts",
    "hero_role": "Male photographer in Moscow",
    "hero_btn": "About me",
    "back_home": "Back to home",
    "portfolio_title": "Portfolio",
    "services_title": "Services",
    "reviews_title": "Reviews",
    "about_facts_title": "Chaotic facts about me",
    "about_shoot_title": "What I shoot",
    "cta_btn": "Write to me",
    "footer_disclaimer": "This website was developed as part of an educational process and is a student project.",
    "footer_meta": "*Meta (Instagram) is recognized as an extremist organization and is banned in the Russian Federation.",
    "a11y_title": "Accessibility",
    "a11y_speak": "Read page",
    "a11y_stop": "Stop",
    "a11y_font_up": "A+",
    "a11y_font_down": "A-",
    "a11y_lang": "Language:"
  }
};

let currentLang = localStorage.getItem('siteLang') || 'ru';
let currentFontSize = parseInt(localStorage.getItem('siteFontSize')) || 18;

const applyLanguage = (lang) => {
  currentLang = lang;
  localStorage.setItem('siteLang', lang);
  document.documentElement.lang = lang;

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (translations[lang] && translations[lang][key]) {
      el.textContent = translations[lang][key];
    }
  });

  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.lang === lang);
  });
};

const applyFontSize = (size) => {
  currentFontSize = Math.max(14, Math.min(24, size));
  localStorage.setItem('siteFontSize', currentFontSize);
  document.documentElement.style.setProperty('--base-font-size', currentFontSize + 'px');
};

document.addEventListener('DOMContentLoaded', () => {
  applyLanguage(currentLang);
  applyFontSize(currentFontSize);

  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => applyLanguage(btn.dataset.lang));
  });

  const a11yBtn = document.getElementById('a11yBtn');
  const a11yPanel = document.getElementById('a11yPanel');
  if (a11yBtn && a11yPanel) {
    a11yBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = a11yPanel.classList.toggle('is-open');
      a11yBtn.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('click', (e) => {
      if (!a11yPanel.contains(e.target) && !a11yBtn.contains(e.target)) {
        a11yPanel.classList.remove('is-open');
        a11yBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  let utterance = null;
  const speakBtn = document.getElementById('a11ySpeak');
  const stopBtn = document.getElementById('a11yStop');

  if (speakBtn) {
    speakBtn.addEventListener('click', () => {
      window.speechSynthesis.cancel();
      const mainContent = document.getElementById('main-content');
      const textToRead = mainContent ? mainContent.innerText : document.body.innerText;
      utterance = new SpeechSynthesisUtterance(textToRead);
      utterance.lang = currentLang === 'ru' ? 'ru-RU' : 'en-US';
      utterance.rate = 1;
      window.speechSynthesis.speak(utterance);
    });
  }

  if (stopBtn) {
    stopBtn.addEventListener('click', () => {
      window.speechSynthesis.cancel();
    });
  }

  const fontInc = document.getElementById('a11yFontInc');
  const fontDec = document.getElementById('a11yFontDec');
  
  if (fontInc) fontInc.addEventListener('click', () => applyFontSize(currentFontSize + 2));
  if (fontDec) fontDec.addEventListener('click', () => applyFontSize(currentFontSize - 2));
});