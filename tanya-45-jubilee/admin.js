(function () {
  const cfg = window.INVITE_CONFIG || {};
  const LOCAL_STORAGE_KEY = "tanya_45_rsvp_demo_list";
  const ADMIN_AUTH_KEY = "tanya_45_admin_unlocked";

  let allGuests = [];
  let currentFilter = "all";
  let searchQuery = "";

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

  function updateDeadlineStatus() {
    const el = document.getElementById("voting-deadline-status");
    if (!el) return;
    if (isVotingClosed()) {
      el.textContent = "🔒 Сбор ответов закрыт (7 января 2027)";
    } else {
      el.textContent = `⏳ Приём ответов открыт до ${cfg.rsvpDeadlineDisplay || "7 января 2027 года"}`;
    }
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => el.classList.remove("show"), 3000);
  }

  function getSupabase() {
    const sbUrl = resolveSupabaseUrl();
    if (window.supabase && sbUrl && cfg.SUPABASE_ANON_KEY) {
      return window.supabase.createClient(sbUrl, cfg.SUPABASE_ANON_KEY);
    }
    return null;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatDate(iso) {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      return d.toLocaleString("ru-RU", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return "";
    }
  }

  function updateStats() {
    const attendingRows = allGuests.filter((g) => g.attending);
    const decliningRows = allGuests.filter((g) => !g.attending);

    const totalPeople = attendingRows.reduce((sum, g) => sum + (Number(g.guests_count) || 0), 0);
    const soloCount = attendingRows.filter((g) => g.company_type === "Один / одна").length;
    const pairCount = attendingRows.filter((g) => g.company_type === "С парой").length;
    const familyCount = attendingRows.filter((g) => g.company_type === "С семьёй / детьми").length;

    document.getElementById("stat-total-people").textContent = String(totalPeople);
    document.getElementById("stat-yes-forms").textContent = String(attendingRows.length);
    document.getElementById("stat-no-forms").textContent = String(decliningRows.length);

    document.getElementById("breakdown-text").textContent =
      `По формату (из пришедших): Один — ${soloCount} · Парами — ${pairCount} · С семьёй / детьми — ${familyCount}`;
  }

  function renderList() {
    const container = document.getElementById("guest-list");
    const filtered = allGuests.filter((g) => {
      if (currentFilter === "yes" && !g.attending) return false;
      if (currentFilter === "no" && g.attending) return false;
      if (searchQuery && !g.full_name.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      container.innerHTML = `<div class="empty-state">Пока нет записей в этой категории</div>`;
      return;
    }

    container.innerHTML = filtered
      .map((g) => {
        const statusBadge = g.attending
          ? `<span class="badge badge-yes">✓ Придёт · ${g.guests_count} чел.</span>`
          : `<span class="badge badge-no">✕ Не сможет</span>`;

        const typeBadge = g.attending
          ? `<span class="badge badge-type">${escapeHtml(g.company_type)}</span>`
          : "";

        return `
          <div class="guest-item">
            <div class="guest-main">
              <div class="guest-name">${escapeHtml(g.full_name)}</div>
              <div class="guest-meta">
                ${statusBadge}
                ${typeBadge}
                <span>${formatDate(g.updated_at || g.created_at)}</span>
              </div>
            </div>
            <button type="button" class="delete-btn" data-id="${escapeHtml(g.id)}" title="Удалить запись" aria-label="Удалить">
              🗑
            </button>
          </div>
        `;
      })
      .join("");

    container.querySelectorAll(".delete-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-id");
        if (!confirm("Удалить эту анкету из списка?")) return;
        await deleteGuest(id);
      });
    });
  }

  async function loadGuests() {
    updateDeadlineStatus();
    const sb = getSupabase();
    const statusEl = document.getElementById("connection-status");

    if (sb) {
      statusEl.innerHTML = `<span class="live-dot"></span><span>Облачная база · Обновляется само</span>`;
      const { data, error } = await sb
        .from("rsvp_guests")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error(error);
        showToast("Ошибка загрузки из Supabase. Проверьте setup.sql");
        return;
      }
      allGuests = data || [];
    } else {
      statusEl.innerHTML = `<span class="live-dot local"></span><span>Локальный демо-режим (впишите ключи Supabase в config.js)</span>`;
      allGuests = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || "[]");
    }

    updateStats();
    renderList();
  }

  async function deleteGuest(id) {
    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from("rsvp_guests").delete().eq("id", id);
      if (error) {
        showToast("Не удалось удалить запись");
        return;
      }
      allGuests = allGuests.filter((g) => String(g.id) !== String(id));
    } else {
      allGuests = allGuests.filter((g) => String(g.id) !== String(id));
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(allGuests));
    }
    updateStats();
    renderList();
    showToast("Запись удалена");
  }

  function initRealtime() {
    const sb = getSupabase();
    if (!sb) return;
    sb.channel("rsvp_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "rsvp_guests" },
        () => {
          loadGuests();
        }
      )
      .subscribe();
  }

  function initDashboardActions() {
    document.getElementById("refresh-btn").addEventListener("click", () => {
      loadGuests();
      showToast("Список обновлён");
    });

    document.querySelectorAll("#filter-tabs .tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#filter-tabs .tab-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentFilter = btn.getAttribute("data-filter");
        renderList();
      });
    });

    document.getElementById("search-input").addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderList();
    });

    // Copy neat summary for banquet hall
    document.getElementById("copy-list-btn").addEventListener("click", async () => {
      const attending = allGuests.filter((g) => g.attending);
      const total = attending.reduce((sum, g) => sum + (Number(g.guests_count) || 0), 0);

      if (attending.length === 0) {
        showToast("Пока нет подтверждённых гостей");
        return;
      }

      const lines = [
        `Список гостей на юбилей Тани (23.01.2027, 15:00):`,
        `Всего гостей: ${total} чел.`,
        ``,
        ...attending.map(
          (g, idx) => `${idx + 1}. ${g.full_name} — ${g.guests_count} чел. (${g.company_type})`
        )
      ];

      try {
        await navigator.clipboard.writeText(lines.join("\n"));
        showToast("Список скопирован! Можно вставить в мессенджер");
      } catch {
        showToast("Не удалось скопировать текст");
      }
    });

    // Export CSV
    document.getElementById("export-csv-btn").addEventListener("click", () => {
      if (allGuests.length === 0) {
        showToast("Список пока пуст");
        return;
      }

      const header = ["Имя и фамилия", "Статус", "Состав", "Количество человек", "Дата ответа"];
      const rows = allGuests.map((g) => [
        `"${String(g.full_name || "").replace(/"/g, '""')}"`,
        g.attending ? "Придёт" : "Не сможет",
        `"${String(g.company_type || "").replace(/"/g, '""')}"`,
        g.guests_count,
        `"${formatDate(g.updated_at || g.created_at)}"`
      ]);

      const csv = "\uFEFF" + [header.join(";"), ...rows.map((r) => r.join(";"))].join("\r\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Gosti_Yubiley_Tani_45.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Таблица CSV скачана");
    });
  }

  function unlockDashboard() {
    document.getElementById("pin-screen").classList.add("hidden");
    document.getElementById("dashboard").classList.remove("hidden");
    loadGuests();
    initRealtime();
    initDashboardActions();
  }

  function initPinGate() {
    const expectedPin = String(cfg.ADMIN_PIN || "1982");
    if (localStorage.getItem(ADMIN_AUTH_KEY) === expectedPin) {
      unlockDashboard();
      return;
    }

    const pinForm = document.getElementById("pin-form");
    const pinInput = document.getElementById("pin-input");
    const rememberBox = document.getElementById("remember-pin");

    pinForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (pinInput.value.trim() === expectedPin) {
        if (rememberBox.checked) {
          localStorage.setItem(ADMIN_AUTH_KEY, expectedPin);
        }
        unlockDashboard();
      } else {
        showToast("Неверный код доступа");
        pinInput.value = "";
        pinInput.focus();
      }
    });
  }

  initPinGate();
})();
