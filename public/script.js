/* Digital Footprint · The Year-End Offer Book */
(() => {
  "use strict";

  /* ---- portfolio: swap these for the final demo links ---- */
  const PORTFOLIO = [
    { name: "Techragram", type: "Technology company", url: "https://www.techragram.com/" },
    { name: "Unicus Montessori", type: "Preschool chain", url: "https://unicus-montessori-mu.vercel.app/" },
    { name: "Pre Cafe", type: "Cafe and bakery", url: "https://pre-cafe-web-1.vercel.app/" },
    { name: "Vaayuastraa", type: "Aerospace and drones", url: "https://vaayuastraa.vercel.app/" },
    { name: "Cornerstone Designs Studio", type: "Interior design studio", url: "https://corner-stone-tau.vercel.app/" }
  ];
  const WA = "917090309696";
  const DEADLINE = new Date("2027-01-01T00:00:00+05:30").getTime();
  const R = 0.72; // page width / height

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = p => (p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const inr = n => "₹" + Math.round(n).toLocaleString("en-IN");

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  scrollTo(0, 0);

  /* ---- smooth scroll ---- */
  const lenis = new Lenis({ lerp: .09, smoothWheel: true, wheelMultiplier: .9 });
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
  window.__lenis = lenis;

  /* ---- ticker loop ---- */
  const tk = $("#ticker");
  tk.innerHTML += tk.innerHTML;

  /* ---- the book (StPageFlip: hold a corner and turn, soft paper, hard covers) ---- */
  const stage = $("#stage"), wrap = $("#bookwrap"), calls = $(".callouts"), ghost = $(".ghost");
  const lbl = $("#ctrl-lbl"), prevB = $("#prev"), nextB = $("#next"), dots = $("#dots");
  dots.innerHTML = "<b></b>";
  const bar = $("b", dots);
  const tpl = $("#pages");
  const TPL = tpl.innerHTML;
  tpl.remove();
  let pf = null, PAGES = [], cur = 0, orient = "", pw = 420, flipping = false, port = false, off = 0;

  function guard(root) {
    // let taps, typing and links inside a page work normally, without starting a page turn
    $$("a,button,input,select,textarea,label,.form,.site__cap", root).forEach(el => {
      ["mousedown", "touchstart"].forEach(ev => el.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
    });
  }
  function fillSites(root) {
    $$(".site", root).forEach(el => {
      const s = PORTFOLIO[+el.dataset.i];
      if (!s) { el.remove(); return; }
      el.innerHTML =
        `<div class="site__frame"><div class="site__screen"><span class="site__ph">${s.name}</span>` +
        `<img class="shot" data-shot="${s.url}" alt="${s.name} website, home page"></div><i class="site__base"></i></div>` +
        `<div class="site__cap"><div><b>${s.name}</b><span>${s.type}</span></div><a href="${s.url}" target="_blank" rel="noopener">Visit live &#8599;</a></div>`;
    });
  }

  function make(start) {
    if (pf) { try { pf.destroy(); } catch (e) {} }
    wrap.innerHTML = "";
    const block = document.createElement("div");
    block.id = "book";
    const tmp = document.createElement("div");
    tmp.innerHTML = TPL;
    PAGES = $$(".page", tmp);
    fillSites(tmp);
    port = innerWidth < 860;
    // landscape: an empty page before the cover and after the back cover, so both covers turn as soft paper
    const items = [];
    const blank = () => { const d = document.createElement("div"); d.className = "pg pg--blank"; block.appendChild(d); items.push(d); };
    if (!port) blank();
    PAGES.forEach(p => {
      const d = document.createElement("div");
      d.className = "pg";
      d.appendChild(p);
      block.appendChild(d);
      items.push(d);
    });
    if (!port) blank();
    off = port ? 0 : 1;
    wrap.appendChild(block);
    guard(block);
    pf = new St.PageFlip(block, {
      size: "stretch", width: 520, height: Math.round(520 / R),
      minWidth: port ? 5000 : 200, maxWidth: 680, minHeight: 300, maxHeight: 1000,
      showCover: false, usePortrait: port, mobileScrollSupport: true,
      flippingTime: 900, maxShadowOpacity: .35, drawShadow: true,
      showPageCorners: false, swipeDistance: 24, startPage: (start || 0) + off, autoSize: true
    });
    pf.loadFromHTML(items);
    pf.on("init", sync);
    pf.on("flip", e => { cur = e.data; sync(); });
    pf.on("changeOrientation", () => sync());
    pf.on("changeState", e => {
      flipping = e.data !== "read";
      document.body.classList.toggle("is-turning", flipping);
      // the empty page before the cover / after the back cover is see-through; when it is the page being
      // revealed (closing the book from the first spread, or onto the back cover) it must hide the page under it
      const bl = $$(".pg--blank", wrap);
      if (bl.length === 2) {
        const st = stateNow(), tot = states();
        bl[0].classList.toggle("is-under", flipping && st === 1);
        bl[1].classList.toggle("is-under", flipping && st === tot - 2);
      }
      if (e.data === "flipping" || e.data === "user_fold") calls.classList.add("is-moving");
      else calls.classList.remove("is-moving");
    });
  }

  function visible() {
    const i = pf.getCurrentPageIndex(), n = PAGES.length;
    if (port) return [i];
    const L = i - (i % 2);
    return [L - 1, L].filter(p => p >= 0 && p < n);
  }
  const states = () => port ? PAGES.length : (PAGES.length + 2) / 2;
  const stateNow = () => port ? pf.getCurrentPageIndex() : Math.floor(pf.getCurrentPageIndex() / 2);

  function sync() {
    if (!pf) return;
    const r = pf.getBoundsRect();
    if (r) { pw = r.pageWidth; $(".callouts").style.setProperty("--pw", pw + "px"); }
    orient = pf.getOrientation();
    const vis = visible();
    cur = pf.getCurrentPageIndex();
    PAGES.forEach((p, i) => {
      const on = vis.includes(i);
      if (on && !p.classList.contains("is-open")) opened(p);
      p.classList.toggle("is-open", on);
      if (Math.abs(i - vis[0]) <= 3) loadShots(p);
    });
    const land = orient === "landscape";
    calls.classList.toggle("is-cover", land && vis[0] === 0);
    calls.classList.toggle("is-end", land && vis[0] === PAGES.length - 1);
    calls.classList.toggle("no-r", innerWidth / 2 - pw < 300);
    const st = stateNow(), tot = states();
    const pg = PAGES[vis[vis.length - 1]];
    lbl.innerHTML = `${pg.dataset.title}<i>${String(st + 1).padStart(2, "0")} / ${String(tot).padStart(2, "0")}</i>`;
    prevB.disabled = st === 0; nextB.disabled = st === tot - 1;
    bar.style.transform = `scaleX(${(st / (tot - 1)).toFixed(4)})`;
    ghost.style.transform = `translateX(${(-st / (tot - 1) * 12).toFixed(2)}vw)`;
    $$(".nav__links a").forEach(a => a.classList.toggle("is-on", a.dataset.ch === pg.dataset.ch));
  }

  function loadShots(p) { $$("img.shot", p).forEach(window.dfShot); }
  function opened(p) {
    $$(".now[data-to]", p).forEach(el => {
      const o = { v: +el.dataset.from };
      el.textContent = inr(o.v);
      gsap.to(o, { v: +el.dataset.to, duration: reduce ? 0 : 1.4, delay: .25, ease: "power3.out", onUpdate: () => el.textContent = inr(o.v), onComplete: () => el.textContent = inr(+el.dataset.to) });
    });
    $$(".count", p).forEach(el => {
      const o = { v: 0 };
      gsap.to(o, { v: +el.dataset.to, duration: reduce ? 0 : 1.5, delay: .15, ease: "expo.out", onUpdate: () => el.textContent = Math.round(o.v) });
    });
  }

  /* ---- navigation ---- */
  const next = () => { if (pf && !flipping) pf.flipNext("bottom"); };
  const prev = () => { if (pf && !flipping) pf.flipPrev("bottom"); };
  prevB.addEventListener("click", prev);
  nextB.addEventListener("click", next);
  addEventListener("keydown", e => {
    if (e.target.closest("input,select,textarea") || document.documentElement.classList.contains("lib-on")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); next(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
  });

  // wheel over the book turns pages; at the last page it lets you scroll on to the footer
  let acc = 0, lockT = 0;
  stage.addEventListener("wheel", e => {
    if (!pf) return;
    const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    const st = stateNow(), tot = states();
    if (d > 0 && st === tot - 1 && !flipping) return;           // pass through to the footer
    if (d < 0 && st === 0 && (lenis.scroll || scrollY) > 2) return;
    e.preventDefault();
    if (flipping || Date.now() < lockT) { acc = 0; return; }
    acc += d;
    if (Math.abs(acc) > 40) { acc > 0 ? next() : prev(); acc = 0; lockT = Date.now() + 450; }
  }, { passive: false });

  // chapter links and back-to-top turn straight to the page with one animated turn
  function goPage(p) {
    const turn = () => { if (!pf) return; if (visible().includes(p)) return; pf.flip(p + off, "top"); };
    if ((lenis.scroll || scrollY) > 4) { lenis.scrollTo(0, { duration: .9, onComplete: () => setTimeout(turn, 60) }); }
    else turn();
  }
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href").slice(1);
    let p = -1;
    if (id === "top") p = 0;
    else p = PAGES.findIndex(x => x.id === id);
    if (p < 0) return;
    e.preventDefault();
    goPage(p);
  });

  const nav = $("#nav");
  lenis.on("scroll", ({ scroll }) => nav.classList.toggle("is-solid", scroll > 8));

  /* ---- countdown ---- */
  const pad = n => String(n).padStart(2, "0");
  function tickClock() {
    let s = Math.max(0, Math.floor((DEADLINE - Date.now()) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600); s -= h * 3600;
    const m = Math.floor(s / 60); s -= m * 60;
    $$(".cd").forEach(el => {
      if (el.dataset.fmt === "boxes") {
        const b = $$("b", el);
        [d, h, m, s].forEach((v, i) => { const t = pad(v); if (b[i].textContent !== t) b[i].textContent = t; });
      } else el.textContent = `${pad(d)}d ${pad(h)}:${pad(m)}:${pad(s)}`;
    });
  }
  tickClock(); setInterval(tickClock, 1000);

  /* ---- copy code ---- */
  document.addEventListener("click", async e => {
    const b = e.target.closest(".copy");
    if (!b) return;
    const t = b.dataset.copy;
    try { await navigator.clipboard.writeText(t); }
    catch { const i = document.createElement("input"); i.value = t; document.body.appendChild(i); i.select(); document.execCommand("copy"); i.remove(); }
    b.textContent = "Copied"; setTimeout(() => b.textContent = "Copy", 1800);
  });

  /* ---- claim form to WhatsApp ---- */
  document.addEventListener("submit", e => {
    const form = e.target.closest("#claim");
    if (!form) return;
    e.preventDefault();
    const st = $("#claim-st", form.parentNode);
    const f = new FormData(form);
    const name = (f.get("name") || "").trim(), phone = (f.get("phone") || "").replace(/\D/g, "").slice(-10), biz = (f.get("biz") || "").trim();
    $$(".fld", form).forEach(x => x.classList.remove("is-bad"));
    if (!name) { form.elements.name.closest(".fld").classList.add("is-bad"); st.textContent = "Please add your name."; return; }
    if (!/^[6-9]\d{9}$/.test(phone)) { form.elements.phone.closest(".fld").classList.add("is-bad"); st.textContent = "Please add a valid 10 digit mobile number."; return; }
    const msg = `Hi Digital Footprint, I want to claim the year-end offer.\n\nName: ${name}\nMobile: ${phone}${biz ? `\nBusiness: ${biz}` : ""}\nOffer: ${f.get("offer")}`;
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    st.textContent = "Opening WhatsApp. Your price is locked once we reply.";
  });

  /* ---- dust ---- */
  const cv = $("#dust"), cx = cv.getContext("2d");
  let dots2 = [], cw = 0, ch = 0;
  function dustSize() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    cw = innerWidth; ch = innerHeight;
    cv.width = cw * dpr; cv.height = ch * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = innerWidth < 700 ? 30 : 90;
    dots2 = Array.from({ length: n }, () => ({ x: Math.random() * cw, y: Math.random() * ch, r: Math.random() * 1.4 + .3, v: Math.random() * .25 + .05, t: Math.random() * 6.28, d: Math.random() * .4 + .6 }));
  }
  function dust() {
    if (!document.hidden && !flipping) {
      cx.clearRect(0, 0, cw, ch);
      const drift = cur * 14;
      for (const p of dots2) {
        p.y -= p.v; p.t += .02;
        if (p.y < -5) { p.y = ch + 5; p.x = Math.random() * cw; }
        const a = (.35 + .35 * Math.sin(p.t)) * p.d;
        cx.fillStyle = `rgba(210,222,245,${(a*.8).toFixed(3)})`;
        cx.beginPath(); cx.arc(((p.x - drift * p.d) % cw + cw) % cw, p.y, p.r, 0, 6.283); cx.fill();
      }
    }
    if (!reduce) requestAnimationFrame(dust);
  }

  /* ---- resize: the library re-fits itself; we only refresh our chrome ---- */
  let rT = 0, lastW = innerWidth;
  addEventListener("resize", () => {
    if (!fine && innerWidth === lastW) return; // touch screens: height-only change is the address bar
    lastW = innerWidth; clearTimeout(rT); rT = setTimeout(() => {
    dustSize();
    if (!pf) return;
    if ((innerWidth < 860) !== port) { const keep = visible()[0] || 0; make(keep); }
    else { pf.update(); sync(); }
  }, 160); });

  /* ---- start ---- */
  make(0); dustSize(); dust();

  function start() {
    document.body.classList.remove("is-loading");
    $("#loader").remove();
    lenis.start();
  }
  if (reduce) { start(); return; }
  const tl = gsap.timeline({ onComplete: start });
  tl.from(".loader__k", { opacity: 0, y: 10, duration: .5 })
    .from(".odo > span", { yPercent: 110, stagger: .07, duration: .7, ease: "expo.out" }, "<.1")
    .from(".loader__t", { opacity: 0, y: 10, duration: .5 }, "<.3")
    .to(".odo__col", { yPercent: -50, duration: .9, ease: "expo.inOut" }, "+=.25")
    .to(".loader__flash", { opacity: 1, duration: .25, yoyo: true, repeat: 1 }, "-=.2")
    .to("#loader", { clipPath: "inset(0 0 100% 0)", duration: .9, ease: "expo.inOut" }, "+=.15")
    .from(stage, { y: 140, rotationX: 30, scale: .86, opacity: 0, duration: 1.4, ease: "expo.out", transformPerspective: 1600, clearProps: "all" }, "-=.55")
    .from(".callouts", { opacity: 0, duration: 1, clearProps: "opacity" }, "-=.9")
    .from(".ctrl", { opacity: 0, duration: .8, clearProps: "opacity" }, "<.2");
})();
