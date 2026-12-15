const DEFAULTS = { enabled: true, theme: "auto" };
const enabled = document.getElementById("enabled");
const seg = document.getElementById("theme");

function render(s) {
  enabled.checked = s.enabled;
  seg.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === s.theme));
}

chrome.storage.sync.get(DEFAULTS, render);

enabled.addEventListener("change", () => chrome.storage.sync.set({ enabled: enabled.checked }));
seg.addEventListener("click", (e) => {
  const v = e.target.dataset && e.target.dataset.v;
  if (!v) return;
  chrome.storage.sync.set({ theme: v });
  chrome.storage.sync.get(DEFAULTS, render);
});
