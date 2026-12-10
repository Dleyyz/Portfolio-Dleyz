import { parseCatalog, checkCapabilities, fallbackContent, controlLabel, viewerReducer, initialState } from "./catalog.js";

const LOAD_TIMEOUT_MS = 10000;
const RESTART_TIMEOUT_MS = 5000;
const $ = (id) => document.getElementById(id);

let entries = [];
let state = initialState;
let timer = null;
let launcher = null;
let launcherEntry = null;
let shownSession = null;
let modalTrigger = null;
let selectedEntry = null;
let syncArcadeHighlight = null;
let setArcadeConsolePower = null;

const photoAlbums = {
  about: [
    { src: "images/Passport%20Picture.jpg", alt: "Passport-style portrait of Adly Zaffrey Anif Edrusli", caption: "A little about me · portrait" },
    { src: "images/Pixelated%20Passport.jpeg", alt: "Pixel-art portrait of Adly Zaffrey Anif Edrusli", caption: "A little about me · pixel portrait" },
  ],
  experience: [],
};

const educationPhotos = [];

const env = () => ({
  wasm: typeof WebAssembly === "object",
  webgl: !!document.createElement("canvas").getContext("webgl"),
});

function el(tag, props = {}, ...kids) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
}

function dispatch(ev) {
  const next = viewerReducer(state, ev);
  if (next === state) return;
  state = next;
  render();
}

function banner(msg) { $("banner").hidden = false; $("banner").append(el("p", {}, msg)); }

function renderCards() {
  const box = $("projects");
  if (!entries.length) { box.append(el("p", {}, "No projects available yet.")); return; }
  entries.forEach((e, i) => {
    const card = el("article", { id: `entry-${i}`, tabIndex: 0 },
      ...(e.image ? [el("img", {
        src: e.image,
        alt: e.alt,
        loading: "lazy",
        width: 640,
        height: 400,
        className: /icon/i.test(e.image) ? "project-icon" : "",
      })] : []),
      el("h3", { tabIndex: -1 }, e.title),
      el("p", {}, e.description),
      el("ul", { className: "tags" }, ...e.tags.map((t) => el("li", {}, t))));
    if (e.source) card.append(el("p", {}, el("a", { href: e.source }, "Source code")));
    if (e.demo) {
      const b = el("button", { className: "primary", textContent: "Try live demo", ariaLabel: controlLabel("Try live demo", e.title) });
      b.onclick = () => {
        selectProject(i);
        launcher = b;
        launcherEntry = i;
        dispatch({ type: "LAUNCH", entryId: i, missing: checkCapabilities(e.requires || [], env()) });
      };
      card.append(b);
    }
    const inspectBtn = el("button", {
      type: "button",
      className: "card-inspect",
      textContent: "Inspect full details",
      ariaLabel: controlLabel("Inspect details", e.title),
    });
    inspectBtn.addEventListener("click", () => openProjectModal(i, inspectBtn));
    card.append(inspectBtn);
    card.append(el("span", { className: "cartridge-contacts", ariaHidden: "true" }));

    card.addEventListener("click", (ev) => {
      if (ev.target.closest("a, button")) return;
      if (selectedEntry === i) { closeSelectedProject(); return; }
      selectProject(i, { closeViewer: true });
    });
    card.addEventListener("keydown", (ev) => {
      if (ev.target !== card) return;
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        if (selectedEntry === i) { closeSelectedProject(); return; }
        selectProject(i, { closeViewer: true });
      }
    });
    box.append(card);
  });
}

function selectProject(index, { closeViewer = false } = {}) {
  const e = entries[index];
  if (!e) return;
  selectedEntry = index;
  syncArcadeHighlight?.(index);

  document.querySelectorAll("#projects article").forEach((card, i) => {
    card.classList.remove("is-closing");
    const active = i === index;
    card.classList.toggle("is-selected", active);
    if (active) {
      card.dataset.selected = "true";
    } else {
      delete card.dataset.selected;
    }
  });

  if (closeViewer && state.status !== "closed") {
    launcher = $(`entry-${index}`);
    launcherEntry = index;
    dispatch({ type: "CLOSE" });
  }

  renderIdleConsole();
  $("status").textContent = `Selected ${e.title} for demo console`;
}

function closeSelectedProject() {
  if (selectedEntry === null) return;
  const closingIndex = selectedEntry;
  const card = $(`entry-${closingIndex}`);
  if (!card || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    clearSelectedProject();
    return;
  }
  if (card.classList.contains("is-closing")) return;

  card.classList.add("is-closing");
  const finishClosing = (event) => {
    if (event.target !== card || event.animationName !== "caseReturnToSlot") return;
    card.removeEventListener("animationend", finishClosing);
    if (selectedEntry === closingIndex) {
      clearSelectedProject();
    }
  };
  card.addEventListener("animationend", finishClosing);
}

