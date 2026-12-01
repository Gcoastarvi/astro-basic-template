/* BrainoDad Exam Memory Test — live version of the approved prototype (v4).
   Screens, wording, timings and scoring are the prototype's. What changed for the live site:
   - Results, WhatsApp number and consent are saved on our server (new table), not only in the browser.
   - The full report goes to WhatsApp (WANotifier) with a personal link to /memory-test/report.
   - The after-class test lives at /memory-test/after and opens only with the same WhatsApp number
     AND when Aravind switches it on in the admin page.
   - Prototype-only buttons (trainer switch, "see full report", "start fresh") are removed.
   - Meta Pixel events (new BrainoDad pixel only) at each step, with no personal data. */
import { PAIRS, LEVELS_CONTENT, T, PARTS, LEVELS, MSG, levelOf, SCHOOL_TRACKS, VERSION, DISTRACT } from "./content.js";
import { api, setBase } from "./api.js";
import { getAttrib, metaIds, pixel, taggedLink, setQuiet } from "./track.js";

/* ================= SETUP ================= */
const $app = document.getElementById("app");
const MODE = $app.dataset.mode || "before"; // before | after | report | paid
/* paid = students who already paid ₹99 (paid-first funnel), at /memory-test/class:
   same Test 1, full score on screen, never the ₹99 offer. */
const PAID = MODE === "paid";
setBase($app.dataset.api);
const CFG = { joinUrl: $app.dataset.join, classLabel: "This Sunday · 5–7 PM", courseUrl: "", courseLabel: "Join the 21-Day Course · ₹3,500", waMode: "manual", waChatNumber: "" };
/* manual = Aravind sends each report himself, so promise "within a few hours", not "in a minute" */
const etaText = () => (CFG.waMode === "auto" ? "Free. Arrives in under a minute." : "Free. Sent personally to your WhatsApp within a few hours.");
const attrib = getAttrib();
if (PAID) { Object.assign(attrib, { campaign: "A_paid_first", landing: "/memory-test/class" }); setQuiet(true); }

function howText(i) {
  const C = S.C, L = LEVELS_CONTENT[S.lvl];
  if (LANG === "ta") return [
    `${C.words.length} முக்கியச் சொற்களை ${T.recallStudy} வினாடிகள் படியுங்கள். பிறகு அவை சில புதிய சொற்களுடன் கலந்து வரும். நீங்கள் படித்த சொற்களை மட்டும் தொடுங்கள். ${T.recallAnswer} வினாடிகள் உண்டு. டைப் செய்யத் தேவையில்லை.`,
    `${C.seq.length} நிகழ்வுகளை வரிசையாக ${T.seqStudy} வினாடிகள் படியுங்கள். பிறகு ${T.seqAnswer} வினாடிகளில் அதே வரிசையில் அவற்றைத் தொடுங்கள்.`,
    `6 இடங்களையும் அவற்றின் எண்களையும் ${T.factsStudy} வினாடிகள் படியுங்கள். பிறகு ${T.factsAnswer} வினாடிகளில் ஒவ்வொரு இடத்தின் எண்ணையும் டைப் செய்யுங்கள்.`,
    `ஒரு சிறிய பத்தியை ${L.readSec} வினாடிகள் படியுங்கள். பிறகு 5 கேள்விகளுக்கு பதில் சொல்லுங்கள், ஒவ்வொன்றுக்கும் ${T.perQuestion} வினாடிகள்.`,
    `சர்ப்ரைஸ்! Task 1-ல் படித்த முக்கியச் சொற்களை மீண்டும் கண்டுபிடியுங்கள். நீங்கள் படித்தவற்றை மட்டும் தொடுங்கள். ${T.laterAnswer} வினாடிகள் உண்டு.`,
  ][i];
  return [
    `Study ${C.words.length} key terms for ${T.recallStudy} seconds. Then you see them mixed with some new words. Tap only the ones you studied. You get ${T.recallAnswer} seconds. No typing.`,
    `Study ${C.seq.length} events in order for ${T.seqStudy} seconds. Then you get ${T.seqAnswer} seconds to put them back in the same order.`,
    `Study 6 places and their numbers for ${T.factsStudy} seconds. Then you get ${T.factsAnswer} seconds to type each number.`,
    `Read a short paragraph for ${L.readSec} seconds. Then answer 5 questions, ${T.perQuestion} seconds each.`,
    `Surprise! Find the key terms from Task 1 again, without seeing them first. Tap only the ones you studied. You get ${T.laterAnswer} seconds.`,
  ][i];
}

/* ================= HELPERS ================= */
let timers = [];
const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
const clearTimers = () => { timers.forEach((t) => clearTimeout(t)); timers = []; };
function show(html) { clearTimers(); $app.innerHTML = '<div class="fade">' + html + "</div>"; window.scrollTo(0, 0); }
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id);
const fmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const KEY = PAID ? "bd_exam_memory_paid_v4" : "bd_exam_memory_live_v4";
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
let store = load();
const rid = () => { const a = new Uint8Array(12); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => (a[i] = Math.random() * 256)); return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join(""); };
if (!store.anon) { store.anon = rid(); save(store); }

/* ---------- language: English by default; "தமிழ்" switches the test instructions to Tamil.
   Test words, events and the reading paragraph stay in English (as in their exams).
   Result and offer pages stay in English for now. ---------- */
let LANG = store.lang === "ta" ? "ta" : "en";
document.documentElement.lang = LANG;
const tx = (en, ta) => (LANG === "ta" ? ta : en);
const PT = {
  recall: ["முக்கியச் சொல் நினைவு", "ஒரு பாடத்தின் முக்கியச் சொற்களை நினைவில் வைப்பது போல"],
  seq: ["நிகழ்வுகளின் வரிசை", "நிகழ்வுகள் அல்லது படிநிலைகளின் வரிசையை நினைவில் வைப்பது போல"],
  facts: ["தகவல்களும் எண்களும்", "ஆண்டுகள், சட்டப்பிரிவு எண்கள், புள்ளிவிவரங்களை நினைவில் வைப்பது போல"],
  read: ["பாடப் பத்தி", "ஒரு பாடத்தைப் படித்து MCQ கேள்விகளுக்கு பதில் சொல்வது போல"],
  later: ["தேர்வு நாள் நினைவு", "படித்தவற்றில் எவ்வளவு தேர்வு நாள் வரை நினைவில் இருக்கும்"],
};
const pname = (p) => tx(p.name, PT[p.key][0]);
const pexam = (p) => tx(p.exam, PT[p.key][1]);
const LVT = { ms: ["6–8 வகுப்பு", "பள்ளித் தேர்வுகள், ஒலிம்பியாட்"], hs: ["9–12 வகுப்பு", "பொதுத் தேர்வுகள், JEE, NEET அடித்தளம்"], comp: ["போட்டித் தேர்வுகள்", "NEET, JEE, UPSC, TNPSC, SSC, வங்கி, ரயில்வே"] };
const lvLabel = (k) => tx(LEVELS_CONTENT[k].label, LVT[k][0]);
const lvSub = (k) => tx(LEVELS_CONTENT[k].sub, LVT[k][1]);
function langBar() {
  return `<div class="langbar" role="group" aria-label="Language"><button type="button" data-lang="en" class="${LANG === "en" ? "on" : ""}">English</button><button type="button" data-lang="ta" lang="ta" class="${LANG === "ta" ? "on" : ""}">தமிழ்</button></div>`;
}
/* the switch shows only on screens without a running timer; tapping it redraws the same screen */
function wireLang(redraw) {
  document.querySelectorAll(".langbar button").forEach((b) => (b.onclick = () => {
    if (b.dataset.lang === LANG) return;
    LANG = b.dataset.lang; store.lang = LANG; save(store); document.documentElement.lang = LANG; redraw();
  }));
}
let S = {};
function newRun(phase, lvl) {
  const form = phase === "after" ? "B" : "A";
  S = { phase, lvl, form, C: LEVELS_CONTENT[lvl][form], pairs: PAIRS[form], scores: {}, detail: {}, skipped: [], part: 0, id: rid() };
  S.started = api.start({ attemptId: S.id, anonId: store.anon, phase, track: lvl, form, version: VERSION, attrib, beforeAttemptId: phase === "after" ? store.beforeId || null : null, afterToken: phase === "after" ? store.afterToken || null : null });
  pixel("TestStart", { phase });
}
/* Drop-off tracking: tell the server which screen the student has reached (no personal data).
   Waits for the "started" call first so the server always knows the test. */
function step(name) {
  const run = S; if (!run.id || !run.started) return;
  run.started.then(() => { if (run.id) api.progress({ attemptId: run.id, step: name }); });
}
/* 10-digit Indian mobile, starting 6–9 */
const cleanPhone = (v) => { const d = String(v || "").replace(/\D/g, "").slice(-10); return /^[6-9]\d{9}$/.test(d) ? d : ""; };
const WA_ICON = '<svg class="waic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3 1 2.5c.1.2 1.7 2.6 4.1 3.6 1.5.7 2.1.7 2.9.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.2z"/></svg>';

/* timer row: a calm bar plus "45s left"; no red, no sound */
const timerRow = `<div class="tline" aria-hidden="true"><div class="timer"><i id="tbar"></i></div><span class="tsec" id="tsec"></span></div><p class="warn" id="twarn" aria-live="polite"></p>`;
function countdown(sec, onEnd, warnText) {
  const bar = $("tbar"), lab = $("tsec"); const t0 = performance.now();
  if (bar) { bar.style.transitionDuration = sec * 1000 + "ms"; requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = "0%"; })); }
  const tick = () => {
    const rem = Math.max(0, Math.ceil(sec - (performance.now() - t0) / 1000));
    if (lab) lab.textContent = tx(rem + "s left", rem + " வினாடி");
    if (warnText && rem <= 10 && rem > 0) { const w = $("twarn"); if (w && !w.textContent) w.textContent = warnText; }
    if (rem > 0) later(tick, 250);
  };
  tick();
  let done = false; const fin = () => { if (done) return; done = true; onEnd(); };
  later(fin, sec * 1000); return fin;
}
function study(sec, onEnd) {
  const fin = countdown(sec, onEnd, null);
  const r = $("ready"); if (r) r.onclick = () => { S.skipped.push(PARTS[S.part].key); fin(); };
}

