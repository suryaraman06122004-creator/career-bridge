const ADMIN_PIN = "1234";
const STORAGE_KEY_DATA = "college_admission_data";
const STORAGE_KEY_CART = "college_admission_cart";
const STORAGE_KEY_VERSION = "college_admission_version";
const SESSION_KEY_AUTH = "college_admin_authenticated";
const DATA_VERSION = "1000";
const PAGE_SIZE = 24;
const MANAGE_PAGE_SIZE = 20;

let colleges = [];
let admissionCart = [];
let editingId = null;
let pendingPhotoBase64 = null;
let browsePage = 1;
let managePage = 1;
let browseSearch = "";
let manageSearch = "";

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const collegeGrid = $("#college-grid");
const emptyColleges = $("#empty-colleges");
const admissionList = $("#admission-list");
const emptyAdmission = $("#empty-admission");
const admissionBadge = $("#admission-badge");
const admissionPanel = $("#admission-panel");
const admissionOverlay = $("#admission-overlay");
const manageList = $("#manage-list");
const emptyManage = $("#empty-manage");
const pinModal = $("#pin-modal");
const manageModal = $("#manage-modal");
const toast = $("#toast");
const collegeSearch = $("#college-search");
const collegeCount = $("#college-count");
const paginationEl = $("#pagination");
const manageSearchEl = $("#manage-search");
const manageCount = $("#manage-count");
const managePaginationEl = $("#manage-pagination");

function normalizeImageUrl(url) {
  url = url.trim();
  if (!url) return "";
  if (url.startsWith("data:")) return url;
  if (!/^https?:\/\//i.test(url)) url = "https://" + url;
  return url;
}

function getPhotoFromForm() {
  return pendingPhotoBase64 || normalizeImageUrl($("#college-photo-url").value);
}

function formatFees(value) {
  const digits = String(value).replace(/[^\d]/g, "");
  if (!digits) return "";
  const num = parseInt(digits, 10);
  return "₹" + num.toLocaleString("en-IN") + " per year";
}

function parseFeesForEdit(value) {
  if (!value || value === "Not available") return "";
  const digits = String(value).replace(/[^\d]/g, "");
  return digits;
}

function normalizeMobile(value) {
  return String(value || "").replace(/[^\d+]/g, "").trim();
}

function normalizeCollege(college) {
  return {
    ...college,
    mobileNumber: college.mobileNumber && college.mobileNumber !== "Not available"
      ? normalizeMobile(college.mobileNumber)
      : "Not available",
  };
}

function normalizeAllColleges() {
  colleges = colleges.map(normalizeCollege);
}

function formatMobileDisplay(mobile) {
  if (!mobile || mobile === "Not available") return "";
  return mobile;
}

function mobileTelLink(mobile) {
  const num = normalizeMobile(mobile);
  return num ? `tel:${num}` : "";
}

function generateId() {
  return "college-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function saveData() {
  localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(colleges));
  localStorage.setItem(STORAGE_KEY_CART, JSON.stringify(admissionCart));
}

function loadFromStorage() {
  const stored = localStorage.getItem(STORAGE_KEY_DATA);
  const storedCart = localStorage.getItem(STORAGE_KEY_CART);
  if (stored) {
    try {
      colleges = JSON.parse(stored);
    } catch {
      colleges = [];
    }
  }
  if (storedCart) {
    try {
      admissionCart = JSON.parse(storedCart);
    } catch {
      admissionCart = [];
    }
  }
}

async function loadSeedData() {
  try {
    const res = await fetch("data/colleges.json");
    if (!res.ok) throw new Error("Failed to fetch");
    colleges = await res.json();
    saveData();
  } catch {
    colleges = [];
  }
}

async function initData() {
  loadFromStorage();
  const storedVersion = localStorage.getItem(STORAGE_KEY_VERSION);
  if (colleges.length === 0 || storedVersion !== DATA_VERSION) {
    await loadSeedData();
    localStorage.setItem(STORAGE_KEY_VERSION, DATA_VERSION);
  }
  normalizeAllColleges();
  saveData();
  renderAll();
}