function clearSelectedProject() {
  selectedEntry = null;
  document.querySelectorAll("#projects article").forEach((card) => {
    card.classList.remove("is-selected");
    card.classList.remove("is-closing");
    delete card.dataset.selected;
  });
  renderIdleConsole();
  $("status").textContent = "Console selection cleared";
}

function renderIdleConsole() {
  const idle = $("idle");
  const screen = idle?.querySelector(".screen");
  if (!idle || !screen) return;

  if (selectedEntry === null || !entries[selectedEntry]) {
    idle.classList.remove("has-selection");
    delete idle.dataset.accent;
    screen.replaceChildren(
      el("p", { className: "idle-title" }, "Console idle"),
      el("p", {}, "Choose a project with a live demo and press Try live demo to run it here.")
    );
    return;
  }

  const i = selectedEntry;
  const e = entries[i];
  const num = String(i + 1).padStart(2, "0");
  idle.classList.add("has-selection");
  idle.dataset.accent = String((i % 4) + 1);

  const actions = el("div", { className: "idle-actions" });
  if (e.demo) {
    const launchBtn = el("button", {
      type: "button",
      className: "primary",
      textContent: "Try live demo",
      ariaLabel: controlLabel("Try live demo", e.title),
    });
    launchBtn.onclick = () => {
      launcher = $(`entry-${i}`)?.querySelector("button.primary") || launchBtn;
      launcherEntry = i;
      dispatch({ type: "LAUNCH", entryId: i, missing: checkCapabilities(e.requires || [], env()) });
    };
    actions.append(launchBtn);
  }
  const inspectBtn = el("button", {
    type: "button",
    textContent: "Inspect details",
    ariaLabel: controlLabel("Inspect details", e.title),
  });
  inspectBtn.onclick = () => openProjectModal(i, inspectBtn);
  actions.append(inspectBtn);

  const ejectBtn = el("button", { type: "button", textContent: "Back to drawer" });
  ejectBtn.onclick = () => closeSelectedProject();
  actions.append(ejectBtn);

  screen.replaceChildren(
    el("span", { className: "idle-badge" }, `CARTRIDGE ${num} • SELECTED`),
    ...(e.image ? [el("img", {
      className: `idle-thumb${/icon/i.test(e.image) ? " project-icon" : ""}`,
      src: e.image,
      alt: e.alt,
      width: 640,
      height: 400,
    })] : []),
    el("p", { className: "idle-title" }, e.title),
    el("p", { className: "idle-status" },
      e.demo
        ? "Status: Ready to run in demo console."
        : "Status: Selected — no live demo URL linked yet."),
    el("ul", { className: "tags idle-tags" }, ...e.tags.map((t) => el("li", {}, t))),
    actions
  );
}

function openProjectModal(index, triggerEl) {
  const e = entries[index];
  const modal = $("project-modal");
  if (!e || !modal) return;

  modalTrigger = triggerEl || document.activeElement;
  modal.dataset.accent = String((index % 4) + 1);

  const num = String(index + 1).padStart(2, "0");
  const deviceLabel = e.device ? ` • ${e.device === "browser" ? "Web App" : "Mobile App"}` : "";
  $("modal-badge").textContent = `CARTRIDGE ${num}${deviceLabel}`;

  const media = $("modal-media");
  media.replaceChildren();
  if (e.image) {
    media.hidden = false;
    media.append(el("img", {
      src: e.image,
      alt: e.alt,
      width: 640,
      height: 400,
      className: /icon/i.test(e.image) ? "project-icon" : "",
    }));
  } else {
    media.hidden = true;
  }

  $("modal-title").textContent = e.title;
  $("modal-description").textContent = e.description;
  $("modal-tags").replaceChildren(...e.tags.map((t) => el("li", {}, t)));

  const actions = $("modal-actions");
  actions.replaceChildren();
  if (e.demo) {
    const demoBtn = el("button", {
      type: "button",
      className: "primary",
      textContent: "Try live demo",
      ariaLabel: controlLabel("Try live demo", e.title),
    });
    demoBtn.onclick = () => {
      closeProjectModal({ restoreFocus: false });
      const cardBtn = $(`entry-${index}`)?.querySelector("button.primary");
      launcher = cardBtn || triggerEl;
      launcherEntry = index;
      dispatch({ type: "LAUNCH", entryId: index, missing: checkCapabilities(e.requires || [], env()) });
    };
    actions.append(demoBtn);
  }
  if (e.source) {
    actions.append(el("a", { href: e.source, className: "project-modal__link", target: "_blank", rel: "noopener noreferrer" }, "Source code"));
  }
  if (e.requires?.length) {
    actions.append(el("span", { className: "project-modal__meta" }, `Requires: ${e.requires.join(", ")}`));
  }
  const doneBtn = el("button", { type: "button", textContent: "Close" });
  doneBtn.onclick = () => closeProjectModal();
  actions.append(doneBtn);

  modal.hidden = false;
  document.body.classList.add("modal-open");
  $("status").textContent = `Opened details for ${e.title}`;
  $("modal-close").focus();
}