/* order scoring by correct neighbours: credit for each pair placed in the right sequence */
function neighbourScore(placedItems, seq) {
  let ok = 0; for (let k = 0; k + 1 < placedItems.length; k++) { const a = seq.indexOf(placedItems[k]), b = seq.indexOf(placedItems[k + 1]); if (b === a + 1) ok++; }
  return ok;
}
function progress(i) {
  let s = '<div class="topline"><span>' + tx("Task " + (i + 1) + " of 5", "பகுதி " + (i + 1) + " / 5") + " · " + esc(pname(PARTS[i])) + "</span><span>" + (S.phase === "after" ? "Test 2" : "Test 1") + '</span></div><div class="prog" aria-hidden="true">';
  for (let k = 0; k < 5; k++) s += '<span class="' + (k < i ? "done" : k === i ? "now" : "") + '"></span>';
  return s + "</div>";
}

/* ================= SCREENS ================= */
function home(keepPick) {
  if (store.before && store.after) return compare(false);
  if (store.before) return PAID ? paidResult(store.before) : offer(true);
  let pick = keepPick !== undefined ? keepPick : store.lvl || "";
  const nameNow = store.name || "";
  show(`
  <div class="stack">
    <div class="row" style="justify-content:space-between;align-items:center"><span class="brand">BrainoDad · Exam Memory Test</span>${langBar()}</div>
    ${PAID ? `<div class="callout"><b>${tx("For students booked in the live class.", "லைவ் வகுப்பில் இடம் பதிவு செய்த மாணவர்களுக்கு.")}</b><br><span class="small">${tx("Take Test 1 now, before the class. After the class you take Test 2 and see how much your score goes up.", "வகுப்புக்கு முன் இப்போதே Test 1 எழுதுங்கள். வகுப்புக்குப் பிறகு Test 2 எழுதி, உங்கள் மதிப்பெண் எவ்வளவு உயர்கிறது என்று பாருங்கள்.")}</span></div>` : ""}
    ${store.savedKey ? `<div class="callout"><b>${tx("Welcome back! Your child's test is ready.", "மீண்டும் வருக! உங்கள் குழந்தையின் டெஸ்ட் தயார்.")}</b><br><span class="small">${tx(`Give the phone to your child and tap "Start my free test" below. The full report will come to your WhatsApp.`, `போனை உங்கள் குழந்தையிடம் கொடுத்து, கீழே உள்ள "இலவச டெஸ்டைத் தொடங்கு" பட்டனைத் தொடுங்கள். முழு ரிப்போர்ட் உங்கள் WhatsApp-க்கு வரும்.`)}</span></div>` : ""}
    <h1>${tx("Free Study Memory Test", "இலவச படிப்பு நினைவாற்றல் டெஸ்ட்")}</h1>
    <div class="wabox">${WA_ICON}<div><b>${tx("Your full report comes on WhatsApp", "உங்கள் முழு ரிப்போர்ட் WhatsApp-ல் வரும்")}</b></div></div>
    <div class="facts">
      <div class="fact"><b>${tx("6–8 min", "6–8 நிமிடம்")}</b><span>${tx("never more than 10", "10 நிமிடத்துக்கு மேல் ஆகாது")}</span></div>
      <div class="fact"><b>${tx("Free", "இலவசம்")}</b><span>${tx("no payment", "கட்டணம் இல்லை")}</span></div>
      <div class="fact wafact"><b>${tx("Report", "ரிப்போர்ட்")}</b><span>${tx("on WhatsApp", "WhatsApp-ல்")}</span></div>
    </div>
    <div class="badge"><span>${tx("Created by <b>Aravind Pasupathy</b>, Guinness World Record holder in memory", "உருவாக்கியவர்: <b>அரவிந்த் பசுபதி</b>, நினைவாற்றலில் கின்னஸ் உலக சாதனையாளர்")}</span></div>
    <h3 id="lvlh">${tx("Tap your level", "உங்கள் நிலையைத் தேர்ந்தெடுங்கள்")}</h3>
    <div class="stack" style="gap:8px" role="radiogroup" aria-label="Choose your level">
      ${["ms", "hs", "comp"].map((k) => `<button class="track${pick === k ? " on" : ""}" data-k="${k}" role="radio" aria-checked="${pick === k}"><b>${esc(lvLabel(k))}</b><span>${esc(lvSub(k))}</span></button>`).join("")}
    </div>
    <label for="nm">${tx("Your first name", "உங்கள் பெயர்")} <span class="muted small">${tx("(optional)", "(விருப்பம்)")}</span></label>
    <input id="nm" type="text" autocomplete="given-name" maxlength="20" placeholder="e.g. Priya" value="${esc(nameNow)}">
    <p class="wanote">${WA_ICON}<span>${tx("Keep your WhatsApp number ready for your full report.", "முழு ரிப்போர்ட்டுக்கு உங்கள் WhatsApp எண்ணைத் தயாராக வைத்திருங்கள்.")}</span></p>
    <div id="askchild" class="card stack" style="border-color:var(--gold)${PAID || store.savedKey || !(pick === "ms" || pick === "hs") ? ";display:none" : ""}">
      <h3>${tx("Is your child with you right now?", "உங்கள் குழந்தை இப்போது உங்களுடன் இருக்கிறாரா?")}</h3>
      <div class="row" style="flex-wrap:nowrap">
        <button class="btn" id="yeskid" style="flex:1">${tx("Yes, start now", "ஆம், இப்போதே தொடங்கு")}</button>
        <button class="btn teal" id="later" style="flex:1">${tx("No, save it for tonight", "இல்லை, இன்று இரவுக்கு சேமி")}</button>
      </div>
      <p class="muted small">${tx("Busy now? We'll remind you on WhatsApp when your child is home.", "இப்போது நேரமில்லையா? உங்கள் குழந்தை வீட்டில் இருக்கும் நேரத்தில் WhatsApp-ல் நினைவூட்டுவோம்.")}</p>
    </div>
    <button class="btn" id="go"${!PAID && !store.savedKey && (pick === "ms" || pick === "hs") ? ' style="display:none"' : ""}>${tx("Start my free test", "இலவச டெஸ்டைத் தொடங்கு")}</button>
    <p id="gomsg" class="warn center" aria-live="polite"></p>
    <div class="stack" style="gap:8px">
      ${PARTS.map((p, i) => `<div class="lp"><i>${i + 1}</i><div><b>${esc(pname(p))}</b><small>${esc(pexam(p))}</small></div></div>`).join("")}
    </div>
    <p class="note">${tx("No notes, no screenshots. Just your memory.", "நோட்ஸ் வேண்டாம், ஸ்கிரீன்ஷாட் வேண்டாம். உங்கள் நினைவாற்றல் மட்டும்.")}</p>
  </div>`);
  wireLang(() => { store.name = $("nm").value.trim().slice(0, 20); home(pick); });
  document.querySelectorAll(".track").forEach((b) => (b.onclick = () => {
    pick = b.dataset.k;
    document.querySelectorAll(".track").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); }); $("gomsg").textContent = "";
    const school = pick === "ms" || pick === "hs";
    if (!store.savedKey && !PAID) { $("askchild").style.display = school ? "" : "none"; $("go").style.display = school ? "none" : ""; }
  }));
  $("later").onclick = () => saveForLater(pick === "ms" || pick === "hs" ? pick : "");
  $("yeskid").onclick = () => $("go").onclick();
  $("go").onclick = () => {
    if (!pick) { $("gomsg").textContent = tx("Please tap your level above first.", "முதலில் மேலே உங்கள் நிலையைத் தேர்ந்தெடுங்கள்."); $("lvlh").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" }); return; }
    store.name = $("nm").value.trim().slice(0, 20); store.lvl = pick; save(store); newRun("before", pick); intro(0);
  };
}

