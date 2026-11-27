// Light / dark switch. The choice is remembered on this device; without one, the system setting applies.
(function () {
  var root = document.documentElement, btn = document.getElementById("theme");
  if (!btn) return;
  btn.addEventListener("click", function () {
    var dark = root.dataset.theme ? root.dataset.theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
  });
})();