function closeProjectModal({ restoreFocus = true } = {}) {
  const modal = $("project-modal");
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.classList.remove("modal-open");
  $("status").textContent = "Closed project details";
  if (restoreFocus && modalTrigger?.isConnected) {
    modalTrigger.focus();
  }
  modalTrigger = null;
}

function initProjectModal() {
  const modal = $("project-modal");
  if (!modal) return;
  $("modal-close")?.addEventListener("click", () => closeProjectModal());
  modal.querySelectorAll("[data-close-modal]").forEach((node) => {
    node.addEventListener("click", () => closeProjectModal());
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && !modal.hidden) {
      closeProjectModal();
    }
  });
}

function startTimer(s) {
  clearTimeout(timer);
  timer = setTimeout(() => dispatch({ type: "TIMEOUT", sessionId: s.sessionId }), s.restarting ? RESTART_TIMEOUT_MS : LOAD_TIMEOUT_MS);
}

function removeFrame() { $("frame").replaceChildren(); shownSession = null; }

function mountFrame(s) {
  const e = entries[s.entryId];
  removeFrame();
  shownSession = s.sessionId;
  // Same-origin demos are refused so the sandbox guarantee holds.
  if (new URL(e.demo, location.href).origin === location.origin) {
    queueMicrotask(() => dispatch({ type: "FAILED", sessionId: s.sessionId }));
    return;
  }
  const f = el("iframe", { title: `Live demo: ${e.title}`.slice(0, 80), referrerPolicy: "no-referrer" });
  f.setAttribute("sandbox", "allow-scripts allow-forms allow-pointer-lock");
  f.setAttribute("allow", "fullscreen");
  f.onload = () => dispatch({ type: "LOADED", sessionId: s.sessionId });
  f.onerror = () => dispatch({ type: "FAILED", sessionId: s.sessionId });
  f.src = e.demo;
  $("frame").append(el("div", { className: "overlay", textContent: "Loading…" }), f);
}

const ERRORS = {
  timeout: "The demo timed out.",
  failed: "The demo failed to load.",
  restartFailed: "Restart failed.",
};

function button(text, label, onclick, id) {
  return el("button", { id, textContent: text, ariaLabel: label, onclick });
}

function render() {
  const s = state;
  const viewer = $("viewer");
  const msg = $("message");
  const tb = $("toolbar");
  clearTimeout(timer);
  tb.replaceChildren();
  msg.replaceChildren();
  msg.hidden = true;

  if (s.status === "closed") {
    viewer.hidden = true;
    removeFrame();
    $("status").textContent = "Demo closed";
    const entry = $(`entry-${launcherEntry}`);
    (launcher?.isConnected ? launcher : entry?.querySelector("button") ?? entry?.querySelector("h3"))?.focus();
    return;
  }

  const e = entries[s.entryId];
  viewer.hidden = false;
  viewer.dataset.device = e.device || "phone";
  try { $("frame").dataset.url = new URL(e.demo, location.href).host; } catch { $("frame").dataset.url = ""; }
  const canRestart = s.status === "running" || s.reason === "restartFailed";
  if (canRestart) tb.append(button("Restart", controlLabel("Restart demo", e.title), () => dispatch({ type: "RESTART" })));
  tb.append(button("Close", controlLabel("Close demo", e.title), () => dispatch({ type: "CLOSE" })));
  if (document.fullscreenEnabled && s.status !== "error")
    tb.append(button("Fullscreen", controlLabel("Fullscreen demo", e.title), () => $("stage").requestFullscreen(), "fs"));

  if (s.status === "loading") {
    if (shownSession !== s.sessionId) { mountFrame(s); viewer.scrollIntoView({ block: "nearest" }); }
    startTimer(s);
    $("status").textContent = s.restarting ? "Restarting demo" : "Loading demo";
  } else if (s.status === "running") {
    $("frame").querySelector(".overlay")?.remove();
    $("status").textContent = "Demo running";
  } else {
    removeFrame();
    const text = s.reason === "unsupported"
      ? `This browser lacks: ${s.missing.join(", ")}.`
      : ERRORS[s.reason];
    msg.hidden = false;
    msg.append(el("p", { className: "err" }, text));
    if (s.reason === "timeout" || s.reason === "failed")
      msg.append(button("Retry", controlLabel("Retry demo", e.title), () => dispatch({ type: "RETRY" })));
    const fb = fallbackContent(e);
    if (fb.description) msg.append(el("p", {}, fb.description));
    if (fb.source) msg.append(el("p", {}, el("a", { href: fb.source }, "Source code")));
    $("status").textContent = text;
  }
}