function filterColleges(list, query) {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter((c) =>
    [c.name, c.place, c.feesStructure, c.hostelFees, c.mobileNumber]
      .join(" ")
      .toLowerCase()
      .includes(q)
  );
}

function getBrowseColleges() {
  return filterColleges(colleges, browseSearch);
}

function getManageColleges() {
  return filterColleges(colleges, manageSearch);
}

function renderPagination(container, currentPage, totalPages, onPageChange) {
  if (totalPages <= 1) {
    container.classList.add("hidden");
    container.innerHTML = "";
    return;
  }
  container.classList.remove("hidden");
  container.innerHTML = "";

  const prev = document.createElement("button");
  prev.type = "button";
  prev.className = "page-btn";
  prev.textContent = "Prev";
  prev.disabled = currentPage === 1;
  prev.addEventListener("click", () => onPageChange(currentPage - 1));
  container.appendChild(prev);

  const info = document.createElement("span");
  info.className = "page-info";
  info.textContent = `Page ${currentPage} of ${totalPages}`;
  container.appendChild(info);

  const next = document.createElement("button");
  next.type = "button";
  next.className = "page-btn";
  next.textContent = "Next";
  next.disabled = currentPage === totalPages;
  next.addEventListener("click", () => onPageChange(currentPage + 1));
  container.appendChild(next);
}

function validateCollege(obj) {
  return (
    obj &&
    typeof obj.id === "string" &&
    typeof obj.name === "string" &&
    typeof obj.place === "string" &&
    typeof obj.feesStructure === "string" &&
    typeof obj.hostelFees === "string" &&
    typeof obj.photo === "string" &&
    (obj.mobileNumber === undefined || typeof obj.mobileNumber === "string")
  );
}

function normalizeImportedColleges(data) {
  return data.map((c) => normalizeCollege({
    ...c,
    mobileNumber: c.mobileNumber || "Not available",
  }));
}

function validateCollegeArray(arr) {
  return Array.isArray(arr) && arr.every(validateCollege);
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function showToast(message, type = "default") {
  toast.textContent = message;
  toast.className = "toast";
  if (type !== "default") toast.classList.add(type);
  toast.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.add("hidden"), 2500);
}

