// Forms card, alone in a new left column (base.css places it): the registrar's downloadable forms, grouped in tabs (Undergraduate, Graduate,
// Online Process, OUR Forms) with a search box that looks through every group.
// The list is copied from the registrar's "Downloadable Forms" Google Doc (one tab per group);
// the card's "All forms" link opens that doc (the link quick-links.js no longer shows as a tile).
(() => {
  const C = globalThis.CRSX;
  if (!C) return;

  Object.assign(C.icons, {
    forms: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M9 12h6M9 16h6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    external: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  });

  const DOC = "https://docs.google.com/document/d/1MNYm1uHHvLOPtyWajx-x9z1TqtRYLESyptSz_iZhq3c/preview";
  const drive = (id) => `https://drive.google.com/file/d/${id}/view`;

  // [tab label, full group name, Google Doc tab id, [[form name, link], ...]]
  const GROUPS = [
    ["Undergrad", "Undergraduate", "t.0", [
      ["Campus Map", drive("1ERLw9gfLO-vq8jEhv_ZEmn-rWNZTYZNv")],
      ["SPA for Freshmen", drive("1xoGVV3qetDfop-SW9ArKDf66XJpnqLTF")],
      ["Form 137 Request", drive("1auffKpORxqTgt1lACoeWjnEV2hfC4Ym4")],
      ["Admission Application (for Non-Filipino Citizens)", drive("1PO8L7nqpFSMsQwLPYeGJXm6bdwtw_D9C")],
      ["Admission Application (for Filipino Citizens)", drive("1uX9sr3rrC7WXCX_a5ZvxQBJi5RqkQi9q")],
      ["Application for Shifting", drive("1wvB0mOs0ypqZTcEwMzalf1NIGZlxNsGB")],
      ["Application for Leave of Absence", drive("1lbxyimk3r_USxWMaxQVVwa0LZPS1NWvV")],
      ["Return from Leave of Absence", drive("1Kiz8Iwfz5IFrhAu78KyCGE4erh9sgSvD")],
      ["Request to Cross-Register", drive("1rtABjzffdkyUm4z8J2Q3iNmBxdiiUUP2")],
      ["Requirements for Cross-registrants", drive("1aGUyKsQLVNzGgZ4fgPuZA4yduhNszzo1")],
      ["Application for Advance Credit", drive("1NJqgd0HAVknJlShXT0uSS2uFPDcsAtw6")],
      ["Application to Overload or Underload", drive("11nxWWSOSTMREyTb3aWxny23fsK-7aCTp")],
      ["Application for Waiver of Prerequisite", drive("1GOrmYSE_9mrAtXeRkoiPv0eSc9QWANMR")],
      ["Request to Change/Add/Cancel Matriculation", drive("1XqyKrqQk7YAz0e8m44uoO8EB47sddHRI")],
      ["Dropping of Subject", drive("1oUvYZ69Tkd6K6z3PYFK5Hfr5dtylCWvZ")],
      ["Permit to Complete INC or Remove 4", drive("1VUadPQ3zRg05jkF_QW-SmRCrQg-8_iCb")],
      ["Application for Substitution of Courses", drive("1JOYxhmifxyoZ7pcNfSZVnSMV6wc5wiDx")],
      ["Graduation Information Use Consent Form", drive("1LZql0REIoeKL1fAcahJbq4A9KK1qZRVO")],
      ["Application for Transfer (Within UP)", drive("1O1J6i8BWlvKwJ58ZZJ9t-XHmN4kxdTCi")],
      ["Advance Placement Exam", drive("1yQjVTix4nEkL6Y4aqmsYOB5ygavOSUON")],
      ["Student Loan Form", drive("1B6uoyjkRCFuwLEHaWwzhv6sMzZVyyl9O")],
      ["Laboratory Request Form", drive("1nduWqGvStqGsbpJgZWlMfDemseJQj9wp")],
      ["Student Entrance Health Examination Form (Freshmen)", drive("1GfI55xWk99TVfj0dtTlXMWJ4QJlR_CiC")],
      ["Student Annual Periodic Health Examination Form (Upperclass)", drive("1FIj_iSwDT4rzuQS9O76UMuoXnzdErmNY")],
      ["Dental Health Record", drive("1bHEpt5wdgENN7BebGPnsbDj71UfGxiho")],
      ["RSU Form No. 2 Application Form Upperclass Midyear", drive("1qYXjq1-P2WB_ougyJSkUrQ5-UD3K3rO4")],
      ["RSU Form No. 3 Dorm Contract", drive("14qjfCowsVARgQtp33cdRs9ibPjtgiCfh")],
      ["RSU Form No. 4 Appliance Declaration Form", drive("1juxbPotsPRqdwsUjsIslujRYbeIijdY4")],
      ["RSU Form No. 5 Certification of Guardianship", drive("1BewssYFFRIHx-cAeyIePBQJttCfQ2uZy")],
      ["RSU Form No. 5a Certification of Guardianship (UPHSI)", drive("16FlMA0k-_ceI3_yEtCJ9VdFTu2Ss_zCu")],
      ["Evaluation Form for Applicants from Boarding Houses and Private Dorms", drive("1QKr2MZjXHAvp5aH2ZFwjvgJnMqGooIYC")],
      ["Undertaking Waiver of Dorm Residents", drive("1JuwVz7LW_19ADwWNIDeV4tZIvAWiSGit")],
      ["Basic House Rules and Regulation", drive("1ZRDusQylHJ2A0aaLL4H0ahMQNgM_Kukz")],
    ]],
    ["Graduate", "Graduate", "t.vya2tmukbj3k", [
      ["Application for Admission", drive("1Bif-bDPFLUMRvoJmDcnZrSGvasdwnNr8")],
      ["Application for Comprehensive Examination", drive("1gRHX54d3_Pr5WKf4dyBi5DFbdvTnUNwL")],
      ["Appointment of External Critic (Thesis and Dissertation)", drive("12Edw7QOgnjC_xBjyXcnknYHqVHkj54JB")],
      ["Change of Special Problem, Thesis, or Dissertation Adviser", drive("1vYjU1UNPbB5Sn7qVcjac1Rfgun9rd4Ql")],
      ["Change of Study Plan", drive("19A0eJj2ut1-zFG2eO_gSnupUmggHVMgM")],
      ["Change/Addition of Matriculation", drive("1OtGdbK_DW08rzGmAwEATcayWSTslSX0F")],
      ["Clearance for Graduate Students", drive("1LNmr99x8hhgZX3l7IluvP999ZBwfrdJS")],
      ["Completion of INC/Removal of 4.0", drive("1EroVVDdA7OypCpEHc_yhn4KhQTsxT6hh")],
      ["Conduct of Comprehensive Exams (MMA & MSFS)", drive("1qJPcYv0EH94FGGm67V3eYP3-3ho8wGsQ")],
      ["Conduct of Doctoral Qualifying Exam, Dissertation Proposal and Final Defense", drive("17Xz6XwK1Ou37RXK9z5Ud2UPF3mTTn4Zf")],
      ["Conduct of Public Seminar", drive("1rG_XrREYs8XTA-TwwpYmZY4NC20lTMQw")],
      ["Conduct of Special Problem and Thesis Defense", drive("1eF4r2vqmmIcY9oYCuy--e4Ku6HAcMakJ")],
      ["Constitution of Special Problem, Thesis, Dissertation, and Doctoral Committee", drive("17nROgzoVL1beRy8mDopCEpX5ZRArWfap")],
      ["Cross Registration to Other CUs", drive("1hR0ykFZ99pl2pddEbLbcUx1bDKENeGMX")],
      ["Dropping of Courses", drive("19yqKSEWxHS-afZVrnVoZ30lUJfmWZ1RG")],
      ["Leave of Absence", drive("12ODeW7C1Bpxml_QJTOIOWE9J5ZPj2Y1D")],
      ["Readmission from AWOL", drive("1BeKCZFoQZSjy64GT4LAy-JEQYdcj5Xt7")],
      ["Readmission from LOA", drive("1vt-MunqcybEAoxXLI39F1g1ZA3mgvjVx")],
      ["Shifting to a New Degree Program", drive("1-WphJc7l3s5iBzDgkdYiiAo3I1MUuAX8")],
      ["Shifting to a Specialization of the Same Degree Program", drive("15XvcCr56J0C3uMDqaIo_Mrl7rlQD41pg")],
      ["Substitution of Courses", drive("1iwJILfcUISfZV9sbMyeX9igwvdIaYTGS")],
      ["Waiver of Maximum Residence Rule (MRR)", drive("1kMzry17tMTOasaNveiABcQdtkLIeuvAo")],
      ["Waiver of Prerequisites", drive("11esRd1ca0B2VxtJVve_hvIVRDPGS--rW")],
    ]],
    ["Process", "Online Process", "t.ib2n80455q6d", [
      ["Application for Admission", drive("17ut7R3M9cL5rAZ6w-6b_r9i5-E8zOito")],
      ["Freshman Student Directory Confirmation", drive("1GA_OuWs2IJ6w7h8cB5T0T9nG_R0M6mJA")],
      ["Application for MRR", drive("1wWUICUW7mHy2_c1ZOQf5t3UWNE2Lj9-u")],
      ["Registration Flowchart", drive("1lH8gOfgqp8IfNkLO8_BiO2YYpClGP_uo")],
      ["Detailed Registration Flowchart", drive("18whOAn_g3vDLtV0J-0iAJJV2v0aSDd5J")],
      ["Waiver of Pre-requisite", drive("1hUEmu4B2-Gc8XMaCXUjGO2zL4Dg4lftU")],
      ["Student Loan Application", drive("1hc5pCu9LRv9RqWhzcDUC4d6lZzsHcAXZ")],
    ]],
    ["OUR", "OUR Forms", "t.xbe74kdojfxq", [
      ["UPV-OUR Citizen's Charter", "https://docs.google.com/document/d/1Dj5fuFIc4jAaUfnveRA-Ma9cKttpLqx29zwr4VSc7pk/edit?tab=t.0"],
      ["Academic Documents Requests (OADRTS)", "https://oadrts.upv.edu.ph"],
      ["Waiver for Mailed Documents", "https://docs.google.com/document/d/1ksgj_-tlAFH5FQATZUtpi4EW3rZ2p61U/edit"],
      ["Honorable Dismissal Request Form (for transferee and currently enrolled students only)", drive("1dD6XSKgGivRoGphSTDT738Mj96XR-8Kw")],
      ["Request for Refund Form", drive("1ZYQOOkNrZ_8_7X8zmD6Ym7WE1UR0SlUV")],
      ["OUR Client Feedback Form", drive("109_MN63B-thH4yvMsBLmnrqBygUH5M6u")],
      ["OUR Service Standard and Flowchart", drive("1F8hBRFqMY2JcGPrpc7MoJbeghrbmh_rb")],
      ["OVPAA Curricular Revisions Template", "https://docs.google.com/document/d/1EcmLAUl2QZ4eQfxg7bp08cCC7FO4fqMU/edit"],
    ]],
  ];

  const esc = C.escHtml;
  const item = ([name, href], group) => `
    <li><a href="${esc(href)}" target="_blank" rel="noopener">${C.svg("file", 15)}<span>${esc(name)}${
      group ? `<small>${esc(group)}</small>` : ""}</span></a></li>`;

  C.feature("forms", () => {
    const left = document.querySelector(".left-box");
    if (!left || !left.parentElement) return;
    const column = document.createElement("div");
    column.className = "crsx-left";
    left.before(column);
    const tabs = GROUPS.map(([label, full, tab], i) =>
      `<button type="button" role="tab" id="crsx-forms-tab-${i}" aria-controls="crsx-forms-list" aria-selected="${i === 0}" title="${esc(full)}" data-i="${i}">${esc(label)}</button>`).join("");

    C.addCard(C.card("forms", "Forms", `
      <label class="crsx-forms-search">${C.svg("search", 15)}
        <input type="search" placeholder="Search all forms" aria-label="Search all forms" autocomplete="off">
      </label>
      <div class="crsx-forms-tabs" role="tablist" aria-label="Form groups">${tabs}</div>
      <ul class="crsx-forms-list" id="crsx-forms-list" role="tabpanel" aria-labelledby="crsx-forms-tab-0"></ul>
      <a class="crsx-forms-all" href="${DOC}?tab=t.0" target="_blank" rel="noopener">${C.svg("external", 14)}<span>All forms (Google Doc)</span></a>`), column);

    const card = column.lastElementChild;
    card.classList.add("crsx-forms");
    const input = card.querySelector("input");
    const tabBar = card.querySelector(".crsx-forms-tabs");
    const buttons = [...tabBar.children];
    const list = card.querySelector("ul");
    const all = card.querySelector(".crsx-forms-all");
    let active = 0;

    function render() {
      const q = C.clean(input.value).toLowerCase();
      card.classList.toggle("crsx-forms-searching", !!q);
      if (q) {
        const words = q.split(" ");
        const hits = GROUPS.flatMap(([, full, , forms]) => forms
          .filter(([name]) => words.every((w) => `${name} ${full}`.toLowerCase().includes(w)))
          .map((f) => item(f, full)));
        list.innerHTML = hits.join("") || `<li class="crsx-forms-none">No forms match \u201c${esc(input.value.trim())}\u201d.</li>`;
      } else {
        const [, , tab, forms] = GROUPS[active];
        list.innerHTML = forms.map((f) => item(f)).join("");
        list.setAttribute("aria-labelledby", `crsx-forms-tab-${active}`);
        all.href = `${DOC}?tab=${tab}`;
      }
      list.scrollTop = 0;
    }

    function select(i, focus) {
      active = (i + GROUPS.length) % GROUPS.length;
      buttons.forEach((b, j) => {
        b.setAttribute("aria-selected", String(j === active));
        b.tabIndex = j === active ? 0 : -1;
      });
      if (focus) buttons[active].focus();
      input.value = "";
      render();
    }

    tabBar.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (b) select(+b.dataset.i);
    });
    tabBar.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); select(active + step, true); }
    });
    input.addEventListener("input", render);
    select(0);
  });
})();