async function init() {
  try {
    const res = await fetch("catalog.txt");
    if (!res.ok) throw new Error(res.status);
    const parsed = parseCatalog(await res.text());
    entries = parsed.entries;
    parsed.errors.forEach((er) => {
      const m = er.kind === "syntax" ? `Catalog syntax error on line ${er.line}: ${er.message}` : `Catalog entry "${er.entry}" is missing ${er.field}`;
      console.error(m); banner(m);
    });
  } catch {
    banner("Project catalog could not be loaded");
  }
  renderCards();
  initCredentialArchive();
  initPhotoComputer();
  initEducationTablet();
  initArcadeConsole();
  initProjectModal();
  initScrollAnimations();
  initSmoothNavigation();
  initSectionDirectory();
  initLampToggle();
}

function initCredentialArchive() {
  const filters = document.querySelector(".credential-filters");
  const list = document.querySelector("#certifications .entries");
  const dialog = document.querySelector(".achievement-dialog");
  if (!filters || !list || !dialog) return;

  const cards = [...list.querySelectorAll(":scope > li[data-credential-category]")];
  const buttons = [...filters.querySelectorAll("[data-credential-filter]")];
  const status = document.querySelector("[data-credential-filter-status]");
  const counts = { all: cards.length };
  const pendingHides = new Map();
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let filterVersion = 0;
  let dialogCloseTimer = null;
  let dialogTrigger = null;
  cards.forEach((card) => {
    const category = card.dataset.credentialCategory;
    counts[category] = (counts[category] || 0) + 1;
  });

  filters.querySelectorAll("[data-filter-count]").forEach((count) => {
    count.textContent = counts[count.dataset.filterCount] || 0;
  });
  const total = document.querySelector("[data-credential-total]");
  if (total) total.textContent = String(cards.length).padStart(2, "0");
  filters.hidden = false;

  const applyFilter = (selected) => {
    const version = ++filterVersion;
    buttons.forEach((item) => item.setAttribute("aria-pressed", String(item.dataset.credentialFilter === selected)));
    let visible = 0;
    cards.forEach((card) => {
      const shouldShow = selected === "all" || card.dataset.credentialCategory === selected;
      const pending = pendingHides.get(card);
      if (pending) clearTimeout(pending);
      pendingHides.delete(card);
      card.style.transitionDelay = "0ms";

      if (shouldShow) {
        visible++;
        card.hidden = false;
        card.classList.remove("is-filtering-out");
        card.classList.add("is-filtering-in");
        requestAnimationFrame(() => card.classList.remove("is-filtering-in"));
      } else if (!card.hidden) {
        card.classList.remove("is-filtering-in");
        card.classList.add("is-filtering-out");
        const timer = window.setTimeout(() => {
          if (version !== filterVersion || card.dataset.credentialCategory === selected) return;
          card.hidden = true;
          card.classList.remove("is-filtering-out");
          pendingHides.delete(card);
        }, reducedMotion.matches ? 0 : 210);
        pendingHides.set(card, timer);
      }
    });
    if (status) {
      const label = selected === "all" ? "achievements" : selected === "badge" ? "badges" : `${selected}s`;
      status.textContent = `Showing ${visible} ${label}.`;
    }
  };

  filters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-credential-filter]");
    if (!button) return;
    applyFilter(button.dataset.credentialFilter);
  });

  const closeDialog = () => {
    if (!dialog.open || dialog.classList.contains("is-closing")) return;
    if (reducedMotion.matches) {
      dialog.close();
      return;
    }
    dialog.classList.add("is-closing");
    dialogCloseTimer = window.setTimeout(() => {
      if (dialog.open) dialog.close();
      dialog.classList.remove("is-closing");
      dialogCloseTimer = null;
    }, 300);
  };

  list.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-credential-open]");
    if (!trigger) return;
    const card = trigger.closest(".achievement-card");
    if (!card) return;

    dialogTrigger = trigger;
    const title = card.querySelector(".achievement-card__title")?.textContent.trim() || "Achievement document";
    const type = card.querySelector(".credential-type")?.textContent.trim() || "Achievement";
    const rarity = card.querySelector(".credential-rarity")?.textContent.trim() || "";
    const issuer = card.dataset.credentialIssuer || "";
    const date = card.dataset.credentialDate || "";
    dialog.dataset.accent = card.classList.contains("achievement-card--legendary") ? "gold" : card.classList.contains("achievement-card--badge-teal") ? "teal" : card.classList.contains("achievement-card--research") ? "cyan" : card.classList.contains("achievement-card--programme") ? "violet" : "coral";
    dialog.querySelector("[data-dialog-index]").textContent = card.querySelector(".achievement-card__index")?.textContent.trim() || "A–00";
    dialog.querySelector("[data-dialog-category]").textContent = type;
    dialog.querySelector("[data-dialog-rarity]").textContent = rarity;
    dialog.querySelector("[data-dialog-title]").textContent = title;
    const issuerNode = dialog.querySelector("[data-dialog-issuer]");
    const dateNode = dialog.querySelector("[data-dialog-date]");
    issuerNode.textContent = issuer;
    dateNode.textContent = date;
    issuerNode.hidden = !issuer;
    dateNode.hidden = !date;

    const documentSlot = dialog.querySelector("[data-dialog-document]");
    documentSlot.replaceChildren();
    if (trigger.dataset.credentialKind === "image") {
      documentSlot.append(el("img", {
        src: trigger.dataset.credentialSrc,
        alt: `Preview of ${title}`,
        draggable: false,
      }));
    } else if (trigger.dataset.credentialKind === "pdf") {
      documentSlot.append(el("iframe", {
        src: `${trigger.dataset.credentialSrc}#toolbar=0&navpanes=0`,
        title: `${title} document preview`,
        loading: "lazy",
      }));
      documentSlot.append(el("a", {
        className: "achievement-document-open",
        href: trigger.dataset.credentialSrc,
        target: "_blank",
        rel: "noopener noreferrer",
        ariaLabel: `Open full preview of ${title} in a new tab`,
      }, "Open full preview"));
    } else {
      documentSlot.append(el("div", { className: "achievement-document-placeholder", textContent: "Document preview unavailable" }));
    }

    dialog.classList.remove("is-closing");
    if (dialogCloseTimer) clearTimeout(dialogCloseTimer);
    dialogCloseTimer = null;
    dialog.showModal();
    document.body.classList.add("archive-dialog-open");
    dialog.querySelector("[data-credential-close]").focus();
  });

  dialog.querySelector("[data-credential-close]").addEventListener("click", closeDialog);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeDialog();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });
  dialog.addEventListener("close", () => {
    document.body.classList.remove("archive-dialog-open");
    dialog.classList.remove("is-closing");
    dialog.querySelector("[data-dialog-document]").replaceChildren();
    dialogTrigger?.focus();
    dialogTrigger = null;
  });

  if (!reducedMotion.matches && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    cards.forEach((card) => {
      const trigger = card.querySelector(".achievement-card__trigger");
      trigger.addEventListener("pointermove", (event) => {
        const rect = trigger.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        trigger.style.setProperty("--tilt-x", `${(x * 3).toFixed(2)}deg`);
        trigger.style.setProperty("--tilt-y", `${(-y * 3).toFixed(2)}deg`);
      });
      trigger.addEventListener("pointerleave", () => {
        trigger.style.setProperty("--tilt-x", "0deg");
        trigger.style.setProperty("--tilt-y", "0deg");
      });
    });
  }
}

