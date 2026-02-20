const menuBtn = document.querySelector(".menu-btn");
const nav = document.querySelector(".site-nav");
const navLinks = document.querySelectorAll(".site-nav a");
const form = document.getElementById("contactForm");
const msg = document.getElementById("formMsg");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (menuBtn && nav) {
  menuBtn.addEventListener("click", () => {
    nav.classList.toggle("is-open");
  });
}

navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    if (nav && nav.classList.contains("is-open")) {
      nav.classList.remove("is-open");
    }
  });
});

if (form && msg) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const text = form.message.value.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    msg.className = "form-msg";

    if (!name || !email || !text) {
      msg.textContent = "Completa todos los campos.";
      msg.classList.add("error");
      return;
    }

    if (!emailOk) {
      msg.textContent = "Escribe un email valido.";
      msg.classList.add("error");
      return;
    }

    msg.textContent = "Gracias. Tu mensaje fue enviado con exito.";
    msg.classList.add("ok");
    form.reset();
  });
}

const bookingForm = document.getElementById("bookingForm");
const bookingMsg = document.getElementById("bookingMsg");
const bookingRows = document.getElementById("bookingRows");
const bookingEmpty = document.getElementById("bookingEmpty");
const exportBookingsBtn = document.getElementById("exportBookingsBtn");
const clearBookingsBtn = document.getElementById("clearBookingsBtn");
const bookingDateInput = document.getElementById("bookingDate");
const bookingTimeSelect = document.getElementById("bookingTime");
const bookingServiceSelect = document.getElementById("bookingService");
const bookingStorageKey = "evolid_bookings";

const readBookings = () => {
  try {
    const raw = localStorage.getItem(bookingStorageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
};

const saveBookings = (bookings) => {
  try {
    localStorage.setItem(bookingStorageKey, JSON.stringify(bookings));
  } catch (error) {
    // If storage is unavailable, the UI keeps working for this session.
  }
};

const toIsoDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDate = (isoDate) => {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
};

const csvValue = (value) => {
  const text = String(value ?? "");
  if (text.includes('"') || text.includes(",") || text.includes("\n")) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
};

const normalizeServiceKey = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[_\s]+/g, "-")
    .toUpperCase()
    .trim();

if (
  bookingForm &&
  bookingMsg &&
  bookingRows &&
  bookingDateInput &&
  bookingTimeSelect &&
  bookingServiceSelect
) {
  let bookings = readBookings();
  const timeOptions = Array.from(bookingTimeSelect.options).filter((option) => option.value);

  timeOptions.forEach((option) => {
    option.dataset.label = option.textContent.trim();
  });

  bookingDateInput.min = toIsoDate(new Date());

  const requestedService = new URLSearchParams(window.location.search).get("service");
  if (requestedService) {
    const requestedKey = normalizeServiceKey(requestedService);
    const selectedOption = Array.from(bookingServiceSelect.options).find(
      (option) => normalizeServiceKey(option.value) === requestedKey
    );
    if (selectedOption) {
      bookingServiceSelect.value = selectedOption.value;
    }
  }

  const setBookingMessage = (text, type = "") => {
    bookingMsg.className = "form-msg";
    if (type) bookingMsg.classList.add(type);
    bookingMsg.textContent = text;
  };

  const refreshTimeOptions = () => {
    const selectedDate = bookingDateInput.value;
    const takenHours = new Set(
      bookings
        .filter((booking) => booking.date === selectedDate)
        .map((booking) => booking.time)
    );

    timeOptions.forEach((option) => {
      const baseLabel = option.dataset.label || option.textContent.trim();
      const isTaken = selectedDate && takenHours.has(option.value);
      option.disabled = Boolean(isTaken);
      option.textContent = isTaken ? `${baseLabel} (ocupada)` : baseLabel;
    });

    if (
      bookingTimeSelect.value &&
      timeOptions.some((option) => option.value === bookingTimeSelect.value && option.disabled)
    ) {
      bookingTimeSelect.value = "";
    }
  };

  const renderBookings = () => {
    const sorted = [...bookings].sort((a, b) =>
      `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
    );

    bookingRows.innerHTML = "";

    sorted.forEach((booking) => {
      const row = document.createElement("tr");
      const cells = [
        formatDate(booking.date),
        booking.time,
        booking.service,
        `${booking.name} (${booking.mode})`,
      ];

      cells.forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });

      const actionCell = document.createElement("td");
      actionCell.className = "booking-cell-action";
      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "booking-delete";
      deleteBtn.dataset.bookingDelete = booking.id;
      deleteBtn.textContent = "Quitar";
      actionCell.appendChild(deleteBtn);
      row.appendChild(actionCell);

      bookingRows.appendChild(row);
    });

    if (bookingEmpty) {
      bookingEmpty.style.display = sorted.length ? "none" : "block";
    }

    refreshTimeOptions();
  };

  bookingDateInput.addEventListener("change", refreshTimeOptions);

  bookingForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = bookingForm.bookingName.value.trim();
    const email = bookingForm.bookingEmail.value.trim();
    const service = bookingForm.bookingService.value;
    const date = bookingForm.bookingDate.value;
    const time = bookingForm.bookingTime.value;
    const mode = bookingForm.bookingMode.value;
    const notes = bookingForm.bookingNotes.value.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!name || !email || !service || !date || !time || !mode) {
      setBookingMessage("Completa los campos obligatorios.", "error");
      return;
    }

    if (!emailOk) {
      setBookingMessage("Escribe un email valido.", "error");
      return;
    }

    const duplicateSlot = bookings.some((booking) => booking.date === date && booking.time === time);
    if (duplicateSlot) {
      setBookingMessage("Ese horario ya esta reservado. Elige otro.", "error");
      return;
    }

    const booking = {
      id:
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}_${Math.random().toString(16).slice(2)}`,
      name,
      email,
      service,
      date,
      time,
      mode,
      notes,
      createdAt: new Date().toISOString(),
    };

    bookings = [...bookings, booking];
    saveBookings(bookings);
    renderBookings();
    bookingForm.reset();
    refreshTimeOptions();
    setBookingMessage("Reserva guardada correctamente.", "ok");
  });

  bookingRows.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const deleteId = target.dataset.bookingDelete;
    if (!deleteId) return;

    bookings = bookings.filter((booking) => booking.id !== deleteId);
    saveBookings(bookings);
    renderBookings();
    setBookingMessage("Reserva eliminada.", "ok");
  });

  exportBookingsBtn?.addEventListener("click", () => {
    if (!bookings.length) {
      setBookingMessage("No hay reservas para exportar.", "error");
      return;
    }

    const headers = [
      "Fecha",
      "Hora",
      "Servicio",
      "Nombre",
      "Email",
      "Modalidad",
      "Notas",
      "Creado",
    ];

    const sorted = [...bookings].sort((a, b) =>
      `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
    );
    const rows = sorted.map((booking) =>
      [
        formatDate(booking.date),
        booking.time,
        booking.service,
        booking.name,
        booking.email,
        booking.mode,
        booking.notes,
        booking.createdAt,
      ]
        .map(csvValue)
        .join(",")
    );

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `evolid-agendamiento-${toIsoDate(new Date())}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setBookingMessage("Exportacion CSV lista para Excel.", "ok");
  });

  clearBookingsBtn?.addEventListener("click", () => {
    if (!bookings.length) {
      setBookingMessage("No hay reservas para limpiar.", "error");
      return;
    }

    const confirmed = window.confirm("¿Eliminar todas las reservas guardadas?");
    if (!confirmed) return;

    bookings = [];
    saveBookings(bookings);
    renderBookings();
    setBookingMessage("Reservas eliminadas.", "ok");
  });

  renderBookings();
}