/* ---------- "My child isn't with me now – save it for tonight" (school levels only) ---------- */
function slotChoices() {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "numeric", hourCycle: "h23" }).format(new Date()));
  const list = [];
  if (h < 17) list.push(["t18", tx("Today 6 PM", "இன்று மாலை 6 மணி")]);
  if (h < 19) list.push(["t20", tx("Today 8 PM", "இன்று இரவு 8 மணி")]);
  list.push(["tm19", tx("Tomorrow 7 PM", "நாளை இரவு 7 மணி")], ["sat10", tx("Saturday 10 AM", "சனிக்கிழமை காலை 10 மணி")]);
  return list;
}
function saveForLater(lvl) {
  let track = lvl, slot = "";
  const consentText = tx("I am the parent or guardian. Send the test reminder and my child's report to this number.", "நான் பெற்றோர் / பாதுகாவலர். டெஸ்ட் நினைவூட்டலையும் என் குழந்தையின் ரிப்போர்ட்டையும் இந்த எண்ணுக்கு அனுப்புங்கள்.");
  const saveTxt = tx("Save and remind me", "சேமித்து நினைவூட்டுங்கள்");
  show(`
  <div class="stack">
    <div class="row" style="justify-content:space-between;align-items:center"><span class="brand">BrainoDad · Exam Memory Test</span>${langBar()}</div>
    <h2>${tx("Save the test for tonight", "டெஸ்டை இன்று இரவுக்கு சேமியுங்கள்")}</h2>
    <p class="muted">${tx("Your child takes the 7-minute test when they are home, on your phone. We send you a reminder on WhatsApp with a personal link, and your child's full report comes to you.", "உங்கள் குழந்தை வீட்டில் இருக்கும்போது உங்கள் போனில் 7 நிமிட டெஸ்டை எழுதலாம். தனிப்பட்ட லிங்குடன் WhatsApp-ல் நினைவூட்டல் அனுப்புவோம். குழந்தையின் முழு ரிப்போர்ட் உங்களுக்கு வரும்.")}</p>
    <h3>${tx("Your child's class", "உங்கள் குழந்தையின் வகுப்பு")}</h3>
    <div class="stack" style="gap:8px" role="radiogroup" aria-label="Child's class">
      ${["ms", "hs"].map((k) => `<button class="track${track === k ? " on" : ""}" data-k="${k}" role="radio" aria-checked="${track === k}"><b>${esc(lvLabel(k))}</b><span>${esc(lvSub(k))}</span></button>`).join("")}
    </div>
    <h3>${tx("When is your child free?", "உங்கள் குழந்தை எப்போது ஃப்ரீ?")}</h3>
    <div class="pick" role="radiogroup" aria-label="Reminder time">
      ${slotChoices().map(([k, l]) => `<button type="button" class="slotbtn" data-s="${k}" role="radio" aria-checked="false">${esc(l)}</button>`).join("")}
    </div>
    <form class="card stack" id="sv">
      <label for="sph">${tx("Your WhatsApp number", "உங்கள் WhatsApp எண்")}</label>
      <input id="sph" type="tel" inputmode="numeric" autocomplete="tel" placeholder="98765 43210" maxlength="14" value="${esc(store.phone || "")}">
      <label class="check"><input type="checkbox" id="scons"> ${consentText}</label>
      <button class="btn teal" id="svgo">${saveTxt}</button>
      <p id="svm" class="warn" aria-live="polite"></p>
    </form>
    <button class="linkbtn" id="back">${tx("My child is here · Start the test now", "என் குழந்தை இங்கே இருக்கிறார் · இப்போதே டெஸ்டைத் தொடங்கு")}</button>
  </div>`);
  wireLang(() => saveForLater(track));
  document.querySelectorAll(".track").forEach((b) => (b.onclick = () => {
    track = b.dataset.k; document.querySelectorAll(".track").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); });
  }));
  document.querySelectorAll(".slotbtn").forEach((b) => (b.onclick = () => {
    slot = b.dataset.s; document.querySelectorAll(".slotbtn").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); });
  }));
  $("back").onclick = () => home();
  $("sv").onsubmit = async (e) => {
    e.preventDefault(); const m = $("svm"); const d = cleanPhone($("sph").value);
    if (!track) { m.textContent = tx("Please tap your child's class.", "உங்கள் குழந்தையின் வகுப்பைத் தேர்ந்தெடுங்கள்."); return; }
    if (!slot) { m.textContent = tx("Please tap when your child is free.", "குழந்தை ஃப்ரீயாக இருக்கும் நேரத்தைத் தேர்ந்தெடுங்கள்."); return; }
    if (!d) { m.textContent = tx("Please enter a 10-digit WhatsApp number.", "10 இலக்க WhatsApp எண்ணை உள்ளிடுங்கள்."); return; }
    if (!$("scons").checked) { m.textContent = tx("Please tick the box so we can send the reminder.", "நினைவூட்டல் அனுப்ப, பெட்டியில் டிக் செய்யுங்கள்."); return; }
    const btn = $("svgo"); btn.disabled = true; btn.textContent = tx("Saving…", "சேமிக்கிறது…");
    const r = await api.save({ phone: d, consent: true, consentText, track, slot, anonId: store.anon, attrib });
    btn.disabled = false; btn.textContent = saveTxt;
    if (!r.ok || !r.data.token) { m.textContent = tx("We couldn't reach our server. Check your internet and tap the button again.", "சர்வரை அடைய முடியவில்லை. இன்டர்நெட்டைச் சரிபார்த்து மீண்டும் தொடுங்கள்."); return; }
    store.savedKey = r.data.token; store.lvl = track; store.phone = d; save(store);
    savedDone(r.data.remindLabel || "");
  };
}
function savedDone(label) {
  const chat = CFG.waChatNumber ? `<a class="btn teal" href="https://wa.me/91${esc(CFG.waChatNumber)}?text=${encodeURIComponent("Hi! Please send me the memory test reminder.")}" target="_blank" rel="noopener">${tx("Say Hi on WhatsApp so the reminder reaches you", "நினைவூட்டல் உங்களுக்கு வர, WhatsApp-ல் Hi சொல்லுங்கள்")}</a>` : "";
  show(`
  <div class="stack">
    <span class="brand">${tx("Saved", "சேமிக்கப்பட்டது")}</span>
    <h2>${tx(`Done! We'll remind you ${esc(label)}.`, `முடிந்தது! நினைவூட்டல் நேரம்: ${esc(label)}`)}</h2>
    <div class="wabox">${WA_ICON}<div><b>${tx("Watch your WhatsApp", "உங்கள் WhatsApp-ஐப் பாருங்கள்")}</b><p>${tx("You'll get a message from BrainoDad with your child's personal test link. Just open it and give your phone to your child.", "உங்கள் குழந்தையின் தனிப்பட்ட டெஸ்ட் லிங்குடன் BrainoDad-இடமிருந்து மெசேஜ் வரும். அதைத் திறந்து போனை குழந்தையிடம் கொடுங்கள்.")}</p></div></div>
    ${chat}
    <div class="card stack">
      <p><b>${tx("Is your child free now after all?", "உங்கள் குழந்தை இப்போதே ஃப்ரீயா?")}</b></p>
      <button class="btn" id="now">${tx("Start the test now", "இப்போதே டெஸ்டைத் தொடங்கு")}</button>
    </div>
  </div>`);
  $("now").onclick = () => home();
}

/* ---------- /memory-test/after: opens only with the same WhatsApp number, and only when Aravind switches it on ---------- */
function afterGate(msg) {
  if (store.before && store.after) return compare(false);
  show(`
  <div class="stack">
    <div class="row" style="justify-content:space-between;align-items:center"><span class="brand">BrainoDad · After-class test</span>${langBar()}</div>
    <h1>${tx("Test 2: your memory test after the class", "Test 2: வகுப்புக்குப் பிறகான உங்கள் நினைவாற்றல் டெஸ்ட்")}</h1>
    <p class="muted">${tx("Enter the WhatsApp number you used for Test 1. Your Test 2 score will be compared with it.", "Test 1-க்கு கொடுத்த அதே WhatsApp எண்ணை உள்ளிடுங்கள். உங்கள் Test 2 மதிப்பெண் அதனுடன் ஒப்பிடப்படும்.")}</p>
    <form class="card stack" id="af">
      <label for="aph">${tx("WhatsApp number", "WhatsApp எண்")}</label>
      <input id="aph" type="tel" inputmode="numeric" autocomplete="tel" placeholder="98765 43210" maxlength="14" value="${esc(store.phone || "")}">
      <button class="btn teal" id="afgo">${tx("Continue", "தொடரவும்")}</button>
      <p id="amsg" class="muted small" aria-live="polite">${msg || ""}</p>
    </form>
    <p class="note">${tx("Haven't taken the free test yet?", "இன்னும் இலவச டெஸ்ட் எழுதவில்லையா?")} <a class="linkbtn" href="/memory-test">${tx("Take it here", "இங்கே எழுதுங்கள்")}</a></p>
  </div>`);
  wireLang(() => afterGate());
  $("af").onsubmit = async (e) => {
    e.preventDefault(); const m = $("amsg"); const d = cleanPhone($("aph").value);
    if (!d) { m.textContent = tx("Please enter your 10-digit WhatsApp number.", "உங்கள் 10 இலக்க WhatsApp எண்ணை உள்ளிடுங்கள்."); return; }
    const btn = $("afgo"); btn.disabled = true; btn.textContent = tx("Checking…", "சரிபார்க்கிறது…");
    const r = await api.afterCheck({ phone: d, anonId: store.anon });
    btn.disabled = false; btn.textContent = tx("Continue", "தொடரவும்");
    const st = r.data.status;
    if (!r.ok && !st) { m.textContent = tx("We couldn't reach our server. Check your internet and tap Continue again.", "சர்வரை அடைய முடியவில்லை. இன்டர்நெட்டைச் சரிபார்த்து மீண்டும் தொடரவும் பட்டனைத் தொடுங்கள்."); return; }
    if (st === "not_found") { m.textContent = tx("We couldn't find a Test 1 with this number. Check the number, or take the free test first.", "இந்த எண்ணில் Test 1 கிடைக்கவில்லை. எண்ணைச் சரிபார்க்கவும், அல்லது முதலில் இலவச டெஸ்டை எழுதவும்."); return; }
    const nm = r.data.firstName || "";
    if (st === "closed") { m.textContent = tx("Found you" + (nm ? ", " + nm : "") + "! This test opens during the live class. Keep this page ready.", "கண்டுபிடித்தோம்" + (nm ? ", " + nm : "") + "! இந்த டெஸ்ட் லைவ் வகுப்பின்போது திறக்கும். இந்தப் பக்கத்தைத் தயாராக வைத்திருங்கள்."); return; }
    if (st === "done" && r.data.before && r.data.after) {
      Object.assign(store, { phone: d, name: nm, lvl: r.data.track, before: r.data.before, after: r.data.after, beforeId: r.data.beforeAttemptId }); save(store); return compare(false);
    }
    if (st === "open" && r.data.before) {
      Object.assign(store, { phone: d, name: nm, lvl: r.data.track, before: r.data.before, beforeId: r.data.beforeAttemptId, afterToken: r.data.afterToken }); delete store.after; save(store);
      newRun("after", r.data.track); intro(0); return;
    }
    m.textContent = tx("Something went wrong. Please tap Continue again.", "ஏதோ தவறு நடந்தது. மீண்டும் தொடரவும் பட்டனைத் தொடுங்கள்.");
  };
}

function intro(i, redraw) {
  S.part = i; const P = PARTS[i]; if (!redraw) step("t" + (i + 1) + "_intro");
  show(`${progress(i)}
  <div class="stack">
    <div class="row" style="justify-content:space-between;align-items:center"><span class="brand">${i === 4 ? tx("Final task", "கடைசி பகுதி") : tx("Task ", "பகுதி ") + (i + 1)} · ${P.pts} ${tx("points", "மதிப்பெண்")}</span>${langBar()}</div>
    <h2>${esc(pname(P))}</h2>
    <div class="card stack">
      <p>${howText(i)}</p>
      <p class="muted small"><b>${tx("For your exam:", "உங்கள் தேர்வுக்கு:")}</b> ${esc(pexam(P))}.</p>
    </div>
    <button class="btn" id="go">${i === 4 ? tx("Start the final task", "கடைசி பகுதியைத் தொடங்கு") : tx("I'm ready", "நான் தயார்")}</button>
  </div>`);
  wireLang(() => intro(i, true));
  $("go").onclick = () => RUN[P.key]();
}
function partDone(i, frac, line) {
  const P = PARTS[i]; frac = Math.max(0, Math.min(1, frac));
  S.scores[P.key] = Math.round(frac * P.pts * 10) / 10;
  if (i < 4) pixel("Task" + (i + 1) + "Done", { phase: S.phase });
  step("t" + (i + 1) + "_done");
  const last = i === 4;
  const cheer = frac >= 0.8 ? tx("Excellent!", "அருமை!") : frac >= 0.5 ? tx("Well done!", "நன்று!") : frac > 0 ? tx("Good effort!", "நல்ல முயற்சி!") : tx("Task complete.", "பகுதி முடிந்தது.");
  show(`${progress(i)}
  <div class="burst stack">
    <p class="brand">${esc(pname(P))} ${tx("done", "முடிந்தது")}</p>
    <div class="big">${cheer}</div>
    <p style="font-size:1.15rem">${line}</p>
    <p class="muted small">${last ? (S.phase === "after" ? tx("Your Test 1 and Test 2 scores are ready.", "உங்கள் Test 1, Test 2 மதிப்பெண்கள் தயார்.") : tx("Your level is ready. Your full report goes to your WhatsApp.", "உங்கள் நிலை தயார். முழு ரிப்போர்ட் உங்கள் WhatsApp-க்கு வரும்.")) : i === 2 ? tx("Answers are revealed at the end. Your full report will be sent to your WhatsApp.", "சரியான பதில்கள் கடைசியில் தெரியும். முழு ரிப்போர்ட் உங்கள் WhatsApp-க்கு அனுப்பப்படும்.") : tx("Answers are revealed at the end.", "சரியான பதில்கள் கடைசியில் தெரியும்.")}</p>
  </div>
  <button class="btn" id="go">${last ? (S.phase === "after" ? tx("Show my Test 1 → Test 2 result", "என் Test 1 → Test 2 முடிவைக் காட்டு") : tx("Show my Exam Memory Score", "என் தேர்வு நினைவாற்றல் மதிப்பெண்ணைக் காட்டு")) : tx("Next: ", "அடுத்து: ") + esc(pname(PARTS[i + 1]))}</button>
  ${last ? "" : `<p class="note">${tx(`${4 - i} task${4 - i === 1 ? "" : "s"} left`, `இன்னும் ${4 - i} பகுதி${4 - i === 1 ? "" : "கள்"}`)}</p>`}`);
  $("go").onclick = () => (last ? finish() : intro(i + 1));
}

/* ---- tap recall (Task 1 and Task 5, v5) ----
   The real key terms are mixed with the same number of "wrong" words (content.js DISTRACT), in a new order.
   Tap to choose, tap again to un-choose. Score = right taps minus wrong taps (never below 0),
   so tapping everything gives nothing. Auto-saves when time ends. */
function tapRecall(title, hint, sec, onDone) {
  const W = S.C.words, D = DISTRACT[S.lvl][S.form];
  const grid = shuffle(W.concat(D)); const on = new Set(); step("t" + (S.part + 1) + "_answer");
  show(`${progress(S.part)}<div class="stack">
    <h3>${title}</h3>
    <p class="muted small">${hint}</p>
    ${timerRow}
    <div class="words tapgrid">${grid.map((w, k) => `<button type="button" class="w tap" data-k="${k}" aria-pressed="false">${esc(w)}</button>`).join("")}</div>
    <p class="muted small" id="cnt"></p>
    <button class="btn teal" id="done">${tx("I'm done", "முடித்துவிட்டேன்")}</button>
    <p class="note">${tx("Tapped by mistake? Tap it again to remove it. When time ends, your taps are saved.", "தவறாகத் தொட்டீர்களா? மீண்டும் தொட்டால் நீங்கும். நேரம் முடிந்தால், தொட்டவை சேமிக்கப்படும்.")}</p></div>`);
  const paint = () => { $("cnt").textContent = tx(on.size + " tapped", on.size + " தொடப்பட்டன"); };
  paint();
  document.querySelectorAll(".tap").forEach((b) => (b.onclick = () => {
    const k = +b.dataset.k; if (on.has(k)) on.delete(k); else on.add(k);
    b.classList.toggle("on", on.has(k)); b.setAttribute("aria-pressed", String(on.has(k))); paint();
  }));
  const fin = countdown(sec, () => {
    const picked = [...on].map((k) => grid[k]); const hits = picked.filter((w) => W.includes(w));
    const wrong = picked.length - hits.length; onDone(hits, wrong, Math.max(0, hits.length - wrong));
  }, tx("10 seconds left. Your taps are saved.", "இன்னும் 10 வினாடிகள். நீங்கள் தொட்டவை சேமிக்கப்பட்டன."));
  $("done").onclick = fin;
}
function tapLine(hits, wrong, net, n) {
  if (!wrong) return tx(`You found <b>${hits} of ${n}</b> key terms.`, `${n}-ல் <b>${hits}</b> முக்கியச் சொற்களைக் கண்டுபிடித்தீர்கள்.`);
  return tx(`You found <b>${hits} of ${n}</b> key terms, with ${wrong} wrong tap${wrong === 1 ? "" : "s"}. Your score counts <b>${net}</b>.`,
    `${n}-ல் <b>${hits}</b> முக்கியச் சொற்களைக் கண்டுபிடித்தீர்கள், ${wrong} தவறான தொடுதல். மதிப்பெண்ணுக்கு <b>${net}</b>.`);
}

/* ---- Task 1: Keyword Recall ---- */
function runRecall() {
  const W = S.C.words; step("t1_study");
  show(`${progress(0)}<div class="stack">
    <h3>${tx(`Study these ${W.length} key terms`, `இந்த ${W.length} முக்கியச் சொற்களைப் படியுங்கள்`)}</h3>
    ${timerRow}
    <div class="words">${shuffle(W).map((w) => `<div class="w">${esc(w)}</div>`).join("")}</div>
    <button class="btn ghost" id="ready">${tx("I've studied them", "படித்துவிட்டேன்")}</button></div>`);
  study(T.recallStudy, () => tapRecall(tx("Tap the key terms you studied", "நீங்கள் படித்த முக்கியச் சொற்களைத் தொடுங்கள்"),
    tx(`Some of these words were NOT in your list. Tap only the ones you saw. Each wrong tap cancels one right tap, so don't guess.`,
      `இவற்றில் சில சொற்கள் உங்கள் பட்டியலில் இல்லாதவை. நீங்கள் பார்த்தவற்றை மட்டும் தொடுங்கள். ஒவ்வொரு தவறான தொடுதலும் ஒரு சரியானதைக் கழிக்கும், அதனால் ஊகித்துத் தொடாதீர்கள்.`),
    T.recallAnswer, (hits, wrong, net) => {
      Object.assign(S.detail, { recall: hits, recallWrong: wrong, recallNet: net });
      partDone(0, net / W.length, tapLine(hits.length, wrong, net, W.length));
    }));
}
/* ---- Task 2: Timeline Order ---- */
function runSeq() {
  const seq = S.C.seq; const n = seq.length; step("t2_study");
  show(`${progress(1)}<div class="stack">
    <h3>${esc(S.C.seqTitle)}: ${tx("remember the order", "வரிசையை நினைவில் வையுங்கள்")}</h3>
    ${timerRow}
    <div class="seqshow">${seq.map((e, i) => `<div><b>${i + 1}</b>${esc(e)}</div>`).join("")}</div>
    <button class="btn ghost" id="ready">${tx("I've got the order", "வரிசை நினைவில் உள்ளது")}</button></div>`);
  study(T.seqStudy, () => {
    const opts = shuffle(seq); const placed = []; step("t2_answer");
    show(`${progress(1)}<div class="stack">
      <h3>${tx("Tap the events from first to last", "முதலில் இருந்து கடைசி வரை நிகழ்வுகளைத் தொடுங்கள்")}</h3>
      ${timerRow}
      <div class="slots">${seq.map((_, i) => `<div class="slot" id="s${i}"><b>${i + 1}</b><span></span></div>`).join("")}</div>
      <div class="pick">${opts.map((e, i) => `<button data-i="${i}">${esc(e)}</button>`).join("")}</div>
      <div class="row"><button class="btn ghost" id="undo" style="flex:1">${tx("Undo", "நீக்கு")}</button><button class="btn" id="chk" style="flex:2">${tx("I'm done", "முடித்துவிட்டேன்")}</button></div></div>`);
    const btns = [...document.querySelectorAll(".pick button")];
    const paint = () => {
      seq.forEach((_, i) => { const s = $("s" + i); s.querySelector("span").textContent = placed[i] !== undefined ? opts[placed[i]] : ""; s.classList.toggle("full", placed[i] !== undefined); });
      btns.forEach((b) => (b.disabled = placed.includes(+b.dataset.i)));
    };
    btns.forEach((b) => (b.onclick = () => { if (placed.length < n) { placed.push(+b.dataset.i); paint(); } }));
    $("undo").onclick = () => { placed.pop(); paint(); };
    const fin = countdown(T.seqAnswer, () => {
      const items = placed.map((p) => opts[p]); const ok = neighbourScore(items, seq);
      S.detail.seqPlaced = items;
      partDone(1, ok / (n - 1), tx(`You got <b>${ok} of ${n - 1}</b> links in the timeline right.`, `வரிசையில் ${n - 1}-ல் <b>${ok}</b> இணைப்புகள் சரி.`));
    }, tx("10 seconds left. Your order so far is saved.", "இன்னும் 10 வினாடிகள். இதுவரை உள்ள வரிசை சேமிக்கப்பட்டது."));
    $("chk").onclick = fin;
  });
}
/* ---- Task 3: Facts & Figures ---- */
function runFacts() {
  const nums = shuffle([...Array(88).keys()].map((k) => k + 11)).slice(0, 6);
  const P = S.pairs.map((w, i) => ({ w, n: nums[i] })); S.detail.facts = P; step("t3_study");
  show(`${progress(2)}<div class="stack">
    <h3>${tx("Remember each place's number", "ஒவ்வொரு இடத்தின் எண்ணையும் நினைவில் வையுங்கள்")}</h3>
    ${timerRow}
    <div class="pairs">${P.map((p) => `<div class="pair"><span>${esc(p.w)}</span><em>${p.n}</em></div>`).join("")}</div>
    <button class="btn ghost" id="ready">${tx("I've studied them", "படித்துவிட்டேன்")}</button></div>`);
  study(T.factsStudy, () => {
    const order = shuffle(P); step("t3_answer");
    show(`${progress(2)}<form class="stack" id="f">
      <h3>${tx("Type the number for each place", "ஒவ்வொரு இடத்துக்கும் எண்ணை டைப் செய்யுங்கள்")}</h3>
      ${timerRow}
      <p class="muted small">${tx("Not sure? Give your best guess or leave it blank.", "தெரியவில்லையா? ஊகித்து எழுதுங்கள் அல்லது காலியாக விடுங்கள்.")}</p>
      ${order.map((p, i) => `<div class="card pin" style="padding:10px 14px"><label for="n${i}">${esc(p.w)}</label><input id="n${i}" type="tel" inputmode="numeric" maxlength="2" autocomplete="off"></div>`).join("")}
      <button class="btn" type="submit">${tx("I'm done", "முடித்துவிட்டேன்")}</button></form>`);
    const fin = countdown(T.factsAnswer, () => {
      let pts = 0, full = 0;
      order.forEach((p, i) => { const v = $("n" + i).value.replace(/\D/g, ""); const t = String(p.n);
        if (v === t) { pts += 1; full++; } else if (v.length === 2 && (v[0] === t[0] || v[1] === t[1])) pts += 0.5; });
      partDone(2, pts / 6, tx(`You got <b>${full} of 6</b> numbers exactly right${pts > full ? ", plus partial credit for close ones" : ""}.`, `6-ல் <b>${full}</b> எண்கள் சரியாக உள்ளன${pts > full ? ", நெருக்கமானவற்றுக்கு பகுதி மதிப்பெண்" : ""}.`));
    }, tx("10 seconds left. Your answers are saved.", "இன்னும் 10 வினாடிகள். உங்கள் பதில்கள் சேமிக்கப்பட்டன."));
    $("f").onsubmit = (e) => { e.preventDefault(); fin(); };
  });
}
/* ---- Task 4: Textbook Paragraph ---- */
function runRead() {
  const PS = S.C.passage; const sec = LEVELS_CONTENT[S.lvl].readSec; step("t4_study");
  show(`${progress(3)}<div class="stack">
    <h3>${tx("Read carefully", "கவனமாகப் படியுங்கள்")}</h3>
    ${timerRow}
    <div class="passage"><h3>${esc(PS.title)}</h3><p>${esc(PS.text)}</p></div>
    <button class="btn ghost" id="ready">${tx("I've finished reading", "படித்து முடித்தேன்")}</button></div>`);
  study(sec, () => {
    let q = 0, ok = 0; S.detail.read = [];
    const ask = () => {
      const Q = PS.qs[q]; const opts = shuffle([Q.a].concat(Q.o)); step("t4_q" + (q + 1));
      show(`${progress(3)}<div class="stack">
        <div class="topline"><span>${tx(`Question ${q + 1} of 5`, `கேள்வி ${q + 1} / 5`)}</span><span>${tx("From the paragraph", "பத்தியிலிருந்து")}</span></div>
        ${timerRow}
        <h3>${esc(Q.q)}</h3>
        <div class="opts">${opts.map((o) => `<button class="opt" data-v="${esc(o)}">${esc(o)}</button>`).join("")}
        <button class="opt dk" data-v="">${tx("I don't remember", "நினைவில்லை")}</button></div></div>`);
      const next = (v) => { const good = v === Q.a; if (good) ok++; S.detail.read.push({ q: Q.q, a: Q.a, good }); q++;
        q < 5 ? ask() : partDone(3, ok / 5, tx(`You answered <b>${ok} of 5</b> questions correctly.`, `5-ல் <b>${ok}</b> கேள்விகளுக்கு சரியான பதில்.`)); };
      let answered = false;
      countdown(T.perQuestion, () => { if (!answered) { answered = true; next(""); } }, null);
      document.querySelectorAll(".opt").forEach((b) => (b.onclick = () => { if (answered) return; answered = true; next(b.dataset.v); }));
    };
    ask();
  });
}
/* ---- Task 5: Exam-Day Recall (delayed): same words and same "wrong" words as Task 1, new order ---- */
function runLater() {
  const W = S.C.words;
  tapRecall(tx("Find the key terms from Task 1", "Task 1-ன் முக்கியச் சொற்களைக் கண்டுபிடியுங்கள்"),
    tx(`You studied ${W.length} key terms a few minutes ago. Tap only those. Each wrong tap cancels one right tap.`,
      `சில நிமிடங்களுக்கு முன் ${W.length} முக்கியச் சொற்களைப் படித்தீர்கள். அவற்றை மட்டும் தொடுங்கள். ஒவ்வொரு தவறான தொடுதலும் ஒரு சரியானதைக் கழிக்கும்.`),
    T.laterAnswer, (hits, wrong, net) => {
      Object.assign(S.detail, { later: hits, laterWrong: wrong, laterNet: net });
      partDone(4, net / W.length, tapLine(hits.length, wrong, net, W.length));
    });
}
const RUN = { recall: runRecall, seq: runSeq, facts: runFacts, read: runRead, later: runLater };