function initPhotoComputer() {
  document.querySelectorAll("[data-photo-computer]").forEach((computer) => {
    const image = computer.querySelector("[data-photo-image]");
    const caption = computer.querySelector("[data-photo-caption]");
    const empty = computer.querySelector("[data-photo-empty]");
    const game = computer.querySelector("[data-mini-game]");
    const gameOpenButton = computer.querySelector("[data-mini-game-open]");
    const status = computer.querySelector("[data-photo-status]");
    const announcement = computer.querySelector("[data-photo-announcement]");
    const shuffleButton = computer.querySelector("[data-photo-shuffle]");
    const albumButtons = [...computer.querySelectorAll("[data-photo-album]")];
    let activeAlbum = null;
    let activeIndex = -1;
    let gameInterval = null;
    let isPlaying = false;

    const stopGame = () => {
      clearInterval(gameInterval);
      gameInterval = null;
      isPlaying = false;
      if (game) {
        game.dataset.running = "false";
        game.querySelectorAll("[data-game-cell]").forEach((cell) => {
          cell.disabled = true;
          cell.classList.remove("is-target");
        });
      }
    };

    const showPhoto = (album, shuffle = true) => {
      stopGame();
      computer.dataset.currentScreen = "photos";
      if (game) game.hidden = true;
      gameOpenButton?.setAttribute("aria-pressed", "false");
      const photos = photoAlbums[album] || [];
      activeAlbum = album;
      albumButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.photoAlbum === album)));
      empty.hidden = photos.length > 0;
      image.hidden = photos.length === 0;
      caption.hidden = photos.length === 0;
      shuffleButton.disabled = photos.length < 2;

      if (!photos.length) {
        image.removeAttribute("src");
        empty.textContent = "No experience photos added yet.";
        caption.textContent = "";
        status.textContent = "0 PHOTOS · ALBUM EMPTY";
        announcement.textContent = "The Experience album has no photos yet.";
        return;
      }

      let nextIndex = Math.floor(Math.random() * photos.length);
      if (shuffle && photos.length > 1 && nextIndex === activeIndex) nextIndex = (nextIndex + 1) % photos.length;
      activeIndex = nextIndex;
      const photo = photos[nextIndex];
      image.src = photo.src;
      image.alt = photo.alt;
      caption.textContent = photo.caption;
      status.textContent = `${String(nextIndex + 1).padStart(2, "0")} / ${String(photos.length).padStart(2, "0")} PHOTOS`;
      announcement.textContent = `${photo.caption}, photo ${nextIndex + 1} of ${photos.length}.`;
    };

    albumButtons.forEach((button) => button.addEventListener("click", () => {
      const album = button.dataset.photoAlbum;
      if (album === activeAlbum) showPhoto(album);
      else { activeIndex = -1; showPhoto(album, false); }
    }));
    shuffleButton.addEventListener("click", () => {
      if (activeAlbum) showPhoto(activeAlbum);
    });

    if (!game || !gameOpenButton) return;
    const gameCells = [...game.querySelectorAll("[data-game-cell]")];
    const scoreDisplay = game.querySelector("[data-game-score]");
    const timeDisplay = game.querySelector("[data-game-time]");
    const gameMessage = game.querySelector("[data-game-message]");
    const startButton = game.querySelector("[data-game-start]");
    let score = 0;
    let secondsLeft = 15;
    let targetIndex = -1;

    const setTarget = () => {
      let next = Math.floor(Math.random() * gameCells.length);
      if (gameCells.length > 1 && next === targetIndex) next = (next + 1) % gameCells.length;
      targetIndex = next;
      gameCells.forEach((cell, index) => {
        cell.classList.toggle("is-target", index === targetIndex);
        cell.setAttribute("aria-label", `Pixel ${index + 1}${index === targetIndex ? ", glowing target" : ""}`);
      });
    };

    const endGame = () => {
      stopGame();
      isPlaying = false;
      targetIndex = -1;
      startButton.disabled = false;
      startButton.textContent = "PLAY AGAIN";
      gameMessage.textContent = `Time's up! You caught ${score} pixel${score === 1 ? "" : "s"}.`;
      status.textContent = `PIXEL CATCH · ${score} POINTS`;
      announcement.textContent = gameMessage.textContent;
      startButton.focus();
    };

    const startGame = () => {
      stopGame();
      isPlaying = true;
      score = 0;
      secondsLeft = 15;
      scoreDisplay.textContent = "00";
      timeDisplay.textContent = "15 SEC";
      game.dataset.running = "true";
      gameCells.forEach((cell) => { cell.disabled = false; cell.tabIndex = -1; });
      startButton.disabled = true;
      startButton.textContent = "PLAYING";
      gameMessage.textContent = "Use arrow keys or click the glowing pixel.";
      status.textContent = "PIXEL CATCH · 15 SECONDS";
      announcement.textContent = "Pixel Catch started. Catch the glowing pixel before time runs out.";
      setTarget();
      gameCells[targetIndex].tabIndex = 0;
      gameCells[targetIndex].focus();
      gameInterval = setInterval(() => {
        secondsLeft -= 1;
        timeDisplay.textContent = `${String(secondsLeft).padStart(2, "0")} SEC`;
        if (secondsLeft <= 0) endGame();
      }, 1000);
    };

    gameOpenButton.addEventListener("click", () => {
      stopGame();
      isPlaying = false;
      targetIndex = -1;
      activeAlbum = null;
      computer.dataset.currentScreen = "game";
      game.hidden = false;
      empty.hidden = true;
      image.hidden = true;
      caption.hidden = true;
      albumButtons.forEach((button) => button.setAttribute("aria-pressed", "false"));
      gameOpenButton.setAttribute("aria-pressed", "true");
      shuffleButton.disabled = true;
      startButton.disabled = false;
      startButton.textContent = "START";
      score = 0;
      secondsLeft = 15;
      scoreDisplay.textContent = "00";
      timeDisplay.textContent = "15 SEC";
      gameMessage.textContent = "Use arrow keys or click the glowing pixel.";
      status.textContent = "PIXEL CATCH · READY";
      announcement.textContent = "Pixel Catch game selected. Press Start to play.";
    });

    startButton.addEventListener("click", startGame);
    game.addEventListener("click", (event) => {
      const cell = event.target.closest("[data-game-cell]");
      if (!isPlaying || !cell || gameCells.indexOf(cell) !== targetIndex) return;
      score += 1;
      scoreDisplay.textContent = String(score).padStart(2, "0");
      announcement.textContent = `Score ${score}.`;
      setTarget();
    });
    game.addEventListener("keydown", (event) => {
      if (!isPlaying || !event.key.startsWith("Arrow")) return;
      const current = gameCells.indexOf(document.activeElement);
      if (current < 0) return;
      const row = Math.floor(current / 5);
      let next = current;
      if (event.key === "ArrowRight") next = Math.min(current + 1, row * 5 + 4);
      if (event.key === "ArrowLeft") next = Math.max(current - 1, row * 5);
      if (event.key === "ArrowDown") next = Math.min(current + 5, gameCells.length - 1);
      if (event.key === "ArrowUp") next = Math.max(current - 5, 0);
      if (next !== current) {
        event.preventDefault();
        gameCells[current].tabIndex = -1;
        gameCells[next].tabIndex = 0;
        gameCells[next].focus();
      }
    });
  });
}

