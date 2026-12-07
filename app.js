(function () {
  const cfg = window.INVITE_CONFIG || {};
  const LOCAL_STORAGE_KEY = "tanya_45_rsvp_demo_list";
  const MY_SUBMISSION_KEY = "tanya_45_my_submission";

  function isVotingClosed() {
    const deadlineMs = new Date(cfg.rsvpDeadlineISO || "2027-01-07T23:59:59+03:00").getTime();
    return Date.now() > deadlineMs;
  }

  function resolveSupabaseUrl() {
    if (cfg.SUPABASE_URL && cfg.SUPABASE_URL.startsWith("http")) {
      return cfg.SUPABASE_URL.replace(/\/+$/, "");
    }
    if (cfg.SUPABASE_ANON_KEY && cfg.SUPABASE_ANON_KEY.split(".").length === 3) {
      try {
        const b64 = cfg.SUPABASE_ANON_KEY.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(atob(b64));
        if (payload && payload.ref) {
          return `https://${payload.ref}.supabase.co`;
        }
      } catch {
        // ignore invalid JWT
      }
    }
    return "";
  }

  // 1. Toast helper
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
  }

  // 2. Apply config values to DOM
  function initConfigBindings() {
    if (cfg.yandexMapsUrl) {
      const mapBtn = document.getElementById("yandex-route-btn");
      if (mapBtn) mapBtn.href = cfg.yandexMapsUrl;
    }
    if (cfg.venueAddress) {
      const addrEl = document.getElementById("venue-address-text");
      if (addrEl) addrEl.textContent = cfg.venueAddress;
    }
    if (cfg.rsvpDeadlineDisplay) {
      const dlEl = document.getElementById("rsvp-deadline-text");
      if (dlEl) dlEl.textContent = cfg.rsvpDeadlineDisplay;
    }
    if (cfg.contactPhoneDisplay && cfg.contactPhoneRaw) {
      const phoneLink = document.getElementById("phone-link");
      const callBtn = document.getElementById("call-btn");
      const closedCallBtn = document.getElementById("closed-call-btn");
      if (phoneLink) {
        phoneLink.textContent = cfg.contactPhoneDisplay;
        phoneLink.href = "tel:" + cfg.contactPhoneRaw;
      }
      if (callBtn) callBtn.href = "tel:" + cfg.contactPhoneRaw;
      if (closedCallBtn) closedCallBtn.href = "tel:" + cfg.contactPhoneRaw;
    }
    if (cfg.telegramLink) {
      const tgBtn = document.getElementById("tg-btn");
      const closedTgBtn = document.getElementById("closed-tg-btn");
      if (tgBtn) tgBtn.href = cfg.telegramLink;
      if (closedTgBtn) closedTgBtn.href = cfg.telegramLink;
    }
    if (cfg.whatsappNumber) {
      const waBtn = document.getElementById("wa-btn");
      const closedWaBtn = document.getElementById("closed-wa-btn");
      if (waBtn) waBtn.href = "https://wa.me/" + cfg.whatsappNumber;
      if (closedWaBtn) closedWaBtn.href = "https://wa.me/" + cfg.whatsappNumber;
    }
  }

  // 3. Soft Winter Snow Canvas
  function initSnow() {
    const canvas = document.getElementById("snow-canvas");
    if (!canvas) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const ctx = canvas.getContext("2d");
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const count = Math.min(65, Math.floor(width / 14));
    const flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2.4 + 0.9,
      speedY: Math.random() * 0.65 + 0.25,
      speedX: (Math.random() - 0.5) * 0.35,
      alpha: Math.random() * 0.55 + 0.2
    }));

    window.addEventListener("resize", () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    function draw() {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(248, 250, 252, ${f.alpha})`;
        ctx.fill();

        f.y += f.speedY;
        f.x += f.speedX;
        if (f.y > height + 5) {
          f.y = -5;
          f.x = Math.random() * width;
        }
        if (f.x > width + 5) f.x = -5;
        if (f.x < -5) f.x = width + 5;
      }
      requestAnimationFrame(draw);
    }
    draw();
  }

  // 4. Countdown Timer
  function initCountdown() {
    const target = new Date(cfg.eventDateISO || "2027-01-23T15:00:00+03:00").getTime();
    const dEl = document.getElementById("cd-days");
    const hEl = document.getElementById("cd-hours");
    const mEl = document.getElementById("cd-mins");
    const sEl = document.getElementById("cd-secs");

    function update() {
      const diff = Math.max(0, target - Date.now());
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);

      if (dEl) dEl.textContent = String(days);
      if (hEl) hEl.textContent = String(hours).padStart(2, "0");
      if (mEl) mEl.textContent = String(mins).padStart(2, "0");
      if (sEl) sEl.textContent = String(secs).padStart(2, "0");
    }

    update();
    setInterval(update, 1000);
  }

  // 5. Calendar (.ics) Download & Copy Address
  function initUtilityButtons() {
    const copyBtn = document.getElementById("copy-address-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        const text = cfg.venueAddress || "Рязанская область, Шацкий муниципальный округ, с. Казачья Слобода, улица Шишкина, 125";
        try {
          await navigator.clipboard.writeText(text);
          showToast("Адрес скопирован в буфер обмена");
        } catch {
          showToast(text);
        }
      });
    }

    const calBtn = document.getElementById("add-calendar-btn");
    if (calBtn) {
      calBtn.addEventListener("click", () => {
        const icsContent = [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//Tanya 45 Jubilee//RU",
          "BEGIN:VEVENT",
          "UID:tanya-45-jubilee-20270123@invite",
          "DTSTAMP:20261201T120000Z",
          "DTSTART:20270123T120000Z",
          "DTEND:20270123T190000Z",
          "SUMMARY:Юбилей Тани — 45 лет!",
          "LOCATION:Банкетный зал «Белый медведь» (2 этаж), Рязанская область, Шацкий муниципальный округ, с. Казачья Слобода, ул. Шишкина, 125",
          "DESCRIPTION:Празднование 45-летия Тани! Начало в 15:00. Телефон для связи: +7 (920) 976-36-75",
          "END:VEVENT",
          "END:VCALENDAR"
        ].join("\r\n");

        const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "Yubiley_Tani_45.ics";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast("Событие для календаря скачано");
      });
    }
  }

  // 6. Supabase Client Helper
  function getSupabase() {
    const sbUrl = resolveSupabaseUrl();
    if (window.supabase && sbUrl && cfg.SUPABASE_ANON_KEY) {
      return window.supabase.createClient(sbUrl, cfg.SUPABASE_ANON_KEY);
    }
    return null;
  }

  // 7. RSVP Form Logic (with automatic cutoff after Jan 7, 2027)
  function initRsvpForm() {
    const form = document.getElementById("rsvp-form");
    const doneBox = document.getElementById("rsvp-done");
    const closedBox = document.getElementById("rsvp-closed");
    const deadlinePill = document.getElementById("rsvp-deadline-pill");
    const editWrap = document.getElementById("edit-rsvp-wrap");
    const lockedNote = document.getElementById("rsvp-locked-note");
    const summaryText = document.getElementById("rsvp-summary-text");
    const editBtn = document.getElementById("edit-rsvp-btn");
    const nameInput = document.getElementById("guest-name");
    const guestsGroup = document.getElementById("guests-count-group");
    const familyStepper = document.getElementById("family-stepper");
    const totalDisplay = document.getElementById("guests-total-display");
    const stepMinus = document.getElementById("step-minus");
    const stepPlus = document.getElementById("step-plus");
    const submitBtn = document.getElementById("submit-btn");

    let familyCount = 3;

    function updateCompanyUI() {
      const attending = form.querySelector('input[name="attending"]:checked')?.value === "yes";
      guestsGroup.classList.toggle("hidden", !attending);

      const companyType = form.querySelector('input[name="company_type"]:checked')?.value;
      familyStepper.classList.toggle("hidden", companyType !== "С семьёй / детьми");
    }

    form.querySelectorAll('input[name="attending"], input[name="company_type"]').forEach((radio) => {
      radio.addEventListener("change", updateCompanyUI);
    });

    stepMinus.addEventListener("click", () => {
      if (familyCount > 2) {
        familyCount -= 1;
        totalDisplay.textContent = String(familyCount);
      }
    });

    stepPlus.addEventListener("click", () => {
      if (familyCount < 20) {
        familyCount += 1;
        totalDisplay.textContent = String(familyCount);
      }
    });

    function showConfirmation(record) {
      form.classList.add("hidden");
      closedBox.classList.add("hidden");
      doneBox.classList.remove("hidden");

      if (record.attending) {
        summaryText.textContent = `${record.full_name} · Приду (${record.company_type} — ${record.guests_count} чел.)`;
      } else {
        summaryText.textContent = `${record.full_name} · К сожалению, не смогу прийти`;
      }

      const closed = isVotingClosed();
      editWrap.classList.toggle("hidden", closed);
      lockedNote.classList.toggle("hidden", !closed);
    }

    function applyDeadlineState() {
      const closed = isVotingClosed();
      if (!closed) return;

      if (deadlinePill) {
        deadlinePill.textContent = "🔒 Голосование закрыто 7 января 2027 года";
      }

      let saved = null;
      try {
        saved = JSON.parse(localStorage.getItem(MY_SUBMISSION_KEY) || "null");
      } catch {
        saved = null;
      }

      if (saved && saved.full_name) {
        showConfirmation(saved);
      } else {
        form.classList.add("hidden");
        doneBox.classList.add("hidden");
        closedBox.classList.remove("hidden");
      }
    }

    // Restore previous submission if guest already responded on this device
    try {
      const saved = JSON.parse(localStorage.getItem(MY_SUBMISSION_KEY) || "null");
      if (saved && saved.full_name) {
        nameInput.value = saved.full_name;
        const attRadio = form.querySelector(`input[name="attending"][value="${saved.attending ? "yes" : "no"}"]`);
        if (attRadio) attRadio.checked = true;
        if (saved.company_type) {
          const compRadio = form.querySelector(`input[name="company_type"][value="${saved.company_type}"]`);
          if (compRadio) compRadio.checked = true;
        }
        if (saved.company_type === "С семьёй / детьми" && saved.guests_count >= 2) {
          familyCount = saved.guests_count;
          totalDisplay.textContent = String(familyCount);
        }
        updateCompanyUI();
        showConfirmation(saved);
      }
    } catch {
      // ignore storage errors
    }

    // Enforce deadline immediately and re-check every 15 seconds
    applyDeadlineState();
    setInterval(applyDeadlineState, 15000);

    editBtn.addEventListener("click", () => {
      if (isVotingClosed()) {
        applyDeadlineState();
        showToast("Приём ответов закрыт 7 января 2027 года");
        return;
      }
      doneBox.classList.add("hidden");
      form.classList.remove("hidden");
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      if (isVotingClosed()) {
        applyDeadlineState();
        showToast("Приём ответов закрыт 7 января 2027 года");
        return;
      }

      const fullName = nameInput.value.trim();
      if (!fullName) {
        showToast("Пожалуйста, укажите имя и фамилию");
        return;
      }

      const attending = form.querySelector('input[name="attending"]:checked')?.value === "yes";
      const companyType = attending
        ? form.querySelector('input[name="company_type"]:checked')?.value || "Один / одна"
        : "Не придёт";

      let guestsCount = 0;
      if (attending) {
        if (companyType === "Один / одна") guestsCount = 1;
        else if (companyType === "С парой") guestsCount = 2;
        else guestsCount = familyCount;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Сохраняем ответ...";

      let existingId = null;
      try {
        const prev = JSON.parse(localStorage.getItem(MY_SUBMISSION_KEY) || "null");
        if (prev && prev.id) existingId = prev.id;
      } catch {
        existingId = null;
      }

      const payload = {
        full_name: fullName,
        attending,
        company_type: companyType,
        guests_count: guestsCount,
        updated_at: new Date().toISOString()
      };

      const sb = getSupabase();

      try {
        if (sb) {
          let savedRecord = null;
          if (existingId) {
            const { data, error } = await sb
              .from("rsvp_guests")
              .update(payload)
              .eq("id", existingId)
              .select()
              .single();
            if (!error && data) {
              savedRecord = data;
            }
          }

          if (!savedRecord) {
            const { data, error } = await sb
              .from("rsvp_guests")
              .insert([payload])
              .select()
              .single();
            if (error) throw error;
            savedRecord = data;
          }

          localStorage.setItem(MY_SUBMISSION_KEY, JSON.stringify(savedRecord));
          showConfirmation(savedRecord);
          showToast("Ответ успешно сохранён!");
        } else {
          // Local Demo Mode fallback when Supabase keys are not yet configured
          const list = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || "[]");
          const record = {
            id: existingId || "local-" + Date.now(),
            ...payload,
            created_at: new Date().toISOString()
          };
          const idx = list.findIndex((item) => item.id === record.id);
          if (idx >= 0) list[idx] = record;
          else list.unshift(record);

          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
          localStorage.setItem(MY_SUBMISSION_KEY, JSON.stringify(record));
          showConfirmation(record);
          showToast("Ответ сохранён (демо-режим)");
        }
      } catch (err) {
        console.error("RSVP error:", err);
        if (isVotingClosed()) {
          applyDeadlineState();
          showToast("Приём ответов закрыт 7 января 2027 года");
        } else {
          showToast("Не удалось отправить ответ. Проверьте интернет или настройки базы.");
        }
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Отправить ответ";
      }
    });
  }

  initConfigBindings();
  initSnow();
  initCountdown();
  initUtilityButtons();
  initRsvpForm();
})();
