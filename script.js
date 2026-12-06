const storageKey = "backpacking-predeparture-v1";

const checkboxes = [
  ...document.querySelectorAll(
    '#checklist input[name="predeparture"]'
  )
];

const progress = document.querySelector("#checklist-progress");
const saveNote = document.querySelector("#save-note");
const resetButton = document.querySelector("#reset-checklist");
const printButton = document.querySelector("#print-guide");

function updateProgress() {
  const completed = checkboxes.filter(
    checkbox => checkbox.checked
  ).length;

  progress.textContent =
    `${completed} of ${checkboxes.length} checks completed`;
}

function showStorageMessage(available) {
  saveNote.textContent = available
    ? "Checklist progress is saved in this browser."
    : "Progress cannot be saved in this browser. Keep this page open to retain your checks.";
}

function saveChecklist() {
  const selected = checkboxes
    .filter(checkbox => checkbox.checked)
    .map(checkbox => checkbox.value);

  try {
    localStorage.setItem(storageKey, JSON.stringify(selected));
    showStorageMessage(true);
  } catch {
    showStorageMessage(false);
  }
}

function loadChecklist() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(storageKey) || "[]"
    );

    if (Array.isArray(saved)) {
      checkboxes.forEach(checkbox => {
        checkbox.checked = saved.includes(checkbox.value);
      });
    }
  } catch {
    showStorageMessage(false);
  }

  updateProgress();
}

checkboxes.forEach(checkbox => {
  checkbox.addEventListener("change", () => {
    updateProgress();
    saveChecklist();
  });
});

resetButton.addEventListener("click", () => {
  checkboxes.forEach(checkbox => {
    checkbox.checked = false;
  });

  updateProgress();
  saveChecklist();
});

printButton.addEventListener("click", () => {
  window.print();
});

loadChecklist();

const gearFilters = document.querySelector("#gear-filters");
const categoryFilter = document.querySelector("#gear-category");
const applicabilityFilter = document.querySelector("#gear-applicability");
const gearCards = [...document.querySelectorAll(".gear-card[data-category]")];
const gearGroups = [...document.querySelectorAll("[data-gear-group]")];
const gearCount = document.querySelector("#gear-count");
const gearEmpty = document.querySelector("#gear-empty");

function filterGear() {
  let visible = 0;

  gearCards.forEach(card => {
    const matchesCategory = categoryFilter.value === "all" ||
      categoryFilter.value === card.dataset.category;
    const matchesApplicability = applicabilityFilter.value === "all" ||
      applicabilityFilter.value === card.dataset.applicability;

    card.hidden = !(matchesCategory && matchesApplicability);
    if (!card.hidden) visible += 1;
  });

  gearGroups.forEach(group => {
    group.hidden = ![...group.querySelectorAll(".gear-card")]
      .some(card => !card.hidden);
  });

  gearCount.textContent = visible === gearCards.length
    ? `Showing all ${gearCards.length} items`
    : `Showing ${visible} of ${gearCards.length} items`;
  gearEmpty.hidden = visible !== 0;
}

categoryFilter.addEventListener("change", filterGear);
applicabilityFilter.addEventListener("change", filterGear);
document.querySelector("#clear-gear-filters").addEventListener("click", () => {
  categoryFilter.value = "all";
  applicabilityFilter.value = "all";
  filterGear();
});

filterGear();
gearFilters.hidden = false;

// Print every item's instructions, even when a filtered view is on screen.
let gearPrintState;
window.addEventListener("beforeprint", () => {
  if (gearPrintState) return;
  const details = [...document.querySelectorAll("#gear details")];
  gearPrintState = {
    category: categoryFilter.value,
    applicability: applicabilityFilter.value,
    details: details.map(element => [element, element.open])
  };
  categoryFilter.value = "all";
  applicabilityFilter.value = "all";
  filterGear();
  details.forEach(element => { element.open = true; });
});

window.addEventListener("afterprint", () => {
  if (!gearPrintState) return;
  categoryFilter.value = gearPrintState.category;
  applicabilityFilter.value = gearPrintState.applicability;
  gearPrintState.details.forEach(([element, open]) => { element.open = open; });
  gearPrintState = undefined;
  filterGear();
});

// Overview links also work when their destination is hidden by a gear filter.
document.querySelector(".gear-overview").addEventListener("click", event => {
  const link = event.target.closest(".gear-detail-link");
  if (!link) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  categoryFilter.value = "all";
  applicabilityFilter.value = "all";
  filterGear();
  target.closest(".gear-card").querySelector("details").open = true;
});