function initEducationTablet() {
  const tablet = document.querySelector("[data-education-tablet]");
  if (!tablet || !educationPhotos.length) return;

  const image = tablet.querySelector("[data-education-image]");
  const caption = tablet.querySelector("[data-education-caption]");
  const count = tablet.querySelector("[data-education-count]");
  const status = tablet.querySelector("[data-education-status]");
  const announcement = tablet.querySelector("[data-education-announcement]");
  const previous = tablet.querySelector("[data-education-previous]");
  const next = tablet.querySelector("[data-education-next]");
  let activeIndex = 0;

  const showPhoto = () => {
    const photo = educationPhotos[activeIndex];
    image.src = photo.src;
    image.alt = photo.alt;
    caption.textContent = photo.caption;
    image.hidden = false;
    caption.hidden = false;
    tablet.querySelector("[data-education-empty]").hidden = true;
    count.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(educationPhotos.length).padStart(2, "0")}`;
    status.textContent = photo.caption;
    announcement.textContent = `${photo.caption}, photo ${activeIndex + 1} of ${educationPhotos.length}.`;
  };

  const move = (direction) => {
    activeIndex = (activeIndex + direction + educationPhotos.length) % educationPhotos.length;
    showPhoto();
  };

  previous.disabled = educationPhotos.length < 2;
  next.disabled = educationPhotos.length < 2;
  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  showPhoto();
}

function initArcadeConsole() {
  const consoleEl = document.querySelector(".hero-console");
  const screen = consoleEl?.querySelector(".hero-console__screen");
  const titleEl = consoleEl?.querySelector(".hero-console__title");
  const labelEl = consoleEl?.querySelector(".hero-console__screen-label");
  const copyEl = consoleEl?.querySelector(".hero-console__screen-copy");
  if (!consoleEl || !screen || !titleEl || !labelEl || !copyEl || !entries.length) return;

  let highlighted = 0;
  let hasHighlightedProject = false;
  const slots = consoleEl.querySelector(".hero-console__slots");
  slots?.replaceChildren(...entries.map(() => el("i")));

  const showProject = () => {
    hasHighlightedProject = true;
    const entry = entries[highlighted];
    titleEl.textContent = entry.title;
    labelEl.textContent = `CARTRIDGE ${String(highlighted + 1).padStart(2, "0")} / ${String(entries.length).padStart(2, "0")}`;
    copyEl.textContent = "A SELECT PROJECT · B INSPECT DETAILS";
    screen.dataset.state = "highlighted";
    consoleEl.querySelectorAll(".hero-console__slots i").forEach((slot, i) => {
      slot.classList.toggle("is-active", i === highlighted);
    });
  };

  syncArcadeHighlight = (index) => {
    highlighted = index;
    hasHighlightedProject = true;
    if (consoleEl.dataset.power !== "off") showProject();
  };

  setArcadeConsolePower = (isOn) => {
    consoleEl.dataset.power = isOn ? "on" : "off";
    consoleEl.querySelectorAll("[data-console-action]").forEach((control) => {
      control.disabled = !isOn;
    });

    if (!isOn) {
      screen.removeAttribute("data-state");
      labelEl.textContent = "PORTFOLIO SYSTEM";
      titleEl.textContent = "OFF";
      copyEl.textContent = "TURN LAMP ON TO RESUME";
      consoleEl.querySelectorAll(".hero-console__slots i").forEach((slot) => slot.classList.remove("is-active"));
      return;
    }

    if (hasHighlightedProject) {
      showProject();
    } else {
      screen.removeAttribute("data-state");
      labelEl.textContent = "PORTFOLIO SYSTEM";
      titleEl.textContent = "READY";
      copyEl.textContent = "ARROWS BROWSE · A SELECT · B INSPECT";
      consoleEl.querySelectorAll(".hero-console__slots i").forEach((slot) => slot.classList.remove("is-active"));
    }
  };

  setArcadeConsolePower(true);

  consoleEl.addEventListener("click", (event) => {
    const control = event.target.closest("[data-console-action]");
    if (!control) return;

    const action = control.dataset.consoleAction;
    if (action === "previous" || action === "next") {
      const direction = action === "next" ? 1 : -1;
      highlighted = (highlighted + direction + entries.length) % entries.length;
      showProject();
      return;
    }

    if (action === "select") {
      if (selectedEntry === highlighted) {
        closeSelectedProject();
        return;
      }
      selectProject(highlighted, { closeViewer: true });
      $(`entry-${highlighted}`)?.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "center",
      });
      return;
    }

    if (action === "inspect") openProjectModal(highlighted, control);
  });
}

// Smooth scroll navigation
function initSmoothNavigation() {
  document.querySelectorAll('.section-directory a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const targetId = this.getAttribute('href');
      const targetElement = document.querySelector(targetId);
      
      if (targetElement) {
        document.querySelectorAll('.section-directory a[aria-current="location"]').forEach(link => link.removeAttribute('aria-current'));
        this.setAttribute('aria-current', 'location');
        const elementPosition = targetElement.getBoundingClientRect().top;
        const destination = elementPosition + window.pageYOffset;

        window.scrollTo({
          top: destination,
          behavior: 'smooth'
        });
        
        // Add active class animation
        this.style.transform = 'scale(0.95)';
        setTimeout(() => {
          this.style.transform = '';
        }, 150);
      }
    });
  });
}

function initSectionDirectory() {
  const directory = document.querySelector('.section-directory');
  if (!directory) return;

  const links = [...directory.querySelectorAll('a[href^="#"]')];
  const sections = links
    .map(link => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scrollTimer;
  let frameRequested = false;

  const updateCurrent = () => {
    frameRequested = false;
    const marker = window.innerHeight * 0.46;
    let current = null;
    let lastPassed = null;

    for (const section of sections) {
      const bounds = section.getBoundingClientRect();
      if (bounds.top <= marker) lastPassed = section;
      if (bounds.top <= marker && bounds.bottom > marker) {
        current = section;
        break;
      }
    }
    current ||= lastPassed;

    links.forEach(link => {
      const active = current && link.getAttribute('href') === `#${current.id}`;
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });

    const activeLink = links.find(link => link.hasAttribute('aria-current'));
    if (activeLink) {
      const linkLeft = activeLink.offsetLeft;
      const linkRight = linkLeft + activeLink.offsetWidth;
      if (linkLeft < directory.scrollLeft || linkRight > directory.scrollLeft + directory.clientWidth) {
        directory.scrollTo({
          left: linkLeft - (directory.clientWidth - activeLink.offsetWidth) / 2,
          behavior: reducedMotion ? 'auto' : 'smooth'
        });
      }
    }
  };

  const onScroll = () => {
    directory.classList.add('is-scrolling');
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => directory.classList.remove('is-scrolling'), 180);
    if (!frameRequested) {
      frameRequested = true;
      requestAnimationFrame(updateCurrent);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', updateCurrent, { passive: true });
  updateCurrent();
}