function renderCollegeGrid() {
  collegeGrid.innerHTML = "";
  const filtered = getBrowseColleges();
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  if (browsePage > totalPages) browsePage = totalPages;
  if (browsePage < 1) browsePage = 1;

  collegeCount.textContent = filtered.length === colleges.length
    ? `${colleges.length} colleges`
    : `${filtered.length} of ${colleges.length} colleges`;

  if (filtered.length === 0) {
    emptyColleges.classList.remove("hidden");
    emptyColleges.textContent = browseSearch
      ? "No colleges match your search."
      : "No colleges available. Use Manage Menu to add colleges.";
    paginationEl.classList.add("hidden");
    return;
  }
  emptyColleges.classList.add("hidden");

  const start = (browsePage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(start, start + PAGE_SIZE);

  pageItems.forEach((college) => {
    const inCart = admissionCart.includes(college.id);
    const mobile = formatMobileDisplay(college.mobileNumber);
    const mobileHtml = mobile
      ? `<p class="college-card-detail college-card-phone"><strong>Mobile:</strong> <a href="${escapeHtml(mobileTelLink(mobile))}">${escapeHtml(mobile)}</a></p>`
      : "";
    const card = document.createElement("article");
    card.className = "college-card" + (inCart ? " in-cart" : "");
    card.dataset.id = college.id;
    card.innerHTML = `
      <img class="college-card-photo" src="${escapeHtml(college.photo)}" alt="${escapeHtml(college.name)}" referrerpolicy="no-referrer" loading="lazy" onerror="this.src='https://picsum.photos/400/250?random=99'">
      <div class="college-card-body">
        <h3 class="college-card-name">${escapeHtml(college.name)}</h3>
        <p class="college-card-place">${escapeHtml(college.place)}</p>
        <p class="college-card-detail"><strong>Fees:</strong> ${escapeHtml(college.feesStructure)}</p>
        <p class="college-card-detail"><strong>Hostel:</strong> ${escapeHtml(college.hostelFees)}</p>
        ${mobileHtml}
        <p class="college-card-hint">${inCart ? "✓ Added to admission" : "Click to add to admission"}</p>
      </div>
    `;
    card.querySelector(".college-card-phone a")?.addEventListener("click", (e) => e.stopPropagation());
    card.addEventListener("click", () => addToAdmission(college.id));
    collegeGrid.appendChild(card);
  });

  renderPagination(paginationEl, browsePage, totalPages, (page) => {
    browsePage = page;
    renderCollegeGrid();
    $("#home-section").scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function renderAdmissionCart() {
  admissionList.innerHTML = "";
  const cartColleges = admissionCart
    .map((id) => colleges.find((c) => c.id === id))
    .filter(Boolean);

  if (cartColleges.length === 0) {
    emptyAdmission.classList.remove("hidden");
  } else {
    emptyAdmission.classList.add("hidden");
  }

  cartColleges.forEach((college) => {
    const mobile = formatMobileDisplay(college.mobileNumber);
    const mobileHtml = mobile
      ? `<p class="admission-item-mobile"><a href="${escapeHtml(mobileTelLink(mobile))}">${escapeHtml(mobile)}</a></p>`
      : "";
    const item = document.createElement("div");
    item.className = "admission-item";
    item.innerHTML = `
      <img class="admission-item-photo" src="${escapeHtml(college.photo)}" alt="${escapeHtml(college.name)}" referrerpolicy="no-referrer" onerror="this.src='https://picsum.photos/56/56?random=99'">
      <div class="admission-item-info">
        <p class="admission-item-name">${escapeHtml(college.name)}</p>
        <p class="admission-item-place">${escapeHtml(college.place)}</p>
        <p class="admission-item-place">Fees: ${escapeHtml(college.feesStructure)}</p>
        ${mobileHtml}
      </div>
      <button type="button" class="admission-item-remove" data-id="${escapeHtml(college.id)}" aria-label="Remove">&times;</button>
    `;
    item.querySelector(".admission-item-mobile a")?.addEventListener("click", (e) => e.stopPropagation());
    item.querySelector(".admission-item-remove").addEventListener("click", (e) => {
      e.stopPropagation();
      removeFromAdmission(college.id);
    });
    admissionList.appendChild(item);
  });

  admissionBadge.textContent = admissionCart.length;
}

function renderManageList() {
  manageList.innerHTML = "";
  const filtered = getManageColleges();
  const totalPages = Math.max(1, Math.ceil(filtered.length / MANAGE_PAGE_SIZE));

  if (managePage > totalPages) managePage = totalPages;
  if (managePage < 1) managePage = 1;

  manageCount.textContent = filtered.length === colleges.length
    ? `${colleges.length} colleges`
    : `${filtered.length} of ${colleges.length} colleges`;

  if (filtered.length === 0) {
    emptyManage.classList.remove("hidden");
    emptyManage.textContent = manageSearch
      ? "No colleges match your search."
      : "No colleges yet. Use the form above to add one.";
    managePaginationEl.classList.add("hidden");
    return;
  }
  emptyManage.classList.add("hidden");

  const start = (managePage - 1) * MANAGE_PAGE_SIZE;
  const pageItems = filtered.slice(start, start + MANAGE_PAGE_SIZE);

  pageItems.forEach((college) => {
    const mobile = formatMobileDisplay(college.mobileNumber);
    const mobileHtml = mobile
      ? `<p class="manage-item-mobile"><a href="${escapeHtml(mobileTelLink(mobile))}">${escapeHtml(mobile)}</a></p>`
      : "";
    const item = document.createElement("div");
    item.className = "manage-item";
    item.innerHTML = `
      <div class="manage-item-info">
        <p class="manage-item-name">${escapeHtml(college.name)}</p>
        <p class="manage-item-place">${escapeHtml(college.place)}</p>
        <p class="manage-item-fees">Fees: ${escapeHtml(college.feesStructure)} | Hostel: ${escapeHtml(college.hostelFees)}</p>
        ${mobileHtml}
      </div>
      <div class="manage-item-actions">
        <button type="button" class="btn btn-secondary btn-sm edit-btn" data-id="${escapeHtml(college.id)}">Edit</button>
        <button type="button" class="btn btn-danger btn-sm delete-btn" data-id="${escapeHtml(college.id)}">Delete</button>
      </div>
    `;
    item.querySelector(".manage-item-mobile a")?.addEventListener("click", (e) => e.stopPropagation());
    item.querySelector(".edit-btn").addEventListener("click", () => openEditForm(college.id));
    item.querySelector(".delete-btn").addEventListener("click", () => deleteCollege(college.id));
    manageList.appendChild(item);
  });

  renderPagination(managePaginationEl, managePage, totalPages, (page) => {
    managePage = page;
    renderManageList();
  });
}

function renderAll() {
  renderCollegeGrid();
  renderAdmissionCart();
  renderManageList();
}

function addToAdmission(collegeId) {
  if (admissionCart.includes(collegeId)) {
    showToast("Already added to admission card", "warning");
    openAdmissionPanel();
    return;
  }
  admissionCart.push(collegeId);
  saveData();
  renderAll();
  showToast("Added to admission card", "success");
  openAdmissionPanel();
}

function removeFromAdmission(collegeId) {
  admissionCart = admissionCart.filter((id) => id !== collegeId);
  saveData();
  renderAll();
  showToast("Removed from admission card");
}

function clearAdmission() {
  if (admissionCart.length === 0) return;
  if (!confirm("Clear all colleges from admission card?")) return;
  admissionCart = [];
  saveData();
  renderAll();
  showToast("Admission card cleared");
}

function openAdmissionPanel() {
  admissionPanel.classList.add("open");
  admissionOverlay.classList.remove("hidden");
}

function closeAdmissionPanel() {
  admissionPanel.classList.remove("open");
  admissionOverlay.classList.add("hidden");
}

function isAdminAuthenticated() {
  return sessionStorage.getItem(SESSION_KEY_AUTH) === "true";
}

function openPinModal() {
  pinModal.classList.remove("hidden");
  $("#pin-input").value = "";
  $("#pin-error").classList.add("hidden");
  $("#pin-input").focus();
}

function closePinModal() {
  pinModal.classList.add("hidden");
}

function openManageModal() {
  manageModal.classList.remove("hidden");
  resetForm();
  renderManageList();
  $("#college-name").focus();
}

function closeManageModal() {
  manageModal.classList.add("hidden");
  resetForm();
}

function handleManageNav() {
  if (isAdminAuthenticated()) {
    openManageModal();
  } else {
    openPinModal();
  }
}

function resetForm() {
  editingId = null;
  pendingPhotoBase64 = null;
  $("#college-form").reset();
  $("#college-id").value = "";
  $("#photo-preview").classList.add("hidden");
  $("#photo-preview-status").textContent = "";
  $("#form-title").textContent = "Quick Add College";
  $("#save-college").textContent = "+ Add College";
  $("#cancel-form").classList.add("hidden");
}

function openAddForm() {
  resetForm();
  $("#college-name").focus();
}

function openEditForm(id) {
  const college = colleges.find((c) => c.id === id);
  if (!college) return;
  editingId = id;
  pendingPhotoBase64 = null;
  $("#college-id").value = college.id;
  $("#college-name").value = college.name;
  $("#college-mobile").value = college.mobileNumber === "Not available" ? "" : college.mobileNumber;
  $("#college-place").value = college.place === "Not specified" ? "" : college.place;
  $("#college-fees").value = parseFeesForEdit(college.feesStructure);
  $("#college-hostel").value = parseFeesForEdit(college.hostelFees);
  $("#college-photo-url").value = college.photo.startsWith("data:") ? "" : college.photo;
  $("#college-photo-file").value = "";
  $("#form-title").textContent = "Edit College";
  $("#save-college").textContent = "Save Changes";
  $("#cancel-form").classList.remove("hidden");
  previewPhotoFromUrl(college.photo);
  manageModal.scrollTop = 0;
  $("#college-name").focus();
}

function cancelEdit() {
  resetForm();
}

function createCollege(data) {
  const college = {
    id: generateId(),
    name: data.name.trim(),
    place: data.place.trim() || "Not specified",
    mobileNumber: data.mobileNumber.trim() || "Not available",
    feesStructure: data.feesStructure.trim(),
    hostelFees: data.hostelFees.trim() || "Not available",
    photo: data.photo.trim() || "https://picsum.photos/400/250?random=99",
  };
  colleges.push(college);
  saveData();
  renderAll();
  showToast("College added successfully", "success");
}

function updateCollege(id, data) {
  const index = colleges.findIndex((c) => c.id === id);
  if (index === -1) return;
  colleges[index] = {
    ...colleges[index],
    name: data.name.trim(),
    place: data.place.trim() || "Not specified",
    mobileNumber: data.mobileNumber.trim() || "Not available",
    feesStructure: data.feesStructure.trim(),
    hostelFees: data.hostelFees.trim() || "Not available",
    photo: data.photo.trim() || colleges[index].photo,
  };
  saveData();
  renderAll();
  showToast("College updated successfully", "success");
}

function deleteCollege(id) {
  const college = colleges.find((c) => c.id === id);
  if (!college) return;
  if (!confirm(`Delete "${college.name}"? This cannot be undone.`)) return;
  colleges = colleges.filter((c) => c.id !== id);
  admissionCart = admissionCart.filter((cid) => cid !== id);
  saveData();
  renderAll();
  showToast("College deleted");
}

function handleFormSubmit(e) {
  e.preventDefault();
  const name = $("#college-name").value.trim();
  const feesRaw = $("#college-fees").value.trim();
  const hostelRaw = $("#college-hostel").value.trim();
  const place = $("#college-place").value;
  const mobileNumber = normalizeMobile($("#college-mobile").value);
  const photo = getPhotoFromForm();

  if (!name) {
    showToast("Please enter college name", "warning");
    return;
  }
  if (!feesRaw.replace(/[^\d]/g, "")) {
    showToast("Please enter college fees (numbers only)", "warning");
    return;
  }

  const feesStructure = formatFees(feesRaw);
  const hostelFees = hostelRaw ? formatFees(hostelRaw) : "Not available";
  const data = { name, place, mobileNumber, feesStructure, hostelFees, photo };

  if (editingId) {
    updateCollege(editingId, data);
    resetForm();
  } else {
    createCollege(data);
    resetForm();
  }
}

function previewPhotoFromUrl(url) {
  const preview = $("#photo-preview");
  const img = $("#photo-preview-img");
  const status = $("#photo-preview-status");
  url = pendingPhotoBase64 || normalizeImageUrl(url || $("#college-photo-url").value);

  if (!url) {
    preview.classList.add("hidden");
    status.textContent = "";
    return;
  }

  preview.classList.remove("hidden");
  status.textContent = "Loading image...";
  img.referrerPolicy = "no-referrer";
  img.onload = () => {
    status.textContent = "Image loaded successfully";
    status.style.color = "var(--success)";
  };
  img.onerror = () => {
    status.textContent = "Could not load image. Check the link or try another image URL.";
    status.style.color = "var(--danger)";
  };
  img.src = url;
}

async function pastePhotoLink() {
  try {
    const text = await navigator.clipboard.readText();
    if (!text.trim()) {
      showToast("Clipboard is empty", "warning");
      return;
    }
    $("#college-photo-url").value = text.trim();
    pendingPhotoBase64 = null;
    previewPhotoFromUrl(text);
    showToast("Image link pasted", "success");
  } catch {
    showToast("Press Ctrl+V in the image field to paste", "warning");
    $("#college-photo-url").focus();
  }
}

function handlePhotoFile(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showToast("Please select an image file", "warning");
    return;
  }
  const reader = new FileReader();
  reader.onload = (ev) => {
    pendingPhotoBase64 = ev.target.result;
    $("#college-photo-url").value = "";
    previewPhotoFromUrl(pendingPhotoBase64);
  };
  reader.readAsDataURL(file);
}

function exportJSON() {
  const json = JSON.stringify(colleges, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "colleges.json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast("JSON exported successfully", "success");
}

function importJSON(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const data = JSON.parse(ev.target.result);
      if (!validateCollegeArray(data)) {
        showToast("Invalid JSON format. Each college needs id, name, place, feesStructure, hostelFees, photo.", "warning");
        return;
      }
      colleges = normalizeImportedColleges(data);
      localStorage.setItem(STORAGE_KEY_VERSION, DATA_VERSION);
      admissionCart = admissionCart.filter((id) => colleges.some((c) => c.id === id));
      saveData();
      renderAll();
      showToast("JSON imported successfully", "success");
    } catch {
      showToast("Failed to parse JSON file", "warning");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
}

function bindEvents() {
  $$(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nav = btn.dataset.nav;
      $$(".nav-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      if (nav === "home") {
        closeAdmissionPanel();
      } else if (nav === "admission") {
        openAdmissionPanel();
      } else if (nav === "manage") {
        handleManageNav();
      }
    });
  });

  $("#close-admission-panel").addEventListener("click", closeAdmissionPanel);
  admissionOverlay.addEventListener("click", closeAdmissionPanel);
  $("#clear-admission").addEventListener("click", clearAdmission);
  $("#proceed-admission").addEventListener("click", () => {
    if (admissionCart.length === 0) {
      showToast("Add at least one college first", "warning");
      return;
    }
    const names = admissionCart
      .map((id) => colleges.find((c) => c.id === id))
      .filter(Boolean)
      .map((c) => c.name)
      .join(", ");
    showToast(`Admission request submitted for: ${names}`, "success");
  });

  $("#pin-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const pin = $("#pin-input").value;
    if (pin === ADMIN_PIN) {
      sessionStorage.setItem(SESSION_KEY_AUTH, "true");
      closePinModal();
      openManageModal();
    } else {
      $("#pin-error").classList.remove("hidden");
    }
  });

  $("#pin-cancel").addEventListener("click", closePinModal);
  $("#close-manage").addEventListener("click", closeManageModal);
  $("#cancel-form").addEventListener("click", cancelEdit);
  $("#college-form").addEventListener("submit", handleFormSubmit);
  $("#college-photo-file").addEventListener("change", handlePhotoFile);
  $("#preview-photo-btn").addEventListener("click", () => previewPhotoFromUrl());
  $("#paste-photo-btn").addEventListener("click", pastePhotoLink);
  $("#college-photo-url").addEventListener("paste", () => {
    setTimeout(() => {
      pendingPhotoBase64 = null;
      previewPhotoFromUrl();
    }, 50);
  });
  $("#college-photo-url").addEventListener("blur", () => {
    if ($("#college-photo-url").value.trim()) previewPhotoFromUrl();
  });
  $("#college-fees").addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/[^\d]/g, "");
  });
  $("#college-hostel").addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/[^\d]/g, "");
  });
  $("#college-mobile").addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/[^\d]/g, "").slice(0, 15);
  });

  collegeSearch.addEventListener("input", (e) => {
    browseSearch = e.target.value;
    browsePage = 1;
    renderCollegeGrid();
  });

  manageSearchEl.addEventListener("input", (e) => {
    manageSearch = e.target.value;
    managePage = 1;
    renderManageList();
  });

  $("#export-json").addEventListener("click", exportJSON);
  $("#import-json").addEventListener("change", importJSON);

  pinModal.addEventListener("click", (e) => {
    if (e.target === pinModal) closePinModal();
  });

  manageModal.addEventListener("click", (e) => {
    if (e.target === manageModal) closeManageModal();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  initData();
});