/* ================= RESULTS ================= */
function finish() {
  const total = Math.round(PARTS.reduce((a, p) => a + (S.scores[p.key] || 0), 0));
  const W = S.C.words;
  const rec = {
    total, lvl: S.lvl, form: S.form, version: VERSION, scores: Object.assign({}, S.scores), nWords: W.length,
    first: S.detail.recallNet ?? (S.detail.recall || []).length, kept: S.detail.laterNet ?? (S.detail.later || []).length,
    recallWrong: S.detail.recallWrong || 0, laterWrong: S.detail.laterWrong || 0, lang: LANG,
    missedWords: W.filter((w) => !(S.detail.later || []).includes(w)), read: S.detail.read || [], facts: S.detail.facts || [],
    seq: S.C.seq, seqTitle: S.C.seqTitle, skipped: S.skipped.slice(), date: new Date().toISOString(),
  };
  pixel("TestComplete", { phase: S.phase });
  const ids = SCHOOL_TRACKS.includes(S.lvl) ? {} : metaIds();
  api.result({ attemptId: S.id, anonId: store.anon, phase: S.phase, track: S.lvl, form: S.form, firstName: store.name || "", rec, attrib, version: VERSION,
    beforeAttemptId: S.phase === "after" ? store.beforeId || null : null, afterToken: S.phase === "after" ? store.afterToken || null : null, ...ids });
  if (S.phase === "before") { store.before = rec; store.beforeId = S.id; delete store.after; delete store.leadSent; save(store); teaser(rec, true); }
  else { store.after = rec; store.afterId = S.id; save(store); compare(true); }
}
function strongWeak(sc) { const r = PARTS.map((p) => ({ p, f: (sc[p.key] || 0) / p.pts })); r.sort((a, b) => b.f - a.f); return { best: r[0].p, weak: r[r.length - 1].p }; }
function barsHtml(rec) {
  return PARTS.map((p) => `<div class="bar"><div class="lbl"><span>${esc(p.name)}</span><b>${fmt(rec.scores[p.key] || 0)} / ${p.pts}</b></div><div class="track2"><i style="width:${(100 * (rec.scores[p.key] || 0)) / p.pts}%"></i></div></div>`).join("");
}
function reviewHtml(rec) {
  return `<details><summary>Review: the correct answers</summary><ul>
    <li><b>Key terms you could not recall at the end:</b> ${rec.missedWords.length ? esc(rec.missedWords.join(", ")) : "none. Brilliant!"}</li>
    <li><b>${esc(rec.seqTitle)}:</b> ${rec.seq.map((e, i) => i + 1 + ". " + esc(e)).join(" · ")}</li>
    <li><b>Facts & Figures:</b> ${rec.facts.map((p) => esc(p.w) + " " + p.n).join(" · ")}</li>
    ${rec.read.filter((r) => !r.good).map((r) => `<li>${esc(r.q)} <b>${esc(r.a)}</b></li>`).join("")}
  </ul></details>`;
}
/* No big numbers here: a large number next to the level was read as the score. */
function keepSentence(rec) {
  const kept = Math.min(rec.kept, rec.first);
  if (rec.first === 0) return "Right after studying, the key terms were hard to remember. That is exactly what memory methods fix.";
  return kept < rec.first
    ? `Right after studying, you remembered <b>${rec.first} terms</b>. A few minutes later, only <b>${kept}</b>.`
    : `Right after studying, you remembered <b>${rec.first} terms</b>, and you still had all of them a few minutes later.`;
}
function keepHtml(rec) {
  const rate = rec.first > 0 ? Math.round((100 * Math.min(rec.kept, rec.first)) / rec.first) : 0;
  return `<div class="card stack"><h3>Your forgetting check</h3>
    <p>${keepSentence(rec)}</p>
    <p class="muted small">Without a method, forgetting keeps going for days. This is the gap the class works on.</p></div>`;
}
/* Step 1 after the free test: show the level and the forgetting stat, keep the detailed report locked behind WhatsApp */
function teaser(rec, fresh) {
  if (PAID) return paidTeaser(rec, fresh);
  const L = levelOf(rec.total); const school = SCHOOL_TRACKS.includes(rec.lvl);
  const rate = rec.first > 0 ? Math.round((100 * Math.min(rec.kept, rec.first)) / rec.first) : 0; const lost = rec.first - Math.min(rec.kept, rec.first);
  const consentText = school ? "I am the parent or guardian. Send this student's report and class details to this number." : "Send my report and class details to this WhatsApp number.";
  show(`
  <div class="stack">
    <span class="brand center">${store.name ? esc(store.name) + ", your" : "Your"} result is ready</span>
    <div class="center"><div class="lvl" style="background:${L.color}"><small>Your study memory level</small><span>${esc(L.name)}</span></div></div>
    <div class="card stack">
      <h3>Your forgetting check</h3>
      <p>${keepSentence(rec)}</p>
      <p>${lost > 0 ? `You lost <b>${lost} term${lost === 1 ? "" : "s"}</b> in just a few minutes. Without a method, this forgetting continues for days, right up to your exam.` : `You kept everything for a few minutes. Real exams test you weeks later, and that is where a method makes the difference.`}</p>
    </div>
    <div class="card stack locked">
      <div class="row" style="justify-content:space-between"><h3>Your full report</h3><span class="lock">Locked</span></div>
      <div class="blur" aria-hidden="true">
        <div class="scoreline">${rec.total}<small> / 100</small></div>
        <div class="bars">${barsHtml(rec)}</div>
      </div>
      <p class="muted small">Your Exam Memory Score out of 100, all 5 skill scores, your weakest area and the method that fixes it.</p>
    </div>
    ${store.savedKey ? `<form class="card stack" id="wa">
      <h3>Send the full report to your WhatsApp</h3>
      <p class="muted small">${etaText()} It goes to the number you saved earlier.</p>
      <button class="btn teal" id="wago">Send my full report</button>
      <p id="svmsg" class="muted small" aria-live="polite"></p>
    </form>` : `<form class="card stack" id="wa">
      <h3>Where should we send your full report?</h3>
      <p class="muted small">${etaText()}</p>
      <label for="ph">${school ? "Parent's WhatsApp number" : "Your WhatsApp number"}</label>
      <input id="ph" type="tel" inputmode="numeric" autocomplete="tel" placeholder="98765 43210" maxlength="14" value="${esc(store.phone || "")}">
      <label class="check"><input type="checkbox" id="cons"> ${consentText}</label>
      <button class="btn teal" id="wago">Send my full report</button>
      <p id="svmsg" class="muted small" aria-live="polite"></p>
    </form>`}
    <button class="linkbtn" id="skip">Skip for now</button>
  </div>`);
  if (fresh) confetti();
  $("wa").onsubmit = async (e) => {
    e.preventDefault(); const m = $("svmsg");
    const viaSaved = Boolean(store.savedKey);
    const d = viaSaved ? store.phone || "" : cleanPhone($("ph").value);
    if (!viaSaved && !d) { m.textContent = "Please enter a 10-digit WhatsApp number."; return; }
    if (!viaSaved && !$("cons").checked) { m.textContent = "Please tick the box so we can send the report."; return; }
    const btn = $("wago"); btn.disabled = true; btn.textContent = "Sending…";
    const r = await api.lead(viaSaved
      ? { attemptId: store.beforeId, anonId: store.anon, savedKey: store.savedKey, track: rec.lvl, firstName: store.name || "", rec, attrib }
      : { attemptId: store.beforeId, anonId: store.anon, phone: d, consent: true, consentText, track: rec.lvl, firstName: store.name || "", rec, attrib });
    btn.disabled = false; btn.textContent = "Send my full report";
    if (!r.ok) { m.textContent = "We couldn't reach our server. Check your internet and tap the button again."; return; }
    store.phone = d; store.leadSent = true; save(store);
    pixel("Lead");
    offer(false);
  };
  $("skip").onclick = () => offer(false);
}
/* optional: student says "Hi" first, so the report lands in an open chat */
function chatBtn() {
  if (!CFG.waChatNumber) return "";
  const text = "Hi! Please send my BrainoDad memory test report.";
  return `<a class="btn teal" data-chatbtn href="https://wa.me/91${esc(CFG.waChatNumber)}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">Message us on WhatsApp to get it faster</a>`;
}
function joinBtn() { return `<a class="btn" data-joinbtn href="${esc(CFG.joinUrl)}" target="_blank" rel="noopener">Join the live class for ₹99</a>`; }
function wireJoin() {
  document.querySelectorAll("a[data-joinbtn]").forEach((a) => a.addEventListener("click", () => {
    pixel("InitiateCheckout", { value: 99, currency: "INR" });
    api.event({ attemptId: store.beforeId || null, anonId: store.anon, type: "join_click", attrib });
  }));
}
/* ---------- Paid students: ask for WhatsApp (needed to match Test 2), then show everything ---------- */
function paidTeaser(rec, fresh) {
  const L = levelOf(rec.total);
  const consentText = "Send my score and class reminders to this WhatsApp number.";
  show(`
  <div class="stack">
    <span class="brand center">${store.name ? esc(store.name) + ", your" : "Your"} result is ready</span>
    <div class="center"><div class="lvl" style="background:${L.color}"><small>Your study memory level</small><span>${esc(L.name)}</span></div></div>
    <form class="card stack" id="wa">
      <h3>Save your score for Test 2</h3>
      <p class="muted small">After the class you take Test 2. Your WhatsApp number lets us compare the two scores.</p>
      <label for="ph">Your WhatsApp number</label>
      <input id="ph" type="tel" inputmode="numeric" autocomplete="tel" placeholder="98765 43210" maxlength="14" value="${esc(store.phone || "")}">
      <label class="check"><input type="checkbox" id="cons"> ${consentText}</label>
      <button class="btn teal" id="wago">Show my full score</button>
      <p id="svmsg" class="muted small" aria-live="polite"></p>
    </form>
    <button class="linkbtn" id="skip">Skip and show my score</button>
  </div>`);
  if (fresh) confetti();
  $("wa").onsubmit = async (e) => {
    e.preventDefault(); const m = $("svmsg"); const d = cleanPhone($("ph").value);
    if (!d) { m.textContent = "Please enter a 10-digit WhatsApp number."; return; }
    if (!$("cons").checked) { m.textContent = "Please tick the box so we can save your score."; return; }
    const btn = $("wago"); btn.disabled = true; btn.textContent = "Saving…";
    const r = await api.lead({ attemptId: store.beforeId, anonId: store.anon, phone: d, consent: true, consentText, track: rec.lvl, firstName: store.name || "", rec, attrib });
    btn.disabled = false; btn.textContent = "Show my full score";
    if (!r.ok) { m.textContent = "We couldn't reach our server. Check your internet and tap the button again."; return; }
    store.phone = d; store.leadSent = true; save(store);
    paidResult(rec);
  };
  $("skip").onclick = () => paidResult(rec);
}
function paidResult(rec) {
  const L = levelOf(rec.total); const sw = strongWeak(rec.scores);
  show(`
  <div class="stack">
    <div class="callout"><b>✅ Your seat in the live class is booked.</b></div>
    <h1>Your memory score today: <span id="cnum">${rec.total}</span> / 100</h1>
    <p class="lead">This is not your limit. Your score can go up.</p>
    <ol class="steps" aria-label="Your 3 steps">
      <li class="done"><i>1</i><div><b>Test 1 · Today</b><span>✅ Done</span></div><em>${rec.total}</em></li>
      <li><i>2</i><div><b>Live class · ${esc(CFG.classLabel)}</b><span>2 hours with Aravind, in Tamil. Learn the memory methods.</span></div></li>
      <li class="lockd"><i>3</i><div><b>Test 2 · After the class</b><span>Your new score</span></div><em>? 🔒</em></li>
    </ol>
    <div class="center"><div class="lvl" style="background:${L.color}"><small>Your study memory level</small><span>${esc(L.name)}</span></div></div>
    <p class="center">${esc(MSG[L.name])}</p>
    <div class="callout"><p><b>You did best at:</b> ${esc(sw.best.name)}.</p><p><b>Your weakest area today:</b> ${esc(sw.weak.name)}. In the class you will learn ${esc(sw.weak.fix)} to fix exactly this.</p></div>
    <div class="card bars">${barsHtml(rec)}</div>
    ${keepHtml(rec)}
    ${reviewHtml(rec)}
    ${store.leadSent ? "" : `<div class="card stack"><p><b>Add your WhatsApp number</b> so we can compare your Test 2 score after the class.</p><button class="btn ghost" id="addwa">Add my WhatsApp number</button></div>`}
    <p class="note">See you in the class. Your class link comes on WhatsApp.</p>
  </div>`);
  countUp(rec.total);
  if ($("addwa")) $("addwa").onclick = () => paidTeaser(rec, false);
}