// Scroll-triggered animations
function initScrollAnimations() {
  const observerOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -100px 0px"
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        if (entry.target.tagName === 'ARTICLE') {
          setTimeout(() => {
            entry.target.style.transitionDelay = '0s';
          }, 800);
        }
      }
    });
  }, observerOptions);

  // Observe all sections
  document.querySelectorAll('#about, #skills, #experience, #education, #certifications').forEach(section => {
    section.classList.add('fade-in');
    observer.observe(section);
  });

  // Observe section titles
  document.querySelectorAll('#about h2, #skills h2, #experience h2, #education h2, #certifications h2').forEach(title => {
    title.classList.add('slide-in-left');
    observer.observe(title);
  });

  // Observe skill groups
  document.querySelectorAll('.skill-groups > *').forEach((item, i) => {
    item.classList.add('scale-in');
    item.style.transitionDelay = `${i * 0.1}s`;
    observer.observe(item);
  });

  // Observe timeline items
  document.querySelectorAll('.timeline li').forEach((item, i) => {
    item.classList.add('slide-in-right');
    item.style.transitionDelay = `${i * 0.15}s`;
    observer.observe(item);
  });

  // Observe entries
  document.querySelectorAll('.entries li').forEach((item, i) => {
    item.classList.add('fade-in');
    item.style.transitionDelay = `${i * 0.1}s`;
    observer.observe(item);
  });

  // Observe project cards
  document.querySelectorAll('article').forEach((card, i) => {
    card.classList.add('scale-in');
    card.style.transitionDelay = `${i * 0.1}s`;
    observer.observe(card);
  });
}

