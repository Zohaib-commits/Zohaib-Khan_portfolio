/* Zohaib Khan portfolio, Nov 2026 redesign */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Header: border on scroll */
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (header) header.classList.toggle("scrolled", window.scrollY > 8);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Mobile menu */
  var toggle = document.getElementById("menuToggle");
  var nav = document.getElementById("siteNav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Close" : "Menu";
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A" && nav.classList.contains("open")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "Menu";
      }
    });
  }

  /* Sliding pill behind the active nav link (desktop) */
  var indicator = document.querySelector(".nav-indicator");
  var currentLink = null;
  function moveIndicator(link) {
    currentLink = link;
    if (!indicator) return;
    if (!link || link.classList.contains("nav-contact")) { indicator.classList.remove("on"); return; }
    indicator.style.width = link.offsetWidth + "px";
    indicator.style.transform = "translateX(" + link.offsetLeft + "px)";
    indicator.classList.add("on");
  }
  window.addEventListener("resize", function () { if (currentLink) moveIndicator(currentLink); });
  window.addEventListener("scroll", function () {
    // clear the highlight when back at the top of the page
    if (window.scrollY < 200 && indicator) {
      indicator.classList.remove("on");
      document.querySelectorAll(".site-nav a.active").forEach(function (a) { a.classList.remove("active"); a.removeAttribute("aria-current"); });
      currentLink = null;
    }
  }, { passive: true });

  /* Current section in nav */
  var navLinks = document.querySelectorAll(".site-nav a[href^='#']");
  if ("IntersectionObserver" in window && navLinks.length) {
    var map = {};
    navLinks.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var sectionObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = map[entry.target.id];
        if (!link) return;
        if (entry.isIntersecting) {
          navLinks.forEach(function (a) { a.classList.remove("active"); a.removeAttribute("aria-current"); });
          link.classList.add("active");
          link.setAttribute("aria-current", "true");
          moveIndicator(link);
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) sectionObs.observe(el);
    });
  }

  /* Hero intro: headline rises word by word, then the rest fades in */
  var h1 = document.querySelector(".hero h1");
  var heroCopy = document.querySelector(".hero-copy");
  var introDelay = 0;
  if (h1 && heroCopy && !reduceMotion) {
    var text = h1.textContent.trim();
    h1.setAttribute("aria-label", text);
    h1.innerHTML = text.split(/\s+/).map(function (word, i) {
      return '<span class="w" aria-hidden="true"><span style="--i:' + i + '">' + word + "</span></span>";
    }).join(" ");
    h1.classList.add("split");
    var heroVisual = document.querySelector(".hero-visual");
    if (heroVisual) heroVisual.classList.add("js-anim-portrait");
    var extras = heroCopy.querySelectorAll(".hero-lede, .hero-actions");
    extras.forEach(function (el, i) { el.classList.add("fade"); el.style.setProperty("--d", (520 + i * 120) + "ms"); });
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { h1.classList.add("in"); heroCopy.classList.add("in"); if (heroVisual) heroVisual.classList.add("in"); });
    });
    introDelay = 900;
  }

  /* Hero call: each line types itself out like a live transcript, then the after-call log ticks through */
  var call = document.querySelector(".call");
  var lines = document.querySelectorAll("#callLines .line");
  var logItems = document.querySelectorAll("#callLog li");
  var timer = document.getElementById("callTimer");

  function fmt(s) {
    var m = Math.floor(s / 60), r = s % 60;
    return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
  }

  if (call && !reduceMotion) {
    call.classList.add("js-anim");
    var started = false;

    // Prepare each line for typing: the full text stays in place (transparent, so the card
    // keeps its size and screen readers still get the whole sentence) and a typed copy sits on top.
    lines.forEach(function (line) {
      var para = line.querySelector("p");
      var full = para.textContent;
      var ghost = document.createElement("span"); ghost.className = "ghost"; ghost.textContent = full;
      var typed = document.createElement("span"); typed.className = "typed"; typed.setAttribute("aria-hidden", "true");
      para.textContent = ""; para.appendChild(ghost); para.appendChild(typed);
      para.setAttribute("data-full", full);
    });

    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

    var typeLine = function (line) {
      var para = line.querySelector("p");
      var out = para.querySelector(".typed");
      var full = para.getAttribute("data-full");
      var isAgent = line.classList.contains("agent");
      var speed = isAgent ? 18 : 28;           // the AI "speaks" a little faster than the caller
      var caret = document.createElement("i");
      caret.className = "caret";
      line.classList.add("shown", "typing");
      return new Promise(function (resolve) {
        var i = 0;
        (function tick() {
          i += 1;
          // typed text, then the cursor, then the rest of the current word kept invisible
          // so a word never starts on one line and jumps to the next
          var wordEnd = full.indexOf(" ", i);
          if (wordEnd === -1) wordEnd = full.length;
          out.textContent = full.slice(0, i);
          out.appendChild(caret);
          var rest = document.createElement("span");
          rest.className = "rest";
          rest.textContent = full.slice(i, wordEnd);
          out.appendChild(rest);
          if (i < full.length) {
            var ch = full.charAt(i - 1);
            setTimeout(tick, speed + (/[.,?]/.test(ch) ? 110 : 0) + Math.random() * 14);
          } else {
            line.classList.remove("typing");
            out.textContent = full;
            resolve();
          }
        })();
      });
    };

    var play = function () {
      if (started) return;
      started = true;
      var seconds = 0;
      var clock;
      wait(introDelay).then(function () {
        introDelay = 0;
        call.classList.add("is-live");
        clock = setInterval(function () {
          seconds += 1;
          if (timer) timer.textContent = fmt(seconds);
        }, 380);
        // type each line in turn, with a short pause between speakers
        return Array.prototype.reduce.call(lines, function (chain, line, i) {
          return chain.then(function () { return wait(i === 0 ? 250 : 450); }).then(function () { return typeLine(line); });
        }, Promise.resolve());
      }).then(function () {
        return wait(700);
      }).then(function () {
        clearInterval(clock);
        call.classList.remove("is-live");
        if (timer) timer.textContent = fmt(Math.max(seconds, 47));
        logItems.forEach(function (li, i) {
          setTimeout(function () { li.classList.add("shown"); }, 120 + i * 420);
        });
      });
    };

    if ("IntersectionObserver" in window) {
      var callObs = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { play(); callObs.disconnect(); }
      }, { threshold: 0.2 });
      callObs.observe(call);
    } else {
      play();
    }
  } else if (timer) {
    timer.textContent = "00:47";
  }

  /* Demo video: only plays while on screen, never with reduced motion */
  var video = document.querySelector(".side-video video");
  if (video) {
    if (reduceMotion) {
      video.removeAttribute("autoplay");
      video.setAttribute("controls", "");
      video.pause();
    } else if ("IntersectionObserver" in window) {
      var vidObs = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          video.preload = "auto";
          var p = video.play();
          if (p && p.catch) p.catch(function () {});
        } else {
          video.pause();
        }
      }, { threshold: 0.25 });
      vidObs.observe(video);
    }
  }

  /* Scroll reveal: content eases in once as it enters the screen */
  if (!reduceMotion && "IntersectionObserver" in window) {
    var groups = [
      ".section-title", ".case-text", ".case-visual", ".sub-title", ".sub-intro", ".job", ".more",
      ".side-video", ".side-list li", ".github-more", ".timeline > li", ".about-text p", ".tools > div",
      ".way", ".ways-note", ".quote", ".contact .status", ".contact-title", ".contact-lede", ".contact-actions", ".contact-links"
    ];
    var targets = document.querySelectorAll(groups.join(","));
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          el.classList.add("in");
          revealObs.unobserve(el);
          // once it has arrived, hand control back to the element's own hover styles
          var done = function () { el.classList.remove("rv", "in"); el.style.removeProperty("--d"); };
          el.addEventListener("transitionend", done, { once: true });
          setTimeout(done, 1600);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    targets.forEach(function (el) {
      // small stagger between siblings of the same kind
      var idx = 0, sib = el.previousElementSibling;
      while (sib && idx < 4) { if (sib.className === el.className || sib.tagName === el.tagName) idx++; sib = sib.previousElementSibling; }
      el.style.setProperty("--d", (idx * 90) + "ms");
      el.classList.add("rv");
      revealObs.observe(el);
    });
  }

  /* Copy email */
  var copyBtn = document.getElementById("copyEmail");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var email = copyBtn.getAttribute("data-email");
      var done = function () {
        copyBtn.textContent = "Email address copied";
        setTimeout(function () { copyBtn.textContent = "Copy email address"; }, 2200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(done, function () { window.prompt("Copy this email address:", email); });
      } else {
        window.prompt("Copy this email address:", email);
      }
    });
  }
})();
