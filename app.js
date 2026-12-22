(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = document.querySelector('.site-header');
  const updateHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > window.innerHeight * .65);
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();
  const lanyard = document.querySelector('.portfolio-lanyard');
  const sceneBackground = document.querySelector('.sakura-portfolio-background img');
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');

  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('open');
      menuButton.setAttribute('aria-expanded', String(isOpen));
      menuButton.setAttribute('aria-label', isOpen ? 'Tutup navigasi' : 'Buka navigasi');
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      nav.classList.remove('open');
      menuButton.setAttribute('aria-expanded', 'false');
    }));
  }

  if (lanyard) {
    lanyard.addEventListener('pointermove', event => {
      const rect = lanyard.getBoundingClientRect();
      const horizontal = Math.max(-1, Math.min(1, (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)));
      const vertical = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      lanyard.style.transform = `translate3d(${horizontal * 13}px, ${vertical * 7}px, 0) rotate(${horizontal * 11}deg)`;
    });
    lanyard.addEventListener('pointerleave', () => {
      lanyard.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
    });
  }

  if (sceneBackground) {
    let framePending = false;
    const updateScene = () => {
      if (framePending) return;
      framePending = true;
      window.requestAnimationFrame(() => {
        const offset = Math.min(window.scrollY * 0.06, 100);
        const scale = Math.max(1, 1.05 - window.scrollY / 10000);
        sceneBackground.style.transform = `translate3d(0, ${offset}px, 0) scale(${scale})`;
        framePending = false;
      });
    };
    window.addEventListener('scroll', updateScene, {passive: true});
    window.addEventListener('resize', updateScene, {passive: true});
    updateScene();
  }

  // Reveal the real profile photo when the visitor begins scrolling.
  let revealed = false;
  const revealPortrait = () => {
    if (revealed || !document.body.classList.contains('portfolio-home')) return;
    if (window.scrollY > 28) {
      revealed = true;
      document.body.classList.add('photo-revealed', 'energy-burst');
      window.setTimeout(() => document.body.classList.remove('energy-burst'), 1100);
    }
  };
  window.addEventListener('scroll', revealPortrait, {passive:true});
  if (window.scrollY > 28) revealPortrait();

  // Subtle sakura drift, intentionally sparse.
  if (!reduceMotion) {
    const layer = document.querySelector('.sakura-layer');
    if (layer) {
      const positions = [8,22,37,51,67,81,94,31];
      positions.forEach((left, i) => {
        const petal = document.createElement('i');
        petal.className = 'sakura-petal';
        petal.style.setProperty('--left', left + '%');
        petal.style.setProperty('--delay', (-i * 2.6) + 's');
        petal.style.setProperty('--duration', (16 + (i % 5) * 1.8) + 's');
        layer.appendChild(petal);
      });
    }
  }

  // Project category filtering.
  const filterButtons = document.querySelectorAll('.filter-chip');
  const projectCards = document.querySelectorAll('.project-card');
  const emptyFilterState = document.querySelector('.filter-empty');
  filterButtons.forEach(button => button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    filterButtons.forEach(item => item.classList.toggle('active', item === button));
    let visibleCount = 0;
    projectCards.forEach(card => {
      const visible = filter === 'all' || card.dataset.category === filter;
      card.hidden = !visible;
      if (visible) visibleCount += 1;
    });
    if (emptyFilterState) emptyFilterState.hidden = visibleCount > 0;
  }));

  // A destination address is required before the static form can open an email draft.
  const contactRecipient = '';
  const contactForm = document.querySelector('#contact-form');
  const contactStatus = document.querySelector('#contact-status');
  if (contactForm) {
    contactForm.addEventListener('submit', event => {
      event.preventDefault();
      if (!contactRecipient) {
        if (contactStatus) contactStatus.textContent = 'Alamat email penerima perlu ditambahkan sebelum pesan dapat dikirim.';
        return;
      }
      const formData = new FormData(contactForm);
      const subject = `Portfolio message from ${formData.get('name')}`;
      const body = `Nama: ${formData.get('name')}\nEmail: ${formData.get('email')}\n\nPesan:\n${formData.get('message')}`;
      window.location.href = `mailto:${encodeURIComponent(contactRecipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }

  // Active navigation underline follows the visible section.
  const navLinks = [...document.querySelectorAll('.main-nav a')];
  const sections = navLinks.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const active = navLinks.find(link => link.getAttribute('href') === '#' + entry.target.id);
        navLinks.forEach(link => link.classList.toggle('active', link === active));
        const indicator = document.querySelector('.nav-indicator');
        if (indicator && active && window.innerWidth > 760) {
          indicator.style.width = active.offsetWidth + 'px';
          indicator.style.transform = `translateX(${active.offsetLeft}px)`;
        }
      });
    }, {rootMargin:'-35% 0px -55% 0px', threshold:0});
    sections.forEach(section => observer.observe(section));
  }
})();