// Interactive lamp toggle
function initLampToggle() {
  const lamp = document.querySelector('.hanging-lamp');
  const header = document.querySelector('header');
  
  if (!lamp || !header) return;

  const swing = () => {
    lamp.classList.remove('is-swinging');
    void lamp.offsetWidth;
    lamp.classList.add('is-swinging');
  };

  lamp.addEventListener('animationend', (event) => {
    if (event.target === lamp && event.animationName === 'lampSwing') {
      lamp.classList.remove('is-swinging');
    }
  });
  
  lamp.addEventListener('click', function() {
    // Toggle lamp state
    lamp.classList.toggle('lamp-off');
    header.classList.toggle('lamp-off');
    const isOff = lamp.classList.contains('lamp-off');
    document.body.classList.toggle('lamp-off', isOff);
    document.querySelectorAll('body > :not(header)').forEach(region => {
      region.inert = isOff;
    });
    const heroLayout = header.querySelector('.hero-layout');
    if (heroLayout) heroLayout.inert = isOff;
    lamp.setAttribute('aria-pressed', String(!isOff));
    lamp.setAttribute('aria-label', isOff ? 'Turn lamp on to restore the portfolio' : 'Turn lamp off to power down the portfolio');
    setArcadeConsolePower?.(!isOff);
    swing();
  });
}

init();
