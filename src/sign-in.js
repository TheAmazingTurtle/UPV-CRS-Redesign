// "Sign in to CRS" card: one Student button, with Faculty and Admin as small links underneath.
// The links come from the site's own login buttons.
(() => {
  const C = globalThis.CRSX;
  if (!C) return;

  Object.assign(C.icons, {
    login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
    cap: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
  });

  C.feature("sign in", () => {
    const panel = C.right?.querySelector(".login-panel");
    const loginHref = (cls) => panel?.querySelector(`a.login-btn.${cls}`)?.getAttribute("href");
    const student = loginHref("student");
    if (!student) return;
    const others = [["Faculty", loginHref("faculty")], ["Admin", loginHref("staff")]].filter(([, h]) => h);

    C.addCard(C.card("login", "Sign in to CRS", `
      <a class="crsx-signin-main" href="${C.escHtml(student)}">${C.svg("cap")}<span>Student login</span></a>
      ${others.length ? `<p class="crsx-signin-alt">${others
        .map(([label, h]) => `<a href="${C.escHtml(h)}">${label}</a>`)
        .join('<span aria-hidden="true">&middot;</span>')}</p>` : ""}`,
      `<p class="crsx-card-sub">Use your UP Mail account</p>`));
  });
})();
