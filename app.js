const STORAGE_KEY = "replay.public-videos.v1";
const profileForm = document.querySelector("#profile-form");
const usernameInput = document.querySelector("#username");
const profileMessage = document.querySelector("#profile-message");
const form = document.querySelector("#replay-form");
const urlInput = document.querySelector("#video-url");
const titleInput = document.querySelector("#video-title");
const message = document.querySelector("#form-message");
const storageMessage = document.querySelector("#storage-message");
const replayList = document.querySelector("#replay-list");
const replayCount = document.querySelector("#replay-count");
const emptyState = document.querySelector("#empty-state");
const noResults = document.querySelector("#no-results");
const searchInput = document.querySelector("#search-input");

let replays = [];
let storageAvailable = true;

profileForm.addEventListener("submit", (event) => {
  event.preventDefault();
  profileMessage.textContent = "";

  const username = usernameInput.value.trim().replace(/^@/, "");
  if (!/^[A-Za-z0-9._]{2,24}$/.test(username)) {
    profileMessage.textContent = "Masukkan username TikTok yang valid (2–24 huruf, angka, titik, atau garis bawah).";
    usernameInput.focus();
    return;
  }

  window.open(`https://www.tiktok.com/@${encodeURIComponent(username)}`, "_blank", "noopener,noreferrer");
});

function parseTikTokUrl(value) {
  let url;

  try {
    url = new URL(value);
  } catch {
    return null;
  }

  const hostname = url.hostname.toLowerCase();
  if (url.protocol !== "https:" || (hostname !== "tiktok.com" && !hostname.endsWith(".tiktok.com"))) {
    return null;
  }

  const match = url.pathname.match(/^\/(@[\w.-]+)\/video\/(\d+)\/?$/);
  return match
    ? { id: match[2], url: `https://www.tiktok.com/${match[1]}/video/${match[2]}` }
    : null;
}

function loadReplays() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];

    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error("Invalid saved replay list");

    return parsed.filter((item) =>
      item &&
      typeof item.id === "string" &&
      typeof item.url === "string" &&
      parseTikTokUrl(item.url)?.id === item.id &&
      typeof item.title === "string"
    );
  } catch {
    storageAvailable = false;
    storageMessage.textContent = "Penyimpanan lokal tidak dapat dibaca. Replay baru tidak akan tersimpan setelah halaman ditutup.";
    return [];
  }
}

function saveReplays() {
  if (!storageAvailable) return;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(replays));
  } catch {
    storageAvailable = false;
    storageMessage.textContent = "Penyimpanan lokal tidak tersedia. Replay ini hanya tersimpan selama halaman terbuka.";
  }
}

function makeCard(replay) {
  const card = document.createElement("article");
  card.className = "replay-card";
  card.dataset.search = `${replay.title} ${replay.url}`.toLowerCase();

  const player = document.createElement("div");
  player.className = "player-wrap";

  const iframe = document.createElement("iframe");
  iframe.src = `https://www.tiktok.com/player/v1/${encodeURIComponent(replay.id)}`;
  iframe.title = `Pemutar TikTok: ${replay.title || "Replay publik"}`;
  iframe.loading = "lazy";
  iframe.allow = "encrypted-media; fullscreen; picture-in-picture";
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  player.append(iframe);

  const details = document.createElement("div");
  details.className = "card-details";

  const title = document.createElement("p");
  title.className = "card-title";
  title.textContent = replay.title || "Replay TikTok";

  const meta = document.createElement("div");
  meta.className = "card-meta";

  const label = document.createElement("span");
  label.textContent = "Video publik";

  const actions = document.createElement("div");
  actions.className = "card-actions";

  const openLink = document.createElement("a");
  openLink.href = replay.url;
  openLink.target = "_blank";
  openLink.rel = "noopener noreferrer";
  openLink.textContent = "Buka di TikTok ↗";

  const removeButton = document.createElement("button");
  removeButton.className = "remove-button";
  removeButton.type = "button";
  removeButton.textContent = "Hapus";
  removeButton.setAttribute("aria-label", `Hapus ${replay.title || "replay"}`);
  removeButton.addEventListener("click", () => {
    replays = replays.filter((item) => item.id !== replay.id);
    saveReplays();
    renderReplays();
  });

  actions.append(openLink, removeButton);
  meta.append(label, actions);
  details.append(title, meta);
  card.append(player, details);
  return card;
}

function renderReplays() {
  replayCount.textContent = String(replays.length);
  replayList.replaceChildren(...replays.map(makeCard));
  emptyState.hidden = replays.length > 0;
  filterReplays();
}

function filterReplays() {
  const query = searchInput.value.trim().toLowerCase();
  const cards = [...replayList.children];
  let visibleCount = 0;

  for (const card of cards) {
    card.hidden = !card.dataset.search.includes(query);
    if (!card.hidden) visibleCount += 1;
  }

  noResults.hidden = replays.length === 0 || visibleCount > 0;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  message.textContent = "";

  const video = parseTikTokUrl(urlInput.value.trim());
  if (!video) {
    message.textContent = "Gunakan tautan video TikTok publik berbentuk tiktok.com/@kreator/video/ID.";
    urlInput.focus();
    return;
  }

  if (replays.some((replay) => replay.id === video.id)) {
    message.textContent = "Video ini sudah ada di koleksimu.";
    return;
  }

  const replay = {
    id: video.id,
    url: video.url,
    title: titleInput.value.trim()
  };
  replays = [replay, ...replays];
  saveReplays();
  renderReplays();
  form.reset();
  message.textContent = "Replay ditambahkan ke koleksimu.";
});

searchInput.addEventListener("input", filterReplays);
replays = loadReplays();
renderReplays();