// Track the last section heading above the reading line, including long gear sections.
const sectionDotLinks = [...document.querySelectorAll(".section-dot-link")];
const sectionDotTargets = sectionDotLinks.map(link => document.getElementById(link.hash.slice(1)));
let sectionDotFrame = false;
function updateSectionDots() {
  const readingLine = Math.min(window.innerHeight * 0.3, 180);
  let active = 0;
  sectionDotTargets.forEach((target, index) => {
    if (target.getBoundingClientRect().top <= readingLine) active = index;
  });
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
    active = sectionDotLinks.length - 1;
  }
  sectionDotLinks.forEach((link, index) => {
    if (index === active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
  sectionDotFrame = false;
}
function scheduleSectionDots() {
  if (!sectionDotFrame) {
    sectionDotFrame = true;
    window.requestAnimationFrame(updateSectionDots);
  }
}
window.addEventListener("scroll", scheduleSectionDots, { passive: true });
window.addEventListener("resize", scheduleSectionDots);
window.addEventListener("load", scheduleSectionDots);
// Keep a tapped label visible briefly without requiring a second tap to navigate.
let sectionDotLabelTimer;
sectionDotLinks.forEach(link => {
  link.addEventListener("click", () => {
    window.clearTimeout(sectionDotLabelTimer);
    sectionDotLinks.forEach(other => other.classList.remove("is-revealed"));
    link.classList.add("is-revealed");
    sectionDotLabelTimer = window.setTimeout(() => link.classList.remove("is-revealed"), 1800);
  });
});
updateSectionDots();

// Compact touch navigation; desktop retains independently expanding dots.
const mobileSectionToggle = document.querySelector(".mobile-section-toggle");
const quickSectionNav = document.querySelector("#quick-section-nav");
mobileSectionToggle.hidden = false;
function closeQuickSections() {
  quickSectionNav.classList.remove("is-open");
  mobileSectionToggle.setAttribute("aria-expanded", "false");
}
mobileSectionToggle.addEventListener("click", () => {
  const open = quickSectionNav.classList.toggle("is-open");
  mobileSectionToggle.setAttribute("aria-expanded", String(open));
});
sectionDotLinks.forEach(link => link.addEventListener("click", () => {
  closeQuickSections();
  if (window.matchMedia("(max-width: 700px)").matches) mobileSectionToggle.focus({ preventScroll: true });
}));
document.addEventListener("click", event => {
  if (!quickSectionNav.contains(event.target) && !mobileSectionToggle.contains(event.target)) closeQuickSections();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && quickSectionNav.classList.contains("is-open")) {
    closeQuickSections();
    mobileSectionToggle.focus();
  }
});

// Preserve the full-image links as a fallback when dialog is unsupported.
const imageViewer = document.querySelector("#image-viewer");
const viewerImage = document.querySelector("#image-viewer-image");
const viewerStage = document.querySelector(".image-viewer-stage");
const zoomIn = document.querySelector("#image-zoom-in");
const zoomOut = document.querySelector("#image-zoom-out");
const zoomReset = document.querySelector("#image-zoom-reset");
let viewerZoom = 1;
let viewerLink;
function resizeViewerImage() {
  if (!viewerImage.naturalWidth) return;
  const fitWidth = Math.min(viewerImage.naturalWidth, viewerStage.clientWidth);
  viewerImage.style.width = `${Math.round(fitWidth * viewerZoom)}px`;
  document.querySelector("#image-zoom-value").textContent = `${Math.round(viewerZoom * 100)}%`;
  zoomOut.disabled = viewerZoom <= 1;
  zoomIn.disabled = viewerZoom >= 4;
}
viewerImage.addEventListener("load", resizeViewerImage);
document.querySelectorAll("main .diagram-image-link").forEach(link => {
  link.addEventListener("click", event => {
    if (typeof imageViewer.showModal !== "function" || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    viewerLink = link;
    viewerZoom = 1;
    viewerImage.alt = link.querySelector("img").alt;
    viewerImage.src = link.href;
    imageViewer.showModal();
    document.body.classList.add("image-viewer-open");
    resizeViewerImage();
    viewerStage.scrollTo(0, 0);
    document.querySelector("#image-viewer-close").focus();
  });
});
zoomIn.addEventListener("click", () => { viewerZoom = Math.min(4, viewerZoom + 0.5); resizeViewerImage(); });
zoomOut.addEventListener("click", () => { viewerZoom = Math.max(1, viewerZoom - 0.5); resizeViewerImage(); });
zoomReset.addEventListener("click", () => { viewerZoom = 1; resizeViewerImage(); viewerStage.scrollTo(0, 0); });
document.querySelector("#image-viewer-close").addEventListener("click", () => imageViewer.close());
imageViewer.addEventListener("close", () => {
  document.body.classList.remove("image-viewer-open");
  if (viewerLink) viewerLink.focus({ preventScroll: true });
});
window.addEventListener("resize", () => { if (imageViewer.open) resizeViewerImage(); });