/* Step 2: the ₹99 live-class page. One action only: join the class.
   The idea (tested with parents): "Your memory score today" + 3 steps — Test 1 today, live class, Test 2 after the class.
   School levels (Class 6–8, 9–12) speak to the parent, who pays. Final copy agreed 24 Nov 2026. */
function offer(returning) {
  const rec = store.before; const sw = strongWeak(rec.scores);
  const school = SCHOOL_TRACKS.includes(rec.lvl);
  const your = school ? "Your child's" : "Your";
  const btnText = school ? "Book my child's seat · ₹99" : "Join the live class · ₹99";
  const joinBig = (id) => `<a class="btn" data-joinbtn id="${id}" href="${esc(CFG.joinUrl)}" target="_blank" rel="noopener">${btnText}</a>`;
  const topLine = store.leadSent
    ? `<div class="callout"><b>${CFG.waMode === "auto" ? "Your full report is on its way to WhatsApp." : "Your full report will reach your WhatsApp within a few hours."}</b></div>`
    : `<button class="btn ghost" id="getrep">Get my full report on WhatsApp</button>`;
  show(`
  <div class="stack">
    ${topLine}
    ${returning ? `<span class="brand">Welcome back${store.name ? ", " + esc(store.name) : ""}</span>` : ""}
    <h1>${your} memory score today: ${rec.total} / 100</h1>
    <p class="lead">${school ? "This is not your child's limit. The score can go up." : "This is not your limit. Your score can go up."}</p>
    <ol class="steps" aria-label="Your 3 steps">
      <li class="done"><i>1</i><div><b>Test 1 · Today</b><span>✅ Done</span></div><em>${rec.total}</em></li>
      <li><i>2</i><div><b>Live class · ${esc(CFG.classLabel)}</b><span>2 hours with Aravind, in Tamil. Learn the memory methods.</span></div></li>
      <li class="lockd"><i>3</i><div><b>Test 2 · After the class</b><span>${school ? "Your child's new score" : "Your new score"}</span></div><em>? 🔒</em></li>
    </ol>
    <div class="callout"><p><b>Take Test 2 after the class and see how much ${school ? "your child's" : "your"} score goes up.</b></p><p class="small muted">Test 2 is only for students who join the live class.</p></div>
    <div class="callout"><p>${your} weakest area today: <b>${esc(sw.weak.name)}</b>. In the class ${school ? "your child" : "you"} will learn <b>${esc(sw.weak.fix)}</b> to fix exactly this.</p></div>
    <div class="card offer stack">
      <span class="brand">Live class · ${esc(CFG.classLabel)} · On Zoom · In Tamil</span>
      <h2>Study Memory Masterclass · ₹99</h2>
      <ul class="ticks">
        <li>2-hour <b>live</b> class with Aravind, in Tamil (not a recording)</li>
        <li>Methods for key terms, dates, numbers and whole chapters</li>
        <li><b>Test 2 after the class</b>, to see ${school ? "your child's" : "your"} score go up (report on WhatsApp)</li>
        <li>${school ? "You can sit with your child and watch the class" : "Ask your doubts live"}</li>
      </ul>
      ${joinBig("join1")}
      ${school ? `<p class="small center"><b>Your child studies hard. This class shows them how to remember it on exam day.</b></p>` : ""}
      <p class="small center">Pay with the same WhatsApp number. Your class link comes on WhatsApp.</p>
    </div>
    <div class="card teacher">
      <img src="/memory-test/aravind-guinness.jpg" alt="Aravind Pasupathy holding his Guinness World Records certificate" width="560" height="700" loading="lazy">
      <div><b>Aravind Pasupathy</b><span>Guinness World Record Holder</span><span>Teaching since 2011</span><span>35,000+ students trained</span></div>
    </div>
    <div class="card stack">
      <span class="brand">Real result from last week's class</span>
      <p><b>Mugilan</b>, preparing for UPSC</p>
      <div class="ba"><div class="baBox"><small>TEST 1</small><span class="b">62</span></div><span class="arrow">→</span><div class="baBox"><small>TEST 2</small><span class="a">90</span></div></div>
      <p class="center small muted">+28 points after one class</p>
    </div>
    <div class="card stack">
      <span class="brand">What a parent says</span>
      <div class="vid"><iframe src="https://player.vimeo.com/video/905848237?dnt=1&title=0&byline=0&portrait=0" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen title="Parent testimonial"></iframe></div>
      <p><i>"I can see a complete change in my 12th-grade daughter's study habits, and it has made us very happy. Now I don't need to ask her to study. She studies on her own, and it still surprises me."</i></p>
      <p class="small muted">Parent of a Class 12 student</p>
    </div>
    <div class="card stack faq">
      <h3>Quick questions</h3>
      <p><b>Is it live?</b><br>Yes, on Zoom, and you can ask questions.</p>
      <p><b>Which language?</b><br>Tamil.</p>
      <p><b>Can't come on Sunday?</b><br>Message us on WhatsApp and we'll move you to the next week's class. Your ₹99 covers it.</p>
      <p><b>Is payment safe?</b><br>Yes, through Razorpay, with a receipt.</p>
    </div>
    ${joinBig("join2")}
    <p class="note">${esc(CFG.classLabel)}</p>
  </div>`);
  wireJoin(); if ($("getrep")) $("getrep").onclick = () => teaser(rec, false);
}
/* The full report: opened from the personal link sent on WhatsApp (/memory-test/report?t=...) */
function fullReport(rec) {
  const L = levelOf(rec.total); const sw = strongWeak(rec.scores);
  show(`
  <div class="stack">
    <span class="brand center">${store.name ? esc(store.name) + "'s " : "Your "}full report · Test 1</span>
    <div class="center"><div class="lvl" style="background:${L.color}"><small>Your level</small><span>${esc(L.name)}</span></div></div>
    <div class="center scoreline"><span id="cnum">${rec.total}</span><small> / 100</small></div>
    <p class="center muted small">${esc(LEVELS_CONTENT[rec.lvl].label)}</p>
    <p class="center">${esc(MSG[L.name])}</p>
    <div class="callout"><p><b>You did best at:</b> ${esc(sw.best.name)}.</p><p><b>Your biggest opportunity:</b> ${esc(sw.weak.name)}. In the class you will learn ${esc(sw.weak.fix)} for exactly this.</p></div>
    ${keepHtml(rec)}
    <div class="card bars">${barsHtml(rec)}</div>
    ${reviewHtml(rec)}
    <div class="card offer stack"><span class="brand">Live class · ${esc(CFG.classLabel)}</span>${joinBtn()}</div>
    ${shareBlock(true)}
  </div>`);
  countUp(rec.total); wireJoin(); wireShare(rec, null);
}
function gainLabel(st) {
  const g = (st.after?.total ?? 0) - (st.before?.total ?? 0);
  return (st.name ? esc(st.name) + ": " : "") + (g > 0 ? "Test 1 → Test 2: your score went up!" : "Test 1 → Test 2");
}
function compare(fresh) {
  const b = store.before, a = store.after; const gain = a.total - b.total;
  const power = b.total < 100 ? Math.max(0, Math.round((100 * gain) / (100 - b.total))) : 0;
  const Lb = levelOf(b.total), La = levelOf(a.total);
  let top = null, td = -1e9; PARTS.forEach((p) => { const d = ((a.scores[p.key] || 0) - (b.scores[p.key] || 0)) / p.pts; if (d > td) { td = d; top = p; } });
  const course = CFG.courseUrl
    ? `<a class="btn" id="course" href="${esc(CFG.courseUrl)}" target="_blank" rel="noopener">${esc(CFG.courseLabel)}</a>`
    : `<p class="center"><b>Ask Aravind in the class chat for today's course offer.</b></p>`;
  show(`
  <div class="stack">
    <span class="brand center">${gainLabel(store)}</span>
    <div class="ba"><div class="baBox"><small>TEST 1</small><span class="b">${b.total}</span></div><span class="arrow">→</span><div class="baBox"><small>TEST 2</small><span class="a">${a.total}</span></div></div>
    <div class="three">
      <div><b>${gain > 0 ? "+" : ""}${gain}</b><span>points gained</span></div>
      <div><b>${power}%</b><span>improvement power</span></div>
      <div><b style="color:${La.color}">${esc(La.name.replace("Memory ", ""))}</b><span>${Lb.name === La.name ? "level held" : "new level"}</span></div>
    </div>
    <div class="card stack"><h3>Your forgetting check</h3>
      <div class="keep"><div><b style="color:var(--soft)">${b.kept}/${b.nWords}</b><span>terms kept in Test 1</span></div><div><b>${a.kept}/${a.nWords}</b><span>terms kept in Test 2</span></div><div><b>${a.kept - b.kept >= 0 ? "+" : ""}${a.kept - b.kept}</b><span>more terms kept</span></div></div></div>
    <div class="card bars dual">
      ${PARTS.map((p) => { const bv = b.scores[p.key] || 0, av = a.scores[p.key] || 0; return `<div class="bar"><div class="lbl"><span>${esc(p.name)}</span><b>${fmt(bv)} → ${fmt(av)}</b></div>
        <div class="track2"><i class="before" style="width:${(100 * bv) / p.pts}%"></i></div><div class="track2"><i style="width:${(100 * av) / p.pts}%"></i></div></div>`; }).join("")}
      <p class="muted small">Grey = Test 1 · Teal = Test 2</p>
    </div>
    ${gain > 0 ? `<div class="callout"><b>Biggest jump:</b> ${esc(top.name)}.</div>` : ""}
    <p class="note">Honest note: part of any second-try gain comes from knowing the test format. The rest is your new method.</p>
    ${shareBlock()}
    <div class="card offer stack">
      <span class="brand">For today's class only</span>
      <h2>${gain > 0 ? "You changed this in 2 hours. Imagine 21 days." : "Two hours is a start. 21 days builds the habit."}</h2>
      <p>The 21-Day Study Champion Course turns these methods into a daily study system for your syllabus, with live support.</p>
      ${course}
    </div>
    <div class="card stack">
      <h3>Can we share your result?</h3>
      <p class="muted small">First name and scores only, to motivate other students.</p>
      <div class="row"><button class="btn teal" style="flex:1" id="yes">Yes</button><button class="btn ghost" style="flex:1" id="no">No thanks</button></div>
      <p id="cm" class="muted small"></p>
    </div>
    ${reviewHtml(a)}
  </div>`);
  if (fresh && gain > 0) confetti();
  const said = (v) => api.event({ attemptId: store.afterId || null, beforeAttemptId: store.beforeId || null, anonId: store.anon, type: v ? "share_consent_yes" : "share_consent_no" });
  $("yes").onclick = () => { said(true); $("cm").textContent = "Thank you! Your result may help another student start."; };
  $("no").onclick = () => { said(false); $("cm").textContent = "No problem. Your result stays private."; };
  if ($("course")) $("course").onclick = () => api.event({ attemptId: store.afterId || null, anonId: store.anon, type: "course_click" });
  wireShare(a, b);
}
function countUp(total) {
  const el = $("cnum"); if (!el || reduced) return; const t0 = performance.now();
  const step = (t) => { const k = Math.min(1, (t - t0) / 1200); el.textContent = Math.round(total * k); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}

/* ================= SHARING ================= */
let shareMode = "score";
const SHARE_LINK = taggedLink("/memory-test", "share_score");
function shareText(rec, before) {
  const L = levelOf(rec.total);
  if (before) return shareMode === "level" ? `I just reached "${L.name}" on the BrainoDad Exam Memory Test after one class 🧠 Free test for serious students: ${SHARE_LINK}`
    : `My Exam Memory Score went from ${before.total} to ${rec.total} after ONE class 🧠 Can you beat ${before.total}? Free test: ${SHARE_LINK}`;
  return shareMode === "level" ? `I'm a "${L.name}" on the BrainoDad Exam Memory Test 🧠 What's your level? Free test: ${SHARE_LINK}`
    : `I scored ${rec.total}/100 on the BrainoDad Exam Memory Test 🧠 Can you beat me? Free test: ${SHARE_LINK}`;
}
function shareBlock(levelOnly) {
  shareMode = levelOnly ? "level" : "score";
  return `<div class="card stack">
    <h3>${levelOnly ? "Challenge your friends" : "Your score card"}</h3>
    ${levelOnly ? "" : `<div class="toggle" role="group" aria-label="What to share"><button id="mScore" class="on">Show my score</button><button id="mLevel">Level only</button></div>`}
    <img id="cardimg" class="cardimg" alt="Score card image" src="">
    <p class="muted small">Long-press the image to save it, then post it on your WhatsApp status or Instagram story.</p>
    <a class="btn teal" id="wash" href="#" target="_blank" rel="noopener">Share on WhatsApp</a>
    <button class="btn ghost" id="copy">Copy share message</button>
  </div>`;
}
async function wireShare(rec, before) {
  const refresh = () => {
    $("wash").href = "https://wa.me/?text=" + encodeURIComponent(shareText(rec, before)); $("cardimg").src = drawCard(rec, before);
    if ($("mScore")) { $("mScore").classList.toggle("on", shareMode === "score"); $("mLevel").classList.toggle("on", shareMode === "level"); } $("copy").textContent = "Copy share message";
  };
  if ($("mScore")) { $("mScore").onclick = () => { shareMode = "score"; refresh(); }; $("mLevel").onclick = () => { shareMode = "level"; refresh(); }; }
  $("wash").addEventListener("click", () => api.event({ attemptId: store.afterId || store.beforeId || null, anonId: store.anon, type: "share_whatsapp" }));
  $("copy").onclick = async () => { try { await navigator.clipboard.writeText(shareText(rec, before)); $("copy").textContent = "Copied!"; } catch (e) { $("copy").textContent = "Copy not allowed here"; } };
  try { await document.fonts.load('800 80px "Baloo 2"'); await document.fonts.load('500 30px "Mukta"'); } catch (e) {}
  if ($("wash")) refresh();
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function drawCard(rec, before) {
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  const grd = g.createRadialGradient(W / 2, -100, 50, W / 2, 200, 1100); grd.addColorStop(0, "#2a3f8c"); grd.addColorStop(1, "#0d1838"); g.fillStyle = grd; g.fillRect(0, 0, W, H);
  g.textAlign = "center"; g.fillStyle = "#ffb627"; g.font = '700 34px "Baloo 2", sans-serif'; g.fillText("BRAINODAD · EXAM MEMORY TEST", W / 2, 100);
  g.fillStyle = "#eef2ff"; g.font = '700 58px "Baloo 2", sans-serif'; g.fillText(store.name || "My result", W / 2, 185);
  g.fillStyle = "#a9b4d6"; g.font = '500 32px "Mukta", sans-serif'; g.fillText(LEVELS_CONTENT[rec.lvl].label, W / 2, 232);
  const L = levelOf(rec.total);
  g.font = '800 70px "Baloo 2", sans-serif'; const tw = g.measureText(L.name).width + 90; g.fillStyle = L.color; rr(g, W / 2 - tw / 2, 262, tw, 120, 60); g.fill();
  g.fillStyle = "#111"; g.fillText(L.name, W / 2, 347);
  if (shareMode === "score") {
    if (before) {
      g.font = '800 140px "Baloo 2", sans-serif'; g.fillStyle = "#5d6a94"; g.fillText(String(before.total), W / 2 - 230, 570);
      g.fillStyle = "#ffb627"; g.font = '800 100px "Baloo 2", sans-serif'; g.fillText("→", W / 2, 555);
      g.fillStyle = "#2ec4b6"; g.font = '800 180px "Baloo 2", sans-serif'; g.fillText(String(rec.total), W / 2 + 230, 585);
      g.fillStyle = "#eef2ff"; g.font = '600 44px "Baloo 2", sans-serif'; g.fillText("Exam Memory Score after one class", W / 2, 660);
    } else {
      g.fillStyle = "#eef2ff"; g.font = '800 200px "Baloo 2", sans-serif'; g.fillText(String(rec.total), W / 2, 600);
      g.fillStyle = "#a9b4d6"; g.font = '500 40px "Mukta", sans-serif'; g.fillText("Exam Memory Score out of 100", W / 2, 660);
    }
    let y = 770; g.textAlign = "left";
    PARTS.forEach((p) => {
      const v = (rec.scores[p.key] || 0) / p.pts; const bv = before ? (before.scores[p.key] || 0) / p.pts : null;
      g.fillStyle = "#eef2ff"; g.font = '500 34px "Mukta", sans-serif'; g.fillText(p.name, 120, y);
      g.fillStyle = "#1f3066"; rr(g, 120, y + 16, 840, 22, 11); g.fill();
      if (bv !== null) { g.fillStyle = "#5d6a94"; rr(g, 120, y + 16, Math.max(22, 840 * bv), 22, 11); g.fill(); }
      g.fillStyle = "#2ec4b6"; rr(g, 120, y + (bv !== null ? 44 : 16), Math.max(22, 840 * v), 22, 11); g.fill(); y += bv !== null ? 94 : 78;
    });
    g.textAlign = "center";
  } else {
    g.fillStyle = "#eef2ff"; g.font = '600 52px "Baloo 2", sans-serif';
    g.fillText(before ? "Reached after one class" : "My exam memory level", W / 2, 530);
    const steps = LEVELS.slice().reverse(); const bw = 170, gap = 14, x0 = (W - (steps.length * bw + (steps.length - 1) * gap)) / 2;
    steps.forEach((l, i) => {
      const on = levelOf(rec.total).name === l.name; g.fillStyle = on ? l.color : "#1f3066"; rr(g, x0 + i * (bw + gap), 630, bw, 90, 20); g.fill();
      g.fillStyle = on ? "#111" : "#a9b4d6"; g.font = '700 28px "Baloo 2", sans-serif'; g.fillText(l.name.replace("Memory ", ""), x0 + i * (bw + gap) + bw / 2, 685);
    });
  }
  g.fillStyle = "#ffb627"; g.font = '800 52px "Baloo 2", sans-serif'; g.fillText(shareMode === "score" ? (before ? "Can you beat " + before.total + "?" : "Can you beat me?") : "What's your level?", W / 2, H - 130);
  g.fillStyle = "#a9b4d6"; g.font = '500 34px "Mukta", sans-serif'; g.fillText("Free test · brainodad.com/memory-test", W / 2, H - 70);
  return c.toDataURL("image/png");
}
function confetti() {
  if (reduced) return; const cv = $("confetti"); const g = cv.getContext("2d"); cv.width = innerWidth; cv.height = innerHeight;
  const cols = ["#ffb627", "#2ec4b6", "#eef2ff", "#c9a7ff", "#7fb2ff"];
  const ps = [...Array(120)].map(() => ({ x: Math.random() * cv.width, y: -20 - Math.random() * cv.height * 0.5, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, s: 5 + Math.random() * 6, c: cols[Math.floor(Math.random() * 5)], r: Math.random() * 6 }));
  const t0 = performance.now();
  (function f(t) {
    g.clearRect(0, 0, cv.width, cv.height); ps.forEach((p) => { p.x += p.vx; p.y += p.vy; p.r += 0.1; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6); g.restore(); });
    if (t - t0 < 3200) requestAnimationFrame(f); else g.clearRect(0, 0, cv.width, cv.height);
  })(t0);
}

/* ================= REPORT PAGE (link from WhatsApp) ================= */
async function reportPage() {
  const t = new URLSearchParams(location.search).get("t") || "";
  show(`<div class="stack center"><span class="brand">BrainoDad · Your report</span><p class="muted">Opening your report…</p></div>`);
  const r = t ? await api.report(t) : { ok: false, data: {} };
  if (!r.ok || !r.data.before) {
    show(`<div class="stack"><span class="brand">BrainoDad · Your report</span><h2>We couldn't open this report</h2>
      <p class="muted">The link may be old or incomplete. Please open the latest link from your WhatsApp message.</p>
      <a class="btn" href="/memory-test">Take the free test</a></div>`);
    return;
  }
  Object.assign(store, { name: r.data.firstName || store.name || "", lvl: r.data.track, before: r.data.before, beforeId: r.data.beforeAttemptId, leadSent: true });
  if (r.data.after) { store.after = r.data.after; save(store); return compare(false); }
  save(store);
  if (r.data.paid) return paidResult(r.data.before); // paid students never see the ₹99 offer
  fullReport(r.data.before);
}

/* ================= START ================= */
api.config().then((r) => {
  if (!r.ok) return;
  if (r.data.classLabel) CFG.classLabel = r.data.classLabel;
  if (r.data.courseUrl) CFG.courseUrl = r.data.courseUrl;
  if (r.data.courseLabel) CFG.courseLabel = r.data.courseLabel;
  if (r.data.waMode) CFG.waMode = r.data.waMode;
  if (/^[6-9]\d{9}$/.test(r.data.waChatNumber || "")) CFG.waChatNumber = r.data.waChatNumber;
  const lab = document.querySelectorAll(".offer .brand");
  lab.forEach((el) => { if (/^Live class/.test(el.textContent)) el.textContent = "Live class · " + CFG.classLabel; });
});
async function openSaved(k) {
  show(`<div class="stack center"><span class="brand">BrainoDad · Exam Memory Test</span><p class="muted">Opening your child's test…</p></div>`);
  const r = await api.saved(k);
  if (r.ok && r.data.track && !r.data.done) {
    // a fresh start for the child on this phone, linked to the parent's saved number
    const keep = { anon: store.anon };
    store = Object.assign(keep, { savedKey: k, lvl: r.data.track }); save(store);
    // the child's test counts for the parent's ad, not this phone's first visit
    if (r.data.attrib && r.data.attrib.campaign) { Object.assign(attrib, r.data.attrib); try { localStorage.setItem("bd_mt_attrib_v1", JSON.stringify(attrib)); } catch (e) {} }
  }
  history.replaceState(null, "", location.pathname);
  home();
}
const savedParam = new URLSearchParams(location.search).get("k");
if (MODE === "after") afterGate();
else if (MODE === "report") reportPage();
else if (savedParam && /^[A-Za-z0-9_-]{20,64}$/.test(savedParam)) openSaved(savedParam);
else home();
