// "Need help?" card (replaces Contact Us): email, phone numbers and office address.
// Email and address come from the site's Contact Us text; phone numbers from the page footer.
(() => {
  const C = globalThis.CRSX;
  if (!C) return;

  Object.assign(C.icons, {
    headset: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    mobile: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  });

  function readContact(boxes) {
    const bolds = boxes.flatMap((b) => [...b.querySelectorAll("b")]).map((b) => C.clean(b.textContent));
    const email = bolds.find((t) => /^[^\s@]+@[^\s@]+$/.test(t)) || "crs.upvisayas@up.edu.ph";
    const office = (bolds.find((t) => /Hall|Bldg/i.test(t)) || "Villadolid Hall (Old Admin Bldg.), UP Visayas, Miagao, Iloilo").replace(/\.$/, "");
    // "Villadolid Hall (Old Admin Bldg.), UP Visayas, Miagao, Iloilo" -> building / town on two lines
    const cut = office.indexOf("), ") >= 0 ? office.indexOf("), ") + 1 : office.indexOf(",");
    const [line1, line2] = cut > 0 ? [office.slice(0, cut), office.slice(cut + 1).trim()] : [office, ""];
    return { email, line1, line2 };
  }

  // Phone numbers come from the page footer, e.g.
  //   "Phone: trunkline (033) 315-9631 / 315-9632 and local numbers 191-192"
  //   "Mobile No. (Calls Only): Smart/TNT-09854345235; Globe-09453446794"
  // and the CRS admin's local from the contact text ("or call local 2242").
  function readPhones(boxes) {
    const foot = C.clean(document.querySelector("#footer_shadow")?.textContent || "");
    const out = { landlines: [], local: "", mobiles: [], callsOnly: false };

    const tel = foot.match(/Phone:\s*(?:trunkline\s*)?(.+?)(?:\s+and\s+local\s+numbers?\s+([\d\s\u2013-]+?))?\s*(?:\||Mobile|E-?mail|$)/i);
    if (tel) {
      const area = (tel[1].match(/\((\d+)\)/) || [])[1] || "";
      out.landlines = tel[1].split("/").map((s) => s.trim()).filter(Boolean).map((s) => {
        const digits = s.replace(/\D/g, "");
        const full = /\(/.test(s) ? digits : area + digits;
        return { text: s, href: `tel:+63${full.replace(/^0/, "")}` };
      });
      out.footerLocal = tel[2] ? tel[2].trim() : "";
    }
    const adminLocal = C.clean(boxes.map((b) => b.textContent).join(" ")).match(/call\s+local\s+(\d+)/i);
    out.local = adminLocal ? adminLocal[1] : out.footerLocal || "";

    const mob = foot.match(/Mobile\s*No\.?\s*(\([^)]*\))?\s*:\s*([^|]+)/i);
    if (mob) {
      out.callsOnly = /calls?\s*only/i.test(mob[1] || "");
      out.mobiles = mob[2].split(/[;,]/).map((s) => s.trim()).filter(Boolean).map((s) => {
        const m = s.match(/^(.*?)[\s-]*((?:\+?63|0)9\d{9})\b/);
        if (!m) return null;
        const digits = m[2].replace(/^\+?63/, "0");
        return {
          network: m[1].trim(),
          text: digits.replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3"),
          href: `tel:+63${digits.slice(1)}`,
        };
      }).filter(Boolean);
    }
    return out;
  }

  C.feature("contact", () => {
    if (!C.side) return;
    const boxes = C.rightOriginal();
    const contact = readContact(boxes);
    const phones = readPhones(boxes);
    const esc = C.escHtml;

    C.addCard(C.card("headset", "Need help?", `
      <ul class="crsx-help">
        <li>${C.svg("mail", 16)}<a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></li>
        ${phones.landlines.length ? `<li>${C.svg("phone", 16)}<span>
          <span>${phones.landlines.map((n) => `<a href="${esc(n.href)}">${esc(n.text)}</a>`).join(" / ")}</span>
          <small>Trunkline${phones.local ? ` \u00b7 local ${esc(phones.local)}` : ""}</small></span></li>` : ""}
        ${phones.mobiles.length ? `<li>${C.svg("mobile", 16)}<span>
          ${phones.mobiles.map((n) => `<span><a href="${esc(n.href)}">${esc(n.text)}</a> <em>${esc(n.network)}</em></span>`).join("")}
          ${phones.callsOnly ? "<small>Calls only</small>" : ""}</span></li>` : ""}
        <li>${C.svg("pin", 16)}<span>${esc(contact.line1)}${contact.line2 ? `<small>${esc(contact.line2)}</small>` : ""}</span></li>
      </ul>`));
  });
})();