const revealTargets = document.querySelectorAll(
  ".page-hero .container > *, .home-subtitle .container > *, .home-carousel, .split-grid > *, .info-card, .value-item, .highlight-card, .cta-band, .service-item, .contact-info, .contact-form, .booking-form, .booking-panel"
);

if (!reduceMotion && revealTargets.length > 0 && "IntersectionObserver" in window) {
  revealTargets.forEach((element, index) => {
    element.classList.add("reveal");
    element.style.setProperty("--reveal-delay", `${(index % 6) * 70}ms`);
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.2,
      rootMargin: "0px 0px -8% 0px",
    }
  );

  revealTargets.forEach((element) => observer.observe(element));
}

const carousels = document.querySelectorAll("[data-carousel]");

carousels.forEach((carousel) => {
  const slides = Array.from(carousel.querySelectorAll(".carousel-slide"));
  const dots = Array.from(carousel.querySelectorAll("[data-carousel-dot]"));
  const prevBtn = carousel.querySelector("[data-carousel-prev]");
  const nextBtn = carousel.querySelector("[data-carousel-next]");

  if (slides.length < 2) return;

  let currentIndex = slides.findIndex((slide) => slide.classList.contains("is-active"));
  if (currentIndex < 0) currentIndex = 0;
  let timer = null;

  const setActive = (nextIndex) => {
    slides[currentIndex].classList.remove("is-active");
    dots[currentIndex]?.classList.remove("is-active");
    currentIndex = (nextIndex + slides.length) % slides.length;
    slides[currentIndex].classList.add("is-active");
    dots[currentIndex]?.classList.add("is-active");
  };

  const startAutoplay = () => {
    if (reduceMotion) return;
    stopAutoplay();
    timer = setInterval(() => setActive(currentIndex + 1), 4200);
  };

  const stopAutoplay = () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  };

  prevBtn?.addEventListener("click", () => {
    setActive(currentIndex - 1);
    startAutoplay();
  });

  nextBtn?.addEventListener("click", () => {
    setActive(currentIndex + 1);
    startAutoplay();
  });

  dots.forEach((dot, index) => {
    dot.addEventListener("click", () => {
      setActive(index);
      startAutoplay();
    });
  });

  carousel.addEventListener("mouseenter", stopAutoplay);
  carousel.addEventListener("mouseleave", startAutoplay);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopAutoplay();
    } else {
      startAutoplay();
    }
  });

  startAutoplay();
});
