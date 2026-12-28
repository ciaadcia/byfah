(() => {
  const background = document.querySelector('#background-image');
  const lanyard = document.querySelector('.lanyard');
  const header = document.querySelector('.site-header');
  const canvas = document.querySelector('#petals');
  const context = canvas?.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let queued = false;
  const update = () => {
    header?.classList.toggle('is-scrolled', window.scrollY > window.innerHeight * 0.65);
    if (background) {
      // Sink the first landscape as the foreground rises into view.
      const y = reducedMotion ? 0 : Math.min(Math.max(0, window.scrollY) * 0.18, window.innerHeight * 0.12);
      background.style.transform = `translate3d(0, ${y}px, 0) scale(1.06)`;
    }
    queued = false;
  };

  const scheduleUpdate = () => {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(update);
  };

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  if (background) update();

  if (lanyard) {
    lanyard.addEventListener('pointermove', (event) => {
      const rect = lanyard.getBoundingClientRect();
      const horizontal = Math.max(-1, Math.min(1, (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)));
      const vertical = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      const rotation = horizontal * 12;
      const shiftX = horizontal * 14;
      const shiftY = vertical * 8;
      lanyard.style.transform = `translate3d(${shiftX}px, ${shiftY}px, 0) rotate(${rotation}deg)`;
    });

    lanyard.addEventListener('pointerleave', () => {
      lanyard.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
    });
  }

  const portfolioFilters = document.querySelectorAll('.portfolio-filter');
  const portfolioCards = document.querySelectorAll('.portfolio-card[data-category]');
  document.querySelectorAll('.drag-scroll').forEach((track) => {
    let startX = 0;
    let startScroll = 0;
    let pointerId = null;
    let dragging = false;
    let suppressClick = false;

    track.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      pointerId = event.pointerId;
      startX = event.clientX;
      startScroll = track.scrollLeft;
      dragging = false;
      suppressClick = false;
    });
    window.addEventListener('pointermove', (event) => {
      if (event.pointerId !== pointerId) return;
      const distance = event.clientX - startX;
      if (!dragging && Math.abs(distance) < 6) return;
      if (!dragging) {
        dragging = true;
        suppressClick = true;
        track.classList.add('is-dragging');
        track.setPointerCapture(event.pointerId);
      }
      event.preventDefault();
      track.scrollLeft = startScroll - distance;
    });
    const endDrag = (event) => {
      if (event.pointerId !== pointerId) return;
      if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
      pointerId = null;
      dragging = false;
      track.classList.remove('is-dragging');
      if (suppressClick) window.setTimeout(() => { suppressClick = false; }, 0);
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    track.addEventListener('click', (event) => {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
    }, true);
    track.addEventListener('dragstart', (event) => event.preventDefault());
    track.addEventListener('keydown', (event) => {
      if (event.target !== track || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      track.scrollBy({ left: event.key === 'ArrowRight' ? 320 : -320, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  });
  portfolioFilters.forEach((button) => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      portfolioFilters.forEach((item) => item.classList.toggle('is-active', item === button));
      portfolioCards.forEach((card) => {
        const categories = (card.dataset.category || '').split(/\s+/);
        card.hidden = filter !== 'all' && !categories.includes(filter);
      });
      document.querySelector('.portfolio-grid')?.scrollTo({ left: 0 });
    });
  });
  document.querySelectorAll('[data-open-filter]').forEach((link) => {
    link.addEventListener('click', () => {
      const filter = link.dataset.openFilter;
      [...portfolioFilters].find((button) => button.dataset.filter === filter)?.click();
    });
  });

  const contactForm = document.querySelector('#contact-form');
  const contactStatus = document.querySelector('#contact-status');
  if (contactForm) {
    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (contactStatus) {
        contactStatus.textContent = 'Alamat email penerima perlu ditambahkan sebelum pesan dapat dikirim.';
      }
    });
  }

  if (!canvas || !context || reducedMotion) return;

  let width = 0;
  let height = 0;
  const colors = ['#d6bff0', '#c8afe7', '#e8d9f7', '#b99bdc'];
  const petals = [];

  const resizeCanvas = () => {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  };

  const makePetal = (randomY = true) => ({
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -12,
    size: 3 + Math.random() * 4,
    fall: 0.7 + Math.random() * 1.1,
    drift: -0.35 + Math.random() * 0.7,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.025,
    sway: Math.random() * 1.1,
    phase: Math.random() * Math.PI * 2,
    color: colors[Math.floor(Math.random() * colors.length)]
  });

  resizeCanvas();
  for (let i = 0; i < 24; i++) petals.push(makePetal());

  const drawPetals = () => {
    context.clearRect(0, 0, width, height);
    for (let i = 0; i < petals.length; i++) {
      const petal = petals[i];
      petal.y += petal.fall;
      petal.phase += 0.018;
      petal.x += petal.drift + Math.sin(petal.phase) * petal.sway * 0.35;
      petal.angle += petal.spin;

      if (petal.y > height + 12 || petal.x < -18 || petal.x > width + 18) {
        petals[i] = makePetal(false);
        continue;
      }

      context.save();
      context.translate(petal.x, petal.y);
      context.rotate(petal.angle);
      context.fillStyle = petal.color;
      context.beginPath();
      context.ellipse(0, 0, petal.size, petal.size * 0.56, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    window.requestAnimationFrame(drawPetals);
  };

  window.addEventListener('resize', resizeCanvas, { passive: true });
  drawPetals();
})();
