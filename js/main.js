/* =========================================================
   Bushcamp 2026 – Unquenchable Flame
   ========================================================= */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Dynamic sticky navigation ---------- */
  const nav = document.getElementById("siteNav");
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  const SCROLL_TRIGGER = 100; // px past top of hero (PRD)

  const onScroll = () => nav.classList.toggle("is-compact", window.scrollY > SCROLL_TRIGGER);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const closeMenu = () => {
    navLinks.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
  };
  navToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  navLinks.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMenu));

  // Active link highlighting
  const linkMap = new Map();
  navLinks.querySelectorAll('a[href^="#"]').forEach((a) => linkMap.set(a.getAttribute("href").slice(1), a));
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        linkMap.forEach((a) => a.classList.remove("active"));
        const link = linkMap.get(entry.target.id);
        if (link) link.classList.add("active");
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  linkMap.forEach((_, id) => {
    const el = document.getElementById(id);
    if (el) sectionObserver.observe(el);
  });

  /* ---------- Reveal on scroll ---------- */
  const revealObserver = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

  /* ---------- Hero ember particles ---------- */
  const canvas = document.getElementById("embers");
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext("2d");
    let w, h, dpr, embers = [], running = true;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(90, w / 14));
      embers = Array.from({ length: count }, () => spawn(true));
    };

    const spawn = (initial = false) => ({
      x: Math.random() * w,
      y: initial ? Math.random() * h : h + 10,
      r: Math.random() * 2.2 + 0.6,
      vy: Math.random() * 0.9 + 0.35,
      vx: (Math.random() - 0.5) * 0.4,
      sway: Math.random() * Math.PI * 2,
      life: Math.random() * 0.6 + 0.4,
      hue: 20 + Math.random() * 25,
    });

    const tick = () => {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < embers.length; i++) {
        const p = embers[i];
        p.sway += 0.02;
        p.x += p.vx + Math.sin(p.sway) * 0.35;
        p.y -= p.vy;
        const fade = Math.max(0, Math.min(1, p.y / h)) * p.life;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, `hsla(${p.hue}, 100%, 65%, ${fade})`);
        g.addColorStop(1, `hsla(${p.hue}, 100%, 50%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
        ctx.fill();
        if (p.y < -10 || p.x < -20 || p.x > w + 20) embers[i] = spawn();
      }
      requestAnimationFrame(tick);
    };

    // Pause animation when hero is off-screen
    new IntersectionObserver(([entry]) => {
      const was = running;
      running = entry.isIntersecting;
      if (running && !was) requestAnimationFrame(tick);
    }).observe(canvas);

    window.addEventListener("resize", resize);
    resize();
    requestAnimationFrame(tick);
  }

  /* ---------- Testimonial carousel ---------- */
  const carousel = document.getElementById("testimonyCarousel");
  if (carousel) {
    const track = carousel.querySelector(".carousel-track");
    const slides = Array.from(track.children);
    const dotsWrap = carousel.querySelector(".carousel-dots");
    const SLIDE_MS = 7000;
    let index = 0, timer = null, paused = false;

    carousel.style.setProperty("--slide-ms", `${SLIDE_MS}ms`);

    const dots = slides.map((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-label", `Go to testimony ${i + 1}`);
      b.addEventListener("click", () => go(i, true));
      dotsWrap.appendChild(b);
      return b;
    });

    const go = (i, user = false) => {
      index = (i + slides.length) % slides.length;
      track.style.transform = `translateX(-${index * 100}%)`;
      dots.forEach((d, n) => {
        d.setAttribute("aria-selected", String(n === index));
        // restart progress animation
        if (n === index) { d.style.display = "none"; void d.offsetWidth; d.style.display = ""; }
      });
      slides.forEach((s, n) => s.setAttribute("aria-hidden", String(n !== index)));
      if (user) restart();
    };

    const restart = () => {
      clearInterval(timer);
      if (!paused && !reduceMotion) timer = setInterval(() => go(index + 1), SLIDE_MS);
    };
    const setPaused = (state) => {
      paused = state;
      carousel.classList.toggle("paused", state);
      restart();
    };

    carousel.querySelector(".prev").addEventListener("click", () => go(index - 1, true));
    carousel.querySelector(".next").addEventListener("click", () => go(index + 1, true));
    carousel.addEventListener("mouseenter", () => setPaused(true));
    carousel.addEventListener("mouseleave", () => setPaused(false));
    carousel.addEventListener("focusin", () => setPaused(true));
    carousel.addEventListener("focusout", () => setPaused(false));
    carousel.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") go(index - 1, true);
      if (e.key === "ArrowRight") go(index + 1, true);
    });

    // Swipe support
    let startX = 0, deltaX = 0, dragging = false;
    const viewport = carousel.querySelector(".carousel-viewport");
    viewport.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") return;
      dragging = true; startX = e.clientX; deltaX = 0;
      track.style.transition = "none";
    });
    viewport.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      deltaX = e.clientX - startX;
      track.style.transform = `translateX(calc(-${index * 100}% + ${deltaX}px))`;
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      track.style.transition = "";
      if (Math.abs(deltaX) > 50) go(index + (deltaX < 0 ? 1 : -1), true);
      else go(index);
    };
    viewport.addEventListener("pointerup", endDrag);
    viewport.addEventListener("pointercancel", endDrag);

    go(0);
    restart();
  }

  /* ---------- Video modal ---------- */
  const modal = document.getElementById("videoModal");
  const videoFrame = document.getElementById("videoFrame");
  let lastFocus = null;

  // Vimeo iframe is injected only on demand and removed on close (stops playback).
  const openVideo = (vimeoId, title) => {
    lastFocus = document.activeElement;
    const iframe = document.createElement("iframe");
    iframe.src = `https://player.vimeo.com/video/${encodeURIComponent(vimeoId)}?autoplay=1&autopause=0&player_id=0&app_id=58479`;
    iframe.allow = "autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.setAttribute("frameborder", "0");
    iframe.allowFullscreen = true;
    iframe.title = title || "Bushcamp testimonial video";
    videoFrame.replaceChildren(iframe);
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    modal.querySelector(".video-close").focus();
    if (carousel) carousel.classList.add("paused");
  };
  const closeVideo = () => {
    videoFrame.replaceChildren();
    modal.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  };

  document.querySelectorAll("[data-vimeo]").forEach((btn) =>
    btn.addEventListener("click", () => openVideo(btn.dataset.vimeo, btn.dataset.title))
  );
  modal.querySelectorAll("[data-close]").forEach((el) => el.addEventListener("click", closeVideo));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) closeVideo();
  });

  /* ---------- Registration form ---------- */
  const form = document.getElementById("regForm");
  const submitBtn = document.getElementById("submitBtn");
  const errorBox = document.getElementById("formError");
  const successBox = document.getElementById("formSuccess");
  const roleCount = document.getElementById("roleCount");
  const roleInputs = Array.from(form.querySelectorAll('input[name="roles"]'));
  const MAX_ROLES = 2;

  const setType = (type) => {
    form.dataset.type = type;
    const radio = form.querySelector(`input[name="regType"][value="${type}"]`);
    if (radio) radio.checked = true;
    submitBtn.textContent = type === "volunteer" ? "Submit Volunteer Sign-Up" : "Register for Camp";
    if (type === "camper") {
      // Clear volunteer-only selections
      form.querySelectorAll(".volunteer-only input").forEach((i) => (i.checked = false));
      updateRoles();
    }
    hideMessages();
  };

  const updateRoles = () => {
    const chosen = roleInputs.filter((i) => i.checked).length;
    roleInputs.forEach((i) => {
      const lock = !i.checked && chosen >= MAX_ROLES;
      i.disabled = lock;
      i.closest(".opt").classList.toggle("disabled", lock);
    });
    roleCount.textContent = `(${chosen}/${MAX_ROLES} selected)`;
  };

  const hideMessages = () => {
    errorBox.hidden = true;
    successBox.hidden = true;
  };

  form.querySelectorAll('input[name="regType"]').forEach((r) =>
    r.addEventListener("change", () => setType(r.value))
  );
  roleInputs.forEach((i) => i.addEventListener("change", updateRoles));

  // CTAs that preselect registration type
  document.querySelectorAll("[data-reg-type]").forEach((el) =>
    el.addEventListener("click", () => setType(el.dataset.regType))
  );

  const validate = (data) => {
    const errors = [];
    form.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid"));
    const mark = (name) => {
      const el = form.querySelector(`[name="${name}"]`);
      if (el && el.type !== "radio") el.classList.add("invalid");
    };

    if (!data.surname) { errors.push("Surname is required."); mark("surname"); }
    if (!data.firstName) { errors.push("First name is required."); mark("firstName"); }
    if (!data.gender) errors.push("Please select your gender.");
    if (!/^\+?[\d\s()-]{7,}$/.test(data.phone || "")) { errors.push("Please enter a valid phone number."); mark("phone"); }
    if (data.whatsapp && !/^\+?[\d\s()-]{7,}$/.test(data.whatsapp)) { errors.push("Please enter a valid WhatsApp number."); mark("whatsapp"); }
    if (!data.ageGroup) { errors.push("Please select an age group."); mark("ageGroup"); }
    if (!data.availability.length) errors.push("Please select your availability.");
    if (data.regType === "volunteer") {
      if (!data.roles.length) errors.push("Please select at least one volunteer role.");
      if (data.roles.length > MAX_ROLES) errors.push(`You can select up to ${MAX_ROLES} roles.`);
    }
    return errors;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideMessages();

    const fd = new FormData(form);
    const data = {
      regType: fd.get("regType"),
      surname: (fd.get("surname") || "").trim(),
      firstName: (fd.get("firstName") || "").trim(),
      gender: fd.get("gender") || "",
      phone: (fd.get("phone") || "").trim(),
      whatsapp: (fd.get("whatsapp") || "").trim(),
      ageGroup: fd.get("ageGroup") || "",
      availability: fd.getAll("availability"),
      roles: fd.getAll("roles"),
      experience: (fd.get("experience") || "").trim(),
      skills: (fd.get("skills") || "").trim(),
      submittedAt: new Date().toISOString(),
    };

    const errors = validate(data);
    if (errors.length) {
      errorBox.textContent = errors[0] + (errors.length > 1 ? ` (+${errors.length - 1} more)` : "");
      errorBox.hidden = false;
      return;
    }

    submitBtn.disabled = true;
    const label = submitBtn.textContent;
    submitBtn.textContent = "Submitting…";

    try {
      // TODO: replace with a real backend endpoint (e.g. Google Apps Script, Formspree, or an API).
      const stored = JSON.parse(localStorage.getItem("bushcamp26_registrations") || "[]");
      stored.push(data);
      localStorage.setItem("bushcamp26_registrations", JSON.stringify(stored));
      await new Promise((r) => setTimeout(r, 600));

      successBox.innerHTML =
        data.regType === "volunteer"
          ? `🔥 Thank you, ${data.firstName}! Your volunteer sign-up for <strong>${data.roles.join(" &amp; ")}</strong> has been received. The planning team will reach out to you.`
          : `🔥 Thank you, ${data.firstName}! Your registration for Bushcamp 2026 has been received. See you in Mbiakot, December 26th – 29th.`;
      successBox.hidden = false;
      const type = data.regType;
      form.reset();
      setType(type);
      successBox.hidden = false;
    } catch (err) {
      errorBox.textContent = "Something went wrong. Please try again.";
      errorBox.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = label;
    }
  });

  setType("camper");
})();
