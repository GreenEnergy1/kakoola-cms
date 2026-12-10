const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");

if (navToggle && navLinks) {
  navLinks.id = "primary-nav";

  const closeButton = document.createElement("button");
  closeButton.className = "nav-close";
  closeButton.type = "button";
  closeButton.textContent = "×";
  closeButton.setAttribute("aria-label", "Close navigation menu");
  navLinks.insertAdjacentElement("afterend", closeButton);

  const scrim = document.createElement("button");
  scrim.className = "nav-scrim";
  scrim.type = "button";
  scrim.setAttribute("aria-label", "Close navigation menu");
  scrim.hidden = true;
  navLinks.insertAdjacentElement("afterend", scrim);

  function setOpen(open) {
    navLinks.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    navToggle.textContent = open ? "×" : "☰";
    scrim.hidden = !open;
    document.body.classList.toggle("nav-open", open);
  }

  navToggle.addEventListener("click", () =>
    setOpen(navToggle.getAttribute("aria-expanded") !== "true"),
  );
  scrim.addEventListener("click", () => setOpen(false));
  closeButton.addEventListener("click", () => {
    setOpen(false);
    navToggle.focus();
  });
  navLinks.querySelectorAll("a").forEach((link) =>
    link.addEventListener("click", () => setOpen(false)),
  );
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth >= 900) setOpen(false);
  });
}
