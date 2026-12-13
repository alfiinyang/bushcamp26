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
    let index = 0, timer = null, paused = false, videoPlaying = false;
    const players = [];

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
      const next = (i + slides.length) % slides.length;
      if (next !== index) players.forEach((p) => p.pause().catch(() => {})); // stop video when leaving its slide
      index = next;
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
      paused = state || videoPlaying; // never auto-advance while a video is playing
      carousel.classList.toggle("paused", paused);
      restart();
    };

    // Inline Vimeo players: hold the carousel while a video plays
    if (window.Vimeo && window.Vimeo.Player) {
      carousel.querySelectorAll('iframe[src*="player.vimeo.com"]').forEach((frame) => {
        const player = new Vimeo.Player(frame);
        players.push(player);
        player.on("play", () => { videoPlaying = true; setPaused(true); });
        const stopped = () => { videoPlaying = false; setPaused(carousel.matches(":hover")); };
        player.on("pause", stopped);
        player.on("ended", stopped);
      });
    }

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

  /* ---------- Multi-step Registration & Google Sheets Backend ---------- */
  // Paste your deployed Google Apps Script Web App URL here (see scripts/google-sheets-webapp.gs):
  const GOOGLE_SHEETS_WEBAPP_URL = "";

  const form = document.getElementById("regForm");
  const typeSwitch = document.getElementById("regTypeSwitch");
  const stepperEl = document.getElementById("formStepper");
  const formNav = document.getElementById("formNav");
  const prevBtn = document.getElementById("prevStepBtn");
  const nextBtn = document.getElementById("nextStepBtn");
  const submitBtn = document.getElementById("submitBtn");
  const errorBox = document.getElementById("formError");
  const successBox = document.getElementById("formSuccess");
  const roleCount = document.getElementById("roleCount");
  const ageGroupSelect = document.getElementById("ageGroupSelect");
  const minorConsentBox = document.getElementById("minorConsentBox");
  const allStepEls = Array.from(form.querySelectorAll(".form-step"));
  const roleInputs = Array.from(form.querySelectorAll('input[name="roles"]'));
  const MAX_ROLES = 2;

  let currentType = "camper";
  let stepIndex = 0;

  const PHONE_RE = /^\+?[\d\s()-]{7,}$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const escapeHtml = (str) =>
    String(str).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  const getActiveSteps = () =>
    allStepEls.filter((el) => !el.dataset.for || el.dataset.for === currentType);

  const syncMinorConsent = () => {
    const isMinor = ageGroupSelect.value === "Under 18";
    minorConsentBox.hidden = !isMinor;
    if (!isMinor) {
      const cb = form.querySelector('input[name="consentGuardian"]');
      const txt = form.querySelector('input[name="guardianDetails"]');
      if (cb) cb.checked = false;
      if (txt) txt.value = "";
    }
  };

  const renderStepper = () => {
    const steps = getActiveSteps();
    stepperEl.innerHTML = "";
    steps.forEach((stepEl, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "step-pill" + (idx === stepIndex ? " is-active" : idx < stepIndex ? " is-done" : "");
      if (idx === stepIndex) btn.setAttribute("aria-current", "step");

      const num = document.createElement("span");
      num.className = "step-num";
      num.textContent = idx < stepIndex ? "✓" : String(idx + 1);

      const label = document.createElement("span");
      label.className = "step-label";
      label.innerHTML = stepEl.dataset.title || `Step ${idx + 1}`;

      btn.append(num, label);
      if (idx < stepIndex) {
        btn.addEventListener("click", () => goToStep(idx));
      }
      stepperEl.appendChild(btn);
    });
  };

  const renderCurrentStep = (scrollIfNeeded = false) => {
    const steps = getActiveSteps();
    if (stepIndex >= steps.length) stepIndex = steps.length - 1;
    if (stepIndex < 0) stepIndex = 0;

    const activeEl = steps[stepIndex];
    allStepEls.forEach((el) => {
      el.hidden = el !== activeEl;
    });

    syncMinorConsent();
    renderStepper();

    const isFirst = stepIndex === 0;
    const isLast = stepIndex === steps.length - 1;
    prevBtn.hidden = isFirst;
    nextBtn.hidden = isLast;
    submitBtn.hidden = !isLast;
    submitBtn.textContent =
      currentType === "volunteer" ? "Submit Volunteer Sign-Up" : "Complete Registration";

    hideError();

    if (scrollIfNeeded) {
      const rect = form.getBoundingClientRect();
      if (rect.top < 50) {
        form.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      }
    }
  };

  const goToStep = (idx) => {
    stepIndex = idx;
    renderCurrentStep(true);
  };

  const setType = (type) => {
    currentType = type === "volunteer" ? "volunteer" : "camper";
    form.dataset.type = currentType;
    const radio = form.querySelector(`input[name="regType"][value="${currentType}"]`);
    if (radio) radio.checked = true;

    // Show wizard chrome in case we are returning from confirmation screen
    typeSwitch.hidden = false;
    stepperEl.hidden = false;
    formNav.hidden = false;
    successBox.hidden = true;

    if (currentType === "camper") {
      roleInputs.forEach((i) => (i.checked = false));
      updateRoles();
    }
    stepIndex = 0;
    renderCurrentStep(false);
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

  const clearValidationMarks = () => {
    form.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid"));
    form.querySelectorAll(".group-invalid").forEach((el) => el.classList.remove("group-invalid"));
  };

  const hideError = () => {
    errorBox.hidden = true;
    clearValidationMarks();
  };

  const showError = (messages, focusEl) => {
    errorBox.textContent = messages[0] + (messages.length > 1 ? ` (+${messages.length - 1} more)` : "");
    errorBox.hidden = false;
    if (focusEl && typeof focusEl.focus === "function") focusEl.focus();
  };

  const readFormData = () => {
    const fd = new FormData(form);
    const str = (key) => (fd.get(key) || "").toString().trim();
    return {
      regType: currentType,
      surname: str("surname"),
      firstName: str("firstName"),
      gender: str("gender"),
      ageGroup: str("ageGroup"),
      phone: str("phone"),
      whatsapp: str("whatsapp"),
      email: str("email"),
      address: str("address"),
      state: str("state"),
      membershipStatus: str("membershipStatus"),
      attendedBefore: str("attendedBefore"),
      campTransport: str("campTransport"),
      referralSource: str("referralSource"),
      expectations: str("expectations"),
      additionalInfo: str("additionalInfo"),
      emergencyName: str("emergencyName"),
      emergencyRelation: str("emergencyRelation"),
      emergencyPhone: str("emergencyPhone"),
      emergencyAltPhone: str("emergencyAltPhone"),
      medicalConditions: str("medicalConditions"),
      allergiesDiet: str("allergiesDiet"),
      specialAssistance: str("specialAssistance"),
      roles: fd.getAll("roles"),
      experience: str("experience"),
      skills: str("skills"),
      consentAccuracyRules: fd.get("consentAccuracyRules") ? "Yes" : "No",
      consentMedical: fd.get("consentMedical") ? "Yes" : "No",
      consentMedia: fd.get("consentMedia") ? "Yes" : "No",
      consentGuardian: fd.get("consentGuardian") ? "Yes" : "No",
      guardianDetails: str("guardianDetails"),
      signature: str("signature"),
    };
  };

  const validateStep = (stepKey, data) => {
    clearValidationMarks();
    const errors = [];
    let firstInvalid = null;

    const markInput = (name) => {
      const el = form.querySelector(`[name="${name}"]`);
      if (!el) return;
      if (el.type === "radio" || el.type === "checkbox") {
        const group =
          el.closest(".consent-item") ||
          el.closest(".options-inline") ||
          el.closest(".options-stack") ||
          el.closest(".role-options");
        if (group) group.classList.add("group-invalid");
      } else {
        el.classList.add("invalid");
      }
      if (!firstInvalid) firstInvalid = el;
    };

    if (stepKey === "personal") {
      if (!data.surname) { errors.push("Surname is required."); markInput("surname"); }
      if (!data.firstName) { errors.push("First name is required."); markInput("firstName"); }
      if (!data.gender) { errors.push("Please select your gender."); markInput("gender"); }
      if (!data.ageGroup) { errors.push("Please select your age group."); markInput("ageGroup"); }
      if (!PHONE_RE.test(data.phone)) { errors.push("Please enter a valid phone number."); markInput("phone"); }
      if (data.whatsapp && !PHONE_RE.test(data.whatsapp)) { errors.push("Please enter a valid WhatsApp number."); markInput("whatsapp"); }
      if (data.email && !EMAIL_RE.test(data.email)) { errors.push("Please enter a valid email address."); markInput("email"); }
      if (currentType === "camper") {
        if (!data.address) { errors.push("Residential address is required."); markInput("address"); }
        if (!data.state) { errors.push("Please select your state of residence."); markInput("state"); }
        if (!data.membershipStatus) {
          errors.push("Please indicate your church membership status.");
          markInput("membershipStatus");
        }
      }
    }

    if (stepKey === "logistics") {
      if (!data.attendedBefore) { errors.push("Please indicate if you have attended Bushcamp before."); markInput("attendedBefore"); }
      if (!data.campTransport) { errors.push("Please select your transportation preference (Abak Circus)."); markInput("campTransport"); }
      if (!data.referralSource) { errors.push("Please tell us how you heard about the camp."); markInput("referralSource"); }
      if (!data.expectations) { errors.push("Please share briefly what you hope to gain from the camp."); markInput("expectations"); }
    }

    if (stepKey === "safety") {
      if (!data.emergencyName) { errors.push("Emergency contact's full name is required."); markInput("emergencyName"); }
      if (!data.emergencyRelation) { errors.push("Emergency contact's relationship is required."); markInput("emergencyRelation"); }
      if (!PHONE_RE.test(data.emergencyPhone)) { errors.push("Please enter a valid emergency contact phone number."); markInput("emergencyPhone"); }
      if (data.emergencyAltPhone && !PHONE_RE.test(data.emergencyAltPhone)) {
        errors.push("Please enter a valid alternative emergency phone number.");
        markInput("emergencyAltPhone");
      }
    }

    if (stepKey === "roles") {
      if (!data.roles.length) { errors.push("Please select at least one volunteer team role."); markInput("roles"); }
      if (data.roles.length > MAX_ROLES) { errors.push(`You can select up to ${MAX_ROLES} volunteer roles.`); markInput("roles"); }
    }

    if (stepKey === "consent") {
      if (data.consentAccuracyRules !== "Yes") {
        errors.push("Please confirm accuracy and agreement to camp rules.");
        markInput("consentAccuracyRules");
      }
      if (data.consentMedical !== "Yes") {
        errors.push("Emergency medical consent is required.");
        markInput("consentMedical");
      }
      if (data.ageGroup === "Under 18") {
        if (data.consentGuardian !== "Yes") {
          errors.push("Parent / Guardian consent is required for participants under 18.");
          markInput("consentGuardian");
        }
        if (!data.guardianDetails) {
          errors.push("Please provide Parent / Guardian name and phone number.");
          markInput("guardianDetails");
        }
      }
      if (data.signature.length < 2) {
        errors.push("Please type your full name to sign and confirm.");
        markInput("signature");
      }
    }

    return { errors, firstInvalid };
  };

  // Clear field error ring immediately when edited
  form.addEventListener("input", (e) => {
    e.target.classList.remove("invalid");
    const grp = e.target.closest(".group-invalid");
    if (grp) grp.classList.remove("group-invalid");
  });
  form.addEventListener("change", (e) => {
    e.target.classList.remove("invalid");
    const grp = e.target.closest(".group-invalid");
    if (grp) grp.classList.remove("group-invalid");
  });

  ageGroupSelect.addEventListener("change", syncMinorConsent);

  form.querySelectorAll('input[name="regType"]').forEach((r) =>
    r.addEventListener("change", () => setType(r.value))
  );
  roleInputs.forEach((i) => i.addEventListener("change", updateRoles));

  // Hero & section CTAs that preselect Camper vs Volunteer
  document.querySelectorAll("[data-reg-type]").forEach((el) =>
    el.addEventListener("click", () => setType(el.dataset.regType))
  );

  nextBtn.addEventListener("click", () => {
    const steps = getActiveSteps();
    const currentStepKey = steps[stepIndex].dataset.step;
    const data = readFormData();
    const { errors, firstInvalid } = validateStep(currentStepKey, data);
    if (errors.length) {
      showError(errors, firstInvalid);
      return;
    }
    goToStep(stepIndex + 1);
  });

  prevBtn.addEventListener("click", () => {
    goToStep(stepIndex - 1);
  });

  // Pressing Enter on non-final steps advances to next step instead of premature submit
  form.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.target.tagName === "TEXTAREA" || e.target.type === "submit" || e.target.type === "button") {
      return;
    }
    const steps = getActiveSteps();
    if (stepIndex < steps.length - 1) {
      e.preventDefault();
      nextBtn.click();
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideError();

    const data = readFormData();
    const steps = getActiveSteps();

    // Validate all active steps in order, jumping to the earliest step with an issue
    for (let i = 0; i < steps.length; i++) {
      const { errors, firstInvalid } = validateStep(steps[i].dataset.step, data);
      if (errors.length) {
        if (i !== stepIndex) {
          stepIndex = i;
          renderCurrentStep(true);
          validateStep(steps[i].dataset.step, data);
        }
        showError(errors, firstInvalid);
        return;
      }
    }

    const payload = {
      ...data,
      whatsapp: data.whatsapp || data.phone,
      medicalConditions: data.medicalConditions || "None",
      allergiesDiet: data.allergiesDiet || "None",
      specialAssistance: data.specialAssistance || "None",
      guardianDetails: data.ageGroup === "Under 18" ? data.guardianDetails : "N/A (Adult)",
      consentGuardian: data.ageGroup === "Under 18" ? data.consentGuardian : "N/A",
      submittedAt: new Date().toISOString(),
    };

    submitBtn.disabled = true;
    prevBtn.disabled = true;
    const originalLabel = submitBtn.textContent;
    submitBtn.textContent = "Submitting…";

    try {
      if (GOOGLE_SHEETS_WEBAPP_URL) {
        // text/plain avoids CORS OPTIONS preflight blocked by Google Apps Script
        const res = await fetch(GOOGLE_SHEETS_WEBAPP_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`Server returned ${res.status}`);
        const json = await res.json();
        if (json && json.status && json.status !== "ok") {
          throw new Error(json.message || "Google Sheets rejected submission");
        }
      } else {
        console.info(
          "GOOGLE_SHEETS_WEBAPP_URL is empty — saved locally for testing. Deploy scripts/google-sheets-webapp.gs and paste the Web App URL in js/main.js."
        );
        await new Promise((r) => setTimeout(r, 500));
      }

      // Keep local backup copy in browser storage
      try {
        const stored = JSON.parse(localStorage.getItem("bushcamp26_registrations") || "[]");
        stored.push(payload);
        localStorage.setItem("bushcamp26_registrations", JSON.stringify(stored));
      } catch (_) {}

      const safeName = escapeHtml(data.firstName);
      const safeRoles = escapeHtml(data.roles.join(" & "));
      const transportNote =
        currentType === "camper" && data.campTransport.startsWith("Yes")
          ? "Abak Circus Camp Bus"
          : "Bushcamp Grounds, Mbiakot";

      allStepEls.forEach((el) => (el.hidden = true));
      typeSwitch.hidden = true;
      stepperEl.hidden = true;
      formNav.hidden = true;

      successBox.innerHTML =
        currentType === "volunteer"
          ? `<div class="success-meta">Volunteer Sign-Up &middot; Dec 26–29</div>
             <h3>🔥 Thank You, ${safeName}!</h3>
             <p>Your sign-up for <strong>${safeRoles}</strong> has been recorded. The Bushcamp planning team will reach out to you via phone/WhatsApp.</p>
             <button type="button" class="btn btn-back" id="resetRegBtn">Register Another Person</button>`
          : `<div class="success-meta">Camper Registration &middot; ${escapeHtml(transportNote)}</div>
             <h3>🔥 Registration Confirmed, ${safeName}!</h3>
             <p>We look forward to welcoming you to <strong>Unquenchable Flame (Bushcamp 2026)</strong> in Mbiakot, December 26th – 29th.</p>
             <button type="button" class="btn btn-back" id="resetRegBtn">Register Another Person</button>`;
      successBox.hidden = false;

      const savedType = currentType;
      form.reset();
      updateRoles();

      document.getElementById("resetRegBtn").addEventListener("click", () => {
        setType(savedType);
      });
    } catch (err) {
      console.error(err);
      showError(["Could not submit your registration. Please check your internet connection and try again."]);
    } finally {
      submitBtn.disabled = false;
      prevBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });

  setType("camper");
})();
