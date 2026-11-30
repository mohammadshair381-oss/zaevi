/**
 * ==========================================================================
 * ZAEVI — Motion
 * Refined motion for the Maison theme: a cursor ring that follows the pointer (the
 * normal cursor stays visible), buttons that lean towards the pointer, a soft veil
 * between pages, parallax on large photographs, headlines that rise into place, a
 * hairline that tracks scroll progress, a serif band that moves with the scroll, and
 * small confirmations for the bag and the wishlist. Everything stops for visitors who
 * prefer reduced motion.
 * ==========================================================================
 */

(function () {
  'use strict';

  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  // =========================================================================
  // 1. Luxury Custom Cursor
  // =========================================================================
  function initLuxuryCursor() {
    if (prefersReducedMotion || isTouchDevice) return;

    let dot = document.getElementById('zaevi-cursor-dot');
    let ring = document.getElementById('zaevi-cursor-ring');

    if (!dot) {
      dot = document.createElement('div');
      dot.id = 'zaevi-cursor-dot';
      document.body.appendChild(dot);
    }

    if (!ring) {
      ring = document.createElement('div');
      ring.id = 'zaevi-cursor-ring';
      document.body.appendChild(ring);
    }

    document.body.classList.add('has-custom-cursor');

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let isVisible = false;

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      dot.style.transform = `translate(${mouseX}px, ${mouseY}px) translate(-50%, -50%)`;

      if (!isVisible) {
        dot.style.opacity = '1';
        ring.style.opacity = '1';
        isVisible = true;
      }
    }, { passive: true });

    // Smooth lerp loop for outer ring
    function renderCursor() {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;

      ring.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%, -50%)`;
      requestAnimationFrame(renderCursor);
    }
    requestAnimationFrame(renderCursor);

    // Hover scale & magnetic snap
    document.addEventListener('mouseover', (e) => {
      const target = e.target.closest('a, button, input, select, textarea, .product, .size-btn, [role="button"], .hero-3d-btn');
      if (target) {
        ring.classList.add('is-hovering');
      } else {
        ring.classList.remove('is-hovering');
      }
    });

    document.addEventListener('mousedown', () => {
      ring.classList.add('is-clicking');
    });

    document.addEventListener('mouseup', () => {
      ring.classList.remove('is-clicking');
    });

    document.addEventListener('mouseleave', () => {
      dot.style.opacity = '0';
      ring.style.opacity = '0';
      isVisible = false;
    });
  }

  // =========================================================================
  // 2. Cinematic Page Veil Transition
  // =========================================================================
  function initPageVeil() {
    let veil = document.getElementById('zaevi-page-veil');
    if (!veil) {
      veil = document.createElement('div');
      veil.id = 'zaevi-page-veil';
      veil.innerHTML = `
        <img class="veil-monogram" src="assets/zaevi-icon.png" alt="ZAEVI">
        <div class="veil-line"></div>
      `;
      document.body.appendChild(veil);
    }

    let veilSafetyTimer = null;

    function dismissVeil() {
      if (veilSafetyTimer) {
        clearTimeout(veilSafetyTimer);
        veilSafetyTimer = null;
      }
      veil.classList.remove('active');
    }

    // Intercept internal link navigations for seamless couture fade
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0) return;
      const link = e.target.closest('a[href]');
      if (!link || link.hasAttribute('download')) return;

      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || link.target === '_blank') return;
      if (href.startsWith('http') && !href.startsWith(window.location.origin)) return;

      // Do not intercept if modifier keys are pressed
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      e.preventDefault();
      veil.classList.add('active');

      // Fail-safe watchdog: dismiss after 2500ms if navigation fails or is aborted
      if (veilSafetyTimer) clearTimeout(veilSafetyTimer);
      veilSafetyTimer = setTimeout(dismissVeil, 2500);

      setTimeout(() => {
        window.location.href = href;
      }, 220);
    });

    // Fade out veil on initial page entrance and back/forward cache
    window.addEventListener('pageshow', dismissVeil);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) dismissVeil();
    });
  }

  // =========================================================================
  // 3. Magnetic Button Micro-Interactions
  // =========================================================================
  function initMagneticButtons() {
    if (prefersReducedMotion || isTouchDevice) return;

    const targets = document.querySelectorAll('.button--primary, .hero-cta, .checkout, .add, .house-cta, .tile-cta');

    targets.forEach((btn) => {
      if (btn.__hasMagnetic) return;
      btn.__hasMagnetic = true;

      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - (rect.left + rect.width / 2);
        const y = e.clientY - (rect.top + rect.height / 2);

        // Clamp the pull so wide buttons (Add to bag, Checkout) don't drift out from under the cursor.
        const clamp = (v) => Math.max(-6, Math.min(6, v * 0.14));
        btn.style.transform = `translate(${clamp(x)}px, ${clamp(y)}px)`;
      });

      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  // =========================================================================
  // 4. Bag confirmation
  // =========================================================================
  function triggerFlyToBag(sourceEl) {
    if (prefersReducedMotion) return;

    const bagIcon = document.querySelector('.bagnum') || document.querySelector('[data-cart]');
    if (!bagIcon) return;

    // A quiet confirmation: the bag count swells once.
    bagIcon.animate([
      { transform: 'scale(1)' },
      { transform: 'scale(1.3)' },
      { transform: 'scale(1)' },
    ], { duration: 500, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  }

  window.triggerFlyToBag = triggerFlyToBag;

  // Attach to Bag Add Buttons
  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('.pdp-add, .quick-add-btn, #qvAddBtn, .add[data-add]');
    if (addBtn) {
      triggerFlyToBag(addBtn);
    }
  });

  // =========================================================================
  // 5. Wishlist confirmation
  // =========================================================================
  function triggerWishlistBurst(btn) {
    if (prefersReducedMotion || !btn) return;

    // A small, single pulse of the heart.
    btn.animate([
      { transform: 'scale(1)' },
      { transform: 'scale(1.18)' },
      { transform: 'scale(1)' }
    ], { duration: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  }

  window.triggerWishlistBurst = triggerWishlistBurst;

  document.addEventListener('click', (e) => {
    const wishBtn = e.target.closest('.wish');
    if (wishBtn) {
      triggerWishlistBurst(wishBtn);
    }
  });

  // =========================================================================
  // 5b. Sound
  // =========================================================================
  // Three short marimba cues made with Earshot (soft UI theme): a piece added to
  // the bag, a piece saved to the wishlist, and the bag or quick view opened. They
  // play only straight after the visitor's own click or key press, never on page
  // load, hover or scroll. The MP3s are embedded so they need no extra request.
  // Two switches decide: the admin's site-wide setting (admin Settings, the public
  // soundEnabled setting) and each visitor's own Sound switch in the footer and
  // the account details, kept on the device in localStorage zaeviSound.
  function initSound() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    let siteOn = false; // until the site setting confirms that sound is on
    let personal = true;
    try { personal = localStorage.getItem('zaeviSound') !== 'off'; } catch (e) { /* storage blocked: sound stays on */ }

    const DATA = {
      bag: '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VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sUxP6ARfRhM+w8aGCIA6V1g2AMVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sUxO+Aw3QdK6yB4CA8A6Og8DxEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sUxOIAwZAdHwMBgGANgCNAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sUxNoDwAAB/gAAACAAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
      wish: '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',
      open: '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',
    };
    const GAIN = { bag: 0.9, wish: 0.9, open: 0.7 };
    const ready = {};
    let ctx = null;
    let lastGesture = -Infinity;

    const bytes = (s) => { const bin = atob(s); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out.buffer; };

    // The audio context may only start inside a click or key press, so it is
    // created (and the sounds decoded) on the first one.
    const unlock = () => {
      lastGesture = performance.now();
      if (!ctx) {
        try { ctx = new AC(); } catch (e) { return; }
        Object.keys(DATA).forEach((name) => { ready[name] = ctx.decodeAudioData(bytes(DATA[name])).catch(() => null); });
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    };
    document.addEventListener('click', unlock, { capture: true, passive: true });
    document.addEventListener('keydown', unlock, { capture: true, passive: true });

    const play = (name) => {
      if (!siteOn || !personal || !ctx || performance.now() - lastGesture > 1500) return;
      ready[name].then((buffer) => {
        if (!buffer) return;
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        gain.gain.value = GAIN[name];
        source.buffer = buffer;
        source.connect(gain).connect(ctx.destination);
        source.start();
      });
    };

    // Added to the bag: the bag count goes up.
    const bagNums = document.querySelectorAll('.bagnum');
    const bagCount = () => (bagNums[0] ? parseInt(bagNums[0].textContent, 10) || 0 : 0);
    let lastCount = bagCount();
    const bagWatch = new MutationObserver(() => { const n = bagCount(); if (n > lastCount) play('bag'); lastCount = n; });
    bagNums.forEach((el) => bagWatch.observe(el, { childList: true, characterData: true, subtree: true }));

    // Saved to the wishlist, or the bag or quick view opened: checked once the
    // page's own click handlers have run. Capture phase, because the heart and
    // quick view buttons stop their clicks from bubbling.
    document.addEventListener('click', (e) => {
      const wish = e.target.closest('.wish, [data-wish]');
      const opener = e.target.closest('[data-cart], [data-qv], .journal-page .catalog .product');
      if (!wish && !opener) return;
      setTimeout(() => {
        if (wish && wish.getAttribute('aria-pressed') === 'true') play('wish');
        else if (opener && document.querySelector('.drawer.open, .quick-view-overlay.active')) play('open');
      }, 0);
    }, { capture: true, passive: true });

    // The visitor's own switch (role="switch"): screen readers announce its state,
    // so the visible ": On" / ": Off" is hidden from them. The switches are shown
    // only while the admin has sound turned on for the site.
    const syncSwitches = () => {
      document.querySelectorAll('[data-sound-pref]').forEach((el) => { el.hidden = !siteOn; });
      document.querySelectorAll('[data-sound-toggle]').forEach((btn) => {
        btn.setAttribute('aria-checked', String(personal));
        const state = btn.querySelector('[data-sound-state]');
        const text = personal ? ': On' : ': Off';
        if (state && state.textContent !== text) state.textContent = text; // unchanged text keeps the observer below quiet
      });
    };
    document.addEventListener('click', (e) => {
      if (!e.target.closest('[data-sound-toggle]')) return;
      personal = !personal;
      try { localStorage.setItem('zaeviSound', personal ? 'on' : 'off'); } catch (err) { /* kept for this page only */ }
      syncSwitches();
      if (personal) play('wish'); // a short preview, so turning sound on is heard
    });
    // The account details are drawn after sign-in, so their switch is synced when it appears.
    const account = document.getElementById('zveiauth');
    if (account) new MutationObserver(syncSwitches).observe(account, { childList: true, subtree: true });

    const footerLinks = document.querySelector('.site-footer .bottom > span:last-child');
    fetch('/api/cms/settings/public', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        // A server without the setting yet counts as on; no answer counts as off.
        siteOn = !!(res && res.data) && res.data.soundEnabled !== false;
        if (siteOn && footerLinks && !footerLinks.querySelector('[data-sound-toggle]')) {
          footerLinks.insertAdjacentHTML('beforeend', ' · <button type="button" class="sound-toggle" data-sound-toggle role="switch" aria-checked="true">Sound<span data-sound-state aria-hidden="true">: On</span></button>');
        }
        syncSwitches();
      })
      .catch(() => {});
  }

  // =========================================================================
  // 6. Scroll-Triggered Parallax & Editorial Shimmer
  // =========================================================================
  function initScrollAnimations() {
    if (prefersReducedMotion) return;

    // Parallax on scroll for split hero & feature backgrounds
    const parallaxBgs = document.querySelectorAll('.hero-bg, .feature-img .bg, .tile .bg');
    if (parallaxBgs.length) {
      window.addEventListener('scroll', () => {
        const vh = window.innerHeight;
        parallaxBgs.forEach((bg) => {
          const rect = bg.parentElement.getBoundingClientRect();
          if (rect.top < vh && rect.bottom > 0) {
            const offset = (rect.top + rect.height / 2 - vh / 2) * -0.03;
            bg.style.transform = `translateY(${offset.toFixed(1)}px) scale(1.06)`;
          }
        });
      }, { passive: true });
    }
  }

  // =========================================================================
  // 7. Live Effects
  // =========================================================================
  function initScrollProgress() {
    const bar = document.createElement('div');
    bar.className = 'fx-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    let queued = false;
    const paint = () => {
      queued = false;
      const range = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${range > 0 ? Math.min(1, window.scrollY / range) : 0})`;
    };
    const request = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(paint);
    };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request, { passive: true });
    paint();
  }

  // Words rise into place when a static headline scrolls into view. Runs once at
  // load, so headlines that scripts render or rewrite later are left untouched.
  function initHeadlineRise() {
    const headlines = document.querySelectorAll('#main .display, #main .shop-head h2, #main .feature-top h2, #main .tools h2, #main .newsletter h2');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('fx-words-in');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.2 });

    headlines.forEach((headline) => {
      if (headline.classList.contains('luxury-shimmer') || headline.closest('[hidden]')) return;
      let index = 0;
      Array.from(headline.childNodes).forEach((node) => {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) return;
        const fragment = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            fragment.appendChild(document.createTextNode(' '));
            return;
          }
          const word = document.createElement('span');
          word.className = 'fx-word';
          const inner = document.createElement('span');
          inner.textContent = part;
          inner.style.transitionDelay = `${index * 55}ms`;
          word.appendChild(inner);
          fragment.appendChild(word);
          index += 1;
        });
        node.replaceWith(fragment);
      });
      if (!index) return;
      headline.classList.add('fx-words');
      observer.observe(headline);
    });
  }

  // Cards animate as they enter, without hiding anything beforehand, so a card can
  // never get stuck invisible. Filtering or re-rendering a grid plays it again.
  const cardObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const card = entry.target;
      const siblings = Array.from(card.parentElement ? card.parentElement.children : []);
      card.style.setProperty('--fx-delay', `${(siblings.indexOf(card) % 4) * 70}ms`);
      card.classList.add('fx-rise');
      cardObserver.unobserve(card);
    });
  }, { rootMargin: '0px 0px -4% 0px' });

  function watchProductCards() {
    document.querySelectorAll('.product:not(.fx-watched)').forEach((card) => {
      card.classList.add('fx-watched');
      cardObserver.observe(card);
    });
  }

  // Follows the pointer: a spotlight on panels, and slight depth on large image captions.
  function initPointerEffects() {
    if (isTouchDevice) return;
    const panels = '.auth-card, .checkout-summary, .track-result, .acct-stat, .acct-track-card, .address-card, .quick-view-content, .faq-item';
    const frames = '.feature-img, .tile';
    let pending = null;
    let frame = null;
    const apply = () => {
      frame = null;
      const e = pending;
      if (!e || !e.target || !e.target.closest) return;
      const panel = e.target.closest(panels);
      if (panel) {
        const rect = panel.getBoundingClientRect();
        panel.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(0)}px`);
        panel.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(0)}px`);
      }
      const image = e.target.closest(frames);
      if (image) {
        const rect = image.getBoundingClientRect();
        image.style.setProperty('--px', ((e.clientX - rect.left) / rect.width - 0.5).toFixed(3));
        image.style.setProperty('--py', ((e.clientY - rect.top) / rect.height - 0.5).toFixed(3));
      }
    };
    document.addEventListener('pointermove', (e) => {
      pending = e;
      if (!frame) frame = requestAnimationFrame(apply);
    }, { passive: true });
  }

  // Ribbons: every moving band (the announcement bar and Site Studio ribbons) flows here,
  // without ever stopping. A ribbon slows to a quarter of its speed under the pointer so
  // its links stay easy to click, then picks up again. Speed and direction come from the
  // ribbon's own settings (Site Studio writes them as the animation duration and direction).
  // For visitors who prefer reduced motion, every ribbon stands still; the announcement
  // bar can then be scrolled sideways by hand (style.css), so no announcement is lost.
  function initRibbons() {
    const SELECTOR = '.luxury-ticker-track, .studio-ribbon-track';
    if (prefersReducedMotion) {
      // is-flowing switches off the CSS keyframe loop; without a transform the band rests
      // at its start. Ribbons that Site Studio adds later are caught by the observer.
      const still = () => document.querySelectorAll(SELECTOR).forEach((track) => track.classList.add('is-flowing'));
      still();
      new MutationObserver(still).observe(document.body, { childList: true, subtree: true });
      return;
    }
    const gentle = 1;
    const states = new WeakMap();
    let tracks = [];
    let refreshQueued = false;
    const refresh = () => {
      refreshQueued = false;
      tracks = Array.from(document.querySelectorAll(SELECTOR));
    };
    refresh();
    new MutationObserver(() => {
      if (!refreshQueued) {
        refreshQueued = true;
        requestAnimationFrame(refresh);
      }
    }).observe(document.body, { childList: true, subtree: true });

    const stateOf = (track) => {
      let s = states.get(track);
      if (!s) {
        s = { offset: 0, speed: 0 };
        states.set(track, s);
        track.classList.add('is-flowing');
      }
      const fallback = track.classList.contains('luxury-ticker-track') ? 36 : 34;
      s.seconds = parseFloat(track.style.animationDuration) || fallback;
      s.dir = track.style.animationDirection === 'reverse' ? 1 : -1;
      return s;
    };

    let last = 0;
    const frame = (now) => {
      requestAnimationFrame(frame);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (document.hidden || !dt) return;
      for (const track of tracks) {
        if (!track.isConnected) continue;
        const half = track.scrollWidth / 2;
        if (!half) continue;
        const s = stateOf(track);
        const hovered = track.parentElement && track.parentElement.matches(':hover');
        const target = (half / s.seconds) * gentle * (hovered ? 0.25 : 1);
        s.speed += (target - s.speed) * (1 - Math.exp(-dt * 3));
        s.offset += s.dir * s.speed * dt;
        if (s.offset <= -half) s.offset += half;
        if (s.offset > 0) s.offset -= half;
        track.style.transform = `translate3d(${s.offset.toFixed(2)}px,0,0)`;
      }
    };
    requestAnimationFrame(frame);
  }

  // A large homepage band of serif type that flows constantly; it picks up speed and
  // leans with the scroll (for reduced motion it simply flows, more slowly).
  function initMarquee() {
    const anchor = document.querySelector('.home-page .split');
    if (!anchor) return;
    const band = document.createElement('div');
    band.className = 'fx-marquee';
    band.setAttribute('aria-hidden', 'true');
    const phrase = '<span>The Art of Elegance</span><i>✦</i><span>Made to Order</span><i>✦</i><span>Autumn / Winter 2026</span><i>✦</i>';
    band.innerHTML = `<div class="fx-marquee-track">${phrase.repeat(6)}</div>`;
    anchor.parentNode.insertBefore(band, anchor);
    const track = band.firstElementChild;

    let offset = 0;
    let velocity = 0;
    let lastY = window.scrollY;
    let lastTime = 0;
    let raf = null;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0;
      lastTime = now;
      const moved = window.scrollY - lastY;
      lastY = window.scrollY;
      velocity += (moved - velocity) * 0.12;
      if (prefersReducedMotion) velocity = 0;
      offset -= ((prefersReducedMotion ? 26 : 45) + Math.abs(velocity) * 22) * dt;
      const half = track.scrollWidth / 2;
      if (half > 0 && -offset >= half) offset += half;
      const lean = Math.max(-7, Math.min(7, velocity * 0.32));
      track.style.transform = `translate3d(${offset.toFixed(1)}px, 0, 0) skewX(${(-lean).toFixed(2)}deg)`;
    };
    new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        if (!raf) {
          lastTime = 0;
          lastY = window.scrollY;
          raf = requestAnimationFrame(tick);
        }
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = null;
      }
    }).observe(band);
  }

  function initLiveEffects() {
    initRibbons();
    // The homepage serif marquee ("The Art of Elegance ✦ Made to Order ✦ ...") repeated the
    // hero headline and the promise strip, so the cinematic homepage no longer creates it
    // (Phase 2). initMarquee is kept unchanged for reference.
    if (prefersReducedMotion) return;
    initScrollProgress();
    initHeadlineRise();
    watchProductCards();
  }

  // =========================================================================
  // 8. Initialize Everything on DOM Ready
  // =========================================================================
  function initMotionEngine() {
    // The circle that followed the pointer is switched off at the owner's request
    // (2026-11-30); the normal cursor is used everywhere. initLuxuryCursor is kept
    // unchanged for reference.
    initPageVeil();
    initMagneticButtons();
    initScrollAnimations();
    initLiveEffects();
    initSound();

    // Optimized & debounced re-binding for dynamically added interactive buttons
    let debounceTimer = null;
    const observer = new MutationObserver((mutations) => {
      // Filter out internal cursor and transient particle DOM mutations to avoid loops
      const hasRelevantMutation = mutations.some((m) => {
        const t = m.target;
        if (!t) return false;
        if (t.id === 'zaevi-cursor-dot' || t.id === 'zaevi-cursor-ring') return false;
        if (t.classList && (t.classList.contains('fly-to-bag-particle') || t.classList.contains('wish-burst-particle'))) return false;
        return true;
      });

      if (!hasRelevantMutation) return;

      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        initMagneticButtons();
        if (!prefersReducedMotion) watchProductCards();
        debounceTimer = null;
      }, 160);
    });

    const targetNode = document.getElementById('main') || document.body;
    observer.observe(targetNode, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMotionEngine);
  } else {
    initMotionEngine();
  }
})();

