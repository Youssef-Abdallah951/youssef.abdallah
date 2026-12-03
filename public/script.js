"use strict";

/* ============================================================
   YOUSSEF.EXE — interaction layer
   Intro boot, atmosphere, HUD, reveals, dialogs, settings, form
   ============================================================ */

(function () {
    const root = document.documentElement;
    const body = document.body;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(pointer: fine)");

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    function readStore(key) {
        try {
            return localStorage.getItem(key);
        } catch (error) {
            return null;
        }
    }

    function writeStore(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch (error) {
            /* storage unavailable */
        }
    }

    function removeStore(key) {
        try {
            localStorage.removeItem(key);
        } catch (error) {
            /* storage unavailable */
        }
    }

    /* ============================================================
       ATMOSPHERE CANVAS
       ============================================================ */

    const World = (function () {
        const canvas = document.getElementById("world");

        if (!canvas || !canvas.getContext) {
            return {
                setEnabled: function () {},
                setAccent: function () {},
                setScroll: function () {},
                resize: function () {},
            };
        }

        const context = canvas.getContext("2d");
        const reducedMotion = () => root.getAttribute("data-motion") === "reduced";

        let width = 0;
        let height = 0;
        let dpr = 1;
        let particles = [];
        let frameId = 0;
        let running = false;
        let lastFrame = 0;
        let scrollY = 0;
        let mouseX = 0.5;
        let mouseY = 0.5;
        let accent = [94, 242, 255];

        function parseAccent() {
            const raw = getComputedStyle(root).getPropertyValue("--accent-rgb").trim();
            const parts = raw.split(/[\s,]+/).map(Number);
            if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
                accent = parts;
            }
        }

        function color(alpha) {
            return "rgba(" + accent[0] + ", " + accent[1] + ", " + accent[2] + ", " + alpha + ")";
        }

        function makeParticles() {
            const count = clamp(Math.round((width * height) / 26000), 26, 68);
            particles = [];

            for (let i = 0; i < count; i += 1) {
                particles.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    vx: (Math.random() - 0.5) * 0.16,
                    vy: (Math.random() - 0.5) * 0.16,
                    r: Math.random() * 1.25 + 0.55,
                    a: Math.random() * 0.35 + 0.18,
                });
            }
        }

        function resize() {
            width = window.innerWidth;
            height = window.innerHeight;
            dpr = Math.min(window.devicePixelRatio || 1, 1.5);

            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            canvas.style.width = width + "px";
            canvas.style.height = height + "px";

            context.setTransform(dpr, 0, 0, dpr, 0, 0);
            makeParticles();

            if (!running) {
                draw();
            }
        }

        function step() {
            for (let i = 0; i < particles.length; i += 1) {
                const p = particles[i];
                p.x += p.vx;
                p.y += p.vy;

                if (p.x < -20) p.x = width + 20;
                if (p.x > width + 20) p.x = -20;
                if (p.y < -20) p.y = height + 20;
                if (p.y > height + 20) p.y = -20;
            }
        }

        function draw() {
            context.clearRect(0, 0, width, height);

            const shift = (scrollY * 0.045) % Math.max(height, 1);
            const offsetX = (mouseX - 0.5) * 14;
            const offsetY = (mouseY - 0.5) * 14;
            const points = [];

            for (let i = 0; i < particles.length; i += 1) {
                const p = particles[i];
                points.push({
                    x: p.x + offsetX,
                    y: ((p.y - shift) % height + height) % height + offsetY,
                    r: p.r,
                    a: p.a,
                });
            }

            const linkDistance = width < 720 ? 96 : 132;

            context.lineWidth = 1;
            context.strokeStyle = color(0.05);
            context.beginPath();

            for (let i = 0; i < points.length; i += 1) {
                for (let j = i + 1; j < points.length; j += 1) {
                    const a = points[i];
                    const b = points[j];
                    const dx = a.x - b.x;
                    const dy = a.y - b.y;

                    if (dx * dx + dy * dy < linkDistance * linkDistance) {
                        context.moveTo(a.x, a.y);
                        context.lineTo(b.x, b.y);
                    }
                }
            }

            context.stroke();

            for (let i = 0; i < points.length; i += 1) {
                const p = points[i];
                context.fillStyle = color(p.a);
                context.beginPath();
                context.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                context.fill();
            }
        }

        function frame(time) {
            if (!running) return;
            frameId = window.requestAnimationFrame(frame);

            if (time - lastFrame < 33) return;
            lastFrame = time;

            step();
            draw();
        }

        function start() {
            if (running) return;
            running = true;
            lastFrame = 0;
            frameId = window.requestAnimationFrame(frame);
        }

        function stop() {
            if (!running) return;
            running = false;
            window.cancelAnimationFrame(frameId);
            frameId = 0;
            draw();
        }

        function setEnabled(enabled) {
            if (enabled) {
                start();
            } else {
                stop();
            }
        }

        window.addEventListener("pointermove", function (event) {
            mouseX = event.clientX / Math.max(width, 1);
            mouseY = event.clientY / Math.max(height, 1);
        }, { passive: true });

        window.addEventListener("resize", resize);

        return {
            setEnabled: setEnabled,
            setAccent: function () {
                parseAccent();
                if (!running) draw();
            },
            setScroll: function (value) {
                scrollY = value;
            },
            resize: resize,
        };
    })();

    /* ============================================================
       INTRO / BOOT SEQUENCE
       ============================================================ */

    const intro = document.getElementById("intro");
    const introBar = document.getElementById("introBar");
    const introPercent = document.getElementById("introPercent");
    const introStatus = document.getElementById("introStatus");
    const introProgress = document.getElementById("introProgress");
    const skipIntro = document.getElementById("skipIntro");

    let introStarted = false;
    let introFinished = false;
    let introCompleting = false;
    let introStart = performance.now();
    let progressTarget = 0;
    let progressValue = 0;
    let progressFrame = 0;
    let introFinishTimer = 0;
    let introSafetyTimer = 0;
    let introSkipTimer = 0;

    const statusSteps = [
        { at: 0, text: "INITIALIZING WORLD" },
        { at: 24, text: "SYNCING INTERFACE" },
        { at: 52, text: "LOADING ASSETS" },
        { at: 78, text: "CALIBRATING SIGNAL" },
        { at: 100, text: "CONNECTION ESTABLISHED" },
    ];

    function statusFor(value) {
        let text = statusSteps[0].text;
        for (let i = 0; i < statusSteps.length; i += 1) {
            if (value >= statusSteps[i].at) text = statusSteps[i].text;
        }
        return text;
    }

    function paintProgress(value) {
        const rounded = Math.round(value);

        if (introBar) introBar.style.width = value + "%";
        if (introPercent) introPercent.textContent = rounded + "%";
        if (introProgress) introProgress.setAttribute("aria-valuenow", String(rounded));
        if (introStatus) introStatus.textContent = statusFor(value);
    }

    function cancelProgressAnimation() {
        if (progressFrame) {
            window.cancelAnimationFrame(progressFrame);
            progressFrame = 0;
        }
    }

    function animateProgress() {
        progressFrame = 0;
        progressValue += (progressTarget - progressValue) * 0.16;

        if (Math.abs(progressTarget - progressValue) < 0.4) {
            progressValue = progressTarget;
        }

        paintProgress(progressValue);

        if (progressValue !== progressTarget) {
            progressFrame = window.requestAnimationFrame(animateProgress);
        }
    }

    function setProgress(target) {
        const next = clamp(target, 0, 100);
        progressTarget = Math.max(progressTarget, next);

        if (progressValue !== progressTarget && !progressFrame) {
            progressFrame = window.requestAnimationFrame(animateProgress);
        }
    }

    function clearIntroTimers() {
        if (introFinishTimer) {
            window.clearTimeout(introFinishTimer);
            introFinishTimer = 0;
        }
        if (introSafetyTimer) {
            window.clearTimeout(introSafetyTimer);
            introSafetyTimer = 0;
        }
        if (introSkipTimer) {
            window.clearTimeout(introSkipTimer);
            introSkipTimer = 0;
        }
    }

    function finishIntro(skipped) {
        if (introFinished) return;
        introFinished = true;
        introCompleting = true;

        clearIntroTimers();
        cancelProgressAnimation();

        if (intro) {
            progressTarget = 100;
            progressValue = 100;
            paintProgress(100);
            intro.classList.add("is-done");
            intro.setAttribute("aria-hidden", "true");
            intro.inert = true;
        }

        body.classList.remove("is-loading");
        body.classList.add("is-loaded");

        window.setTimeout(function () {
            if (intro) intro.hidden = true;

            const main = document.getElementById("main");
            const active = document.activeElement;

            if (main && (!active || active === body || (intro && intro.contains(active)))) {
                main.setAttribute("tabindex", "-1");
                main.focus({ preventScroll: true });
            }

            window.dispatchEvent(new Event("youssef:ready"));
        }, skipped ? 250 : 850);
    }

    function skipIntroNow() {
        if (!intro || introFinished || introCompleting) return;
        introCompleting = true;

        clearIntroTimers();
        cancelProgressAnimation();

        progressTarget = 100;
        progressValue = 100;
        paintProgress(100);

        introSkipTimer = window.setTimeout(function () {
            finishIntro(true);
        }, 120);
    }

    function withTimeout(promise, timeoutMs, label) {
        return new Promise(function (resolve) {
            let settled = false;
            const timer = window.setTimeout(function () {
                if (settled) return;
                settled = true;
                if (window.console && console.warn) {
                    console.warn("YOUSSEF.EXE boot wait timed out:", label);
                }
                resolve({ ok: false, label: label, reason: "timeout" });
            }, timeoutMs);

            Promise.resolve(promise).then(
                function () {
                    if (settled) return;
                    settled = true;
                    window.clearTimeout(timer);
                    resolve({ ok: true, label: label });
                },
                function (error) {
                    if (settled) return;
                    settled = true;
                    window.clearTimeout(timer);
                    if (window.console && console.warn) {
                        console.warn("YOUSSEF.EXE optional asset failed:", label, error);
                    }
                    resolve({ ok: false, label: label, reason: "error" });
                }
            );
        });
    }

    function waitForDomReady(timeoutMs) {
        if (document.readyState !== "loading") {
            return Promise.resolve({ ok: true, label: "dom" });
        }

        return new Promise(function (resolve) {
            let settled = false;

            function done(ok, reason) {
                if (settled) return;
                settled = true;
                window.clearTimeout(timer);
                document.removeEventListener("DOMContentLoaded", onReady);
                if (!ok && window.console && console.warn) {
                    console.warn("YOUSSEF.EXE DOMContentLoaded timed out:", reason);
                }
                resolve({ ok: ok, label: "dom", reason: reason });
            }

            function onReady() {
                done(true);
            }

            const timer = window.setTimeout(function () {
                done(false, "timeout");
            }, timeoutMs);

            document.addEventListener("DOMContentLoaded", onReady, { once: true });
        });
    }

    function waitForImage(image, timeoutMs) {
        if (!image) return Promise.resolve({ ok: true, label: "hero-image" });

        if (image.complete) {
            const loaded = image.naturalWidth > 0;
            if (!loaded && window.console && console.warn) {
                console.warn("YOUSSEF.EXE optional hero image failed to load:", image.currentSrc || image.src);
            }
            return Promise.resolve({ ok: loaded, label: "hero-image", reason: loaded ? "cached" : "error" });
        }

        return new Promise(function (resolve) {
            let settled = false;

            function done(ok, reason) {
                if (settled) return;
                settled = true;
                window.clearTimeout(timer);
                image.removeEventListener("load", onLoad);
                image.removeEventListener("error", onError);
                if (!ok && window.console && console.warn) {
                    console.warn("YOUSSEF.EXE optional hero image wait ended:", reason);
                }
                resolve({ ok: ok, label: "hero-image", reason: reason });
            }

            function onLoad() {
                done(true, "loaded");
            }

            function onError() {
                done(false, "error");
            }

            const timer = window.setTimeout(function () {
                done(false, "timeout");
            }, timeoutMs);

            image.addEventListener("load", onLoad, { once: true });
            image.addEventListener("error", onError, { once: true });
        });
    }

    function waitForFonts(timeoutMs) {
        if (!document.fonts || !document.fonts.ready) {
            return Promise.resolve({ ok: true, label: "fonts" });
        }

        return withTimeout(document.fonts.ready, timeoutMs, "fonts");
    }

    function waitForWindowLoad(timeoutMs) {
        if (document.readyState === "complete") {
            return Promise.resolve({ ok: true, label: "window-load" });
        }

        return new Promise(function (resolve) {
            let settled = false;

            function done(ok, reason) {
                if (settled) return;
                settled = true;
                window.clearTimeout(timer);
                window.removeEventListener("load", onLoad);
                if (!ok && window.console && console.warn) {
                    console.warn("YOUSSEF.EXE window load wait timed out; continuing.");
                }
                resolve({ ok: ok, label: "window-load", reason: reason });
            }

            function onLoad() {
                done(true, "loaded");
            }

            const timer = window.setTimeout(function () {
                done(false, "timeout");
            }, timeoutMs);

            window.addEventListener("load", onLoad, { once: true });
        });
    }

    function bootIntro(coreInitTask) {
        if (introStarted) return;
        introStarted = true;

        if (!intro) {
            Promise.resolve(coreInitTask).then(function () {
                body.classList.add("is-loaded");
            });
            return;
        }

        introStart = performance.now();
        body.classList.add("is-loading");
        paintProgress(0);

        const heroImage = document.querySelector(".portrait-frame img");
        const tasks = [
            Promise.resolve(coreInitTask),
            waitForDomReady(2500),
            waitForImage(heroImage, 2500),
            waitForFonts(2000),
            waitForWindowLoad(2500),
        ];

        let resolved = 0;
        const total = tasks.length;

        const settle = function () {
            if (introFinished || introCompleting) return;

            resolved = Math.min(total, resolved + 1);
            setProgress((resolved / total) * 100);

            if (resolved >= total) {
                introCompleting = true;

                const elapsed = performance.now() - introStart;
                const minimum = prefersReducedMotion.matches ? 320 : 1150;
                const wait = Math.max(0, minimum - elapsed);

                introFinishTimer = window.setTimeout(function () {
                    finishIntro(false);
                }, wait + 320);
            }
        };

        tasks.forEach(function (task) {
            Promise.resolve(task).then(settle, settle);
        });

        /* Safety net: guarantee transition to the homepage even if animations or timers stall. */
        introSafetyTimer = window.setTimeout(function () {
            if (!introFinished) {
                if (window.console && console.warn) {
                    console.warn("YOUSSEF.EXE boot safety timeout reached; completing intro.");
                }
                finishIntro(false);
            }
        }, 5500);
    }

    if (skipIntro) skipIntro.addEventListener("click", skipIntroNow);

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && intro && !introFinished) {
            event.preventDefault();
            skipIntroNow();
        }
    });

    /* ============================================================
       SETTINGS / SYSTEM CONFIG
       ============================================================ */

    const ACCENTS = ["cyan", "blue", "violet", "emerald", "amber"];
    const ACCENT_NAMES = {
        cyan: "CYAN",
        blue: "BLUE",
        violet: "VIOLET",
        emerald: "EMERALD",
        amber: "AMBER",
    };

    const settingsBtn = document.getElementById("settingsBtn");
    const settingsPanel = document.getElementById("settingsPanel");
    const settingsOverlay = document.getElementById("settingsOverlay");
    const settingsClose = document.getElementById("settingsClose");
    const settingsReset = document.getElementById("settingsReset");
    const swatches = Array.from(document.querySelectorAll(".swatch"));
    const swatchName = document.getElementById("swatchName");
    const ambientOn = document.getElementById("ambientOn");
    const ambientOff = document.getElementById("ambientOff");
    const motionFull = document.getElementById("motionFull");
    const motionReduced = document.getElementById("motionReduced");

    let settingsOpen = false;
    let settingsTimer = 0;
    let settingsLastFocus = null;

    function currentAccent() {
        const value = root.getAttribute("data-accent");
        return ACCENTS.indexOf(value) > -1 ? value : "cyan";
    }

    function currentMotion() {
        return root.getAttribute("data-motion") === "reduced" ? "reduced" : "full";
    }

    function currentAmbient() {
        return root.getAttribute("data-ambient") === "off" ? "off" : "on";
    }

    function syncWorld() {
        const active =
            currentAmbient() === "on" &&
            currentMotion() === "full" &&
            !document.hidden;

        World.setEnabled(active);
    }

    function setAccent(value, persist) {
        const accent = ACCENTS.indexOf(value) > -1 ? value : "cyan";

        root.setAttribute("data-accent", accent);

        swatches.forEach(function (button) {
            button.setAttribute("aria-checked", String(button.dataset.color === accent));
        });

        if (swatchName) swatchName.textContent = ACCENT_NAMES[accent];

        if (persist) {
            writeStore("youssef-accent", accent);
            writeStore("portfolio-accent", accent);
        }

        World.setAccent();
    }

    function setMotion(value, persist) {
        const mode = value === "reduced" ? "reduced" : "full";

        root.setAttribute("data-motion", mode);

        if (motionFull) motionFull.setAttribute("aria-pressed", String(mode === "full"));
        if (motionReduced) motionReduced.setAttribute("aria-pressed", String(mode === "reduced"));

        if (persist) writeStore("youssef-motion", mode);

        if (mode === "reduced") {
            const heroVisual = document.querySelector("[data-tilt]");
            if (heroVisual) {
                heroVisual.style.setProperty("--tilt-x", "0deg");
                heroVisual.style.setProperty("--tilt-y", "0deg");
            }
        }

        syncWorld();
        Motion.sync();
    }

    function setAmbient(value, persist) {
        const mode = value === "off" ? "off" : "on";

        root.setAttribute("data-ambient", mode);

        if (ambientOn) ambientOn.setAttribute("aria-pressed", String(mode === "on"));
        if (ambientOff) ambientOff.setAttribute("aria-pressed", String(mode === "off"));

        if (persist) writeStore("youssef-ambient", mode);

        syncWorld();
    }

    function settingsFocusable() {
        if (!settingsPanel) return [];

        return Array.from(
            settingsPanel.querySelectorAll(
                'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
        ).filter(function (element) {
            return element.offsetParent !== null;
        });
    }

    function onSettingsKeydown(event) {
        if (!settingsOpen) return;

        if (event.key === "Escape") {
            event.preventDefault();
            closeSettings();
            return;
        }

        if (event.key !== "Tab") return;

        const focusable = settingsFocusable();
        if (!focusable.length) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }

    function syncBodyLock() {
        const projectDialog = document.getElementById("projectDialog");
        const certDialog = document.getElementById("certDialog");
        const dialogOpen =
            (projectDialog && projectDialog.open) ||
            (certDialog && certDialog.open);

        body.classList.toggle("modal-open", settingsOpen || Boolean(dialogOpen));
    }

    function openSettings() {
        if (!settingsPanel || !settingsOverlay || settingsOpen) return;

        closeNav();
        settingsLastFocus = document.activeElement;
        settingsOpen = true;

        if (settingsTimer) window.clearTimeout(settingsTimer);

        settingsPanel.hidden = false;
        settingsOverlay.hidden = false;
        settingsBtn && settingsBtn.setAttribute("aria-expanded", "true");
        syncBodyLock();

        window.requestAnimationFrame(function () {
            window.requestAnimationFrame(function () {
                if (!settingsOpen) return;
                settingsPanel.classList.add("open");
                settingsOverlay.classList.add("show");
                if (settingsClose) settingsClose.focus();
            });
        });

        document.addEventListener("keydown", onSettingsKeydown);
    }

    function closeSettings() {
        if (!settingsPanel || !settingsOverlay || !settingsOpen) return;

        settingsOpen = false;
        settingsPanel.classList.remove("open");
        settingsOverlay.classList.remove("show");
        settingsBtn && settingsBtn.setAttribute("aria-expanded", "false");
        document.removeEventListener("keydown", onSettingsKeydown);
        syncBodyLock();

        if (settingsTimer) window.clearTimeout(settingsTimer);
        settingsTimer = window.setTimeout(function () {
            if (settingsOpen) return;
            settingsPanel.hidden = true;
            settingsOverlay.hidden = true;
            syncBodyLock();
            if (window.ScrollTrigger) window.ScrollTrigger.refresh();
        }, 400);

        if (settingsLastFocus && typeof settingsLastFocus.focus === "function") {
            settingsLastFocus.focus();
        } else if (settingsBtn) {
            settingsBtn.focus();
        }
    }

    if (settingsBtn) {
        settingsBtn.addEventListener("click", function () {
            if (settingsOpen) closeSettings();
            else openSettings();
        });
    }

    if (settingsClose) settingsClose.addEventListener("click", closeSettings);
    if (settingsOverlay) settingsOverlay.addEventListener("click", closeSettings);

    swatches.forEach(function (button, index) {
        button.addEventListener("click", function () {
            setAccent(button.dataset.color || "cyan", true);
        });

        button.addEventListener("keydown", function (event) {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" &&
                event.key !== "ArrowUp" && event.key !== "ArrowDown") {
                return;
            }

            event.preventDefault();

            const direction =
                event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
            const next = swatches[(index + direction + swatches.length) % swatches.length];

            next.focus();
            next.click();
        });
    });

    if (ambientOn) ambientOn.addEventListener("click", function () { setAmbient("on", true); });
    if (ambientOff) ambientOff.addEventListener("click", function () { setAmbient("off", true); });
    if (motionFull) motionFull.addEventListener("click", function () { setMotion("full", true); });
    if (motionReduced) motionReduced.addEventListener("click", function () { setMotion("reduced", true); });

    if (settingsReset) {
        settingsReset.addEventListener("click", function () {
            removeStore("youssef-accent");
            removeStore("youssef-motion");
            removeStore("youssef-ambient");
            removeStore("portfolio-accent");
            removeStore("portfolio-theme");

            setAccent("cyan", true);
            setMotion("full", true);
            setAmbient("on", true);
        });
    }

    document.addEventListener("visibilitychange", syncWorld);

    /* ============================================================
       NAVIGATION
       ============================================================ */

    const header = document.getElementById("siteHeader");
    const navToggle = document.getElementById("navToggle");
    const navLinks = document.getElementById("navLinks");
    const navAnchors = navLinks ? Array.from(navLinks.querySelectorAll("a")) : [];

    function closeNav() {
        if (!navLinks || !navToggle) return;

        navLinks.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
        body.classList.remove("nav-open");
    }

    function openNav() {
        if (!navLinks || !navToggle) return;

        navLinks.classList.add("open");
        navToggle.setAttribute("aria-expanded", "true");
        body.classList.add("nav-open");
    }

    function toggleNav() {
        if (!navLinks || !navToggle) return;

        if (navLinks.classList.contains("open")) closeNav();
        else openNav();
    }

    if (navToggle) navToggle.addEventListener("click", toggleNav);

    navAnchors.forEach(function (anchor) {
        anchor.addEventListener("click", closeNav);
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") closeNav();
    });

    window.addEventListener("resize", function () {
        if (window.innerWidth > 900) closeNav();
    });

    /* ============================================================
       SCROLL HUD / PROGRESS / SCROLLSPY
       ============================================================ */

    const scrollProgress = document.getElementById("scroll-progress");
    const backToTop = document.getElementById("back-to-top");
    const sectorCurrent = document.getElementById("sectorCurrent");
    const sectorName = document.getElementById("sectorName");
    const originTrack = document.getElementById("originTrack");
    const processRoad = document.getElementById("processRoad");
    const sections = Array.from(document.querySelectorAll("main section[id]"));

    const sectorMap = {
        home: { number: "00", name: "PLAYER" },
        origin: { number: "01", name: "ORIGIN" },
        arcade: { number: "02", name: "ARCADE" },
        arsenal: { number: "03", name: "ARSENAL" },
        achievements: { number: "04", name: "CREDITS" },
        process: { number: "05", name: "PROCESS" },
        contact: { number: "06", name: "NEXT LEVEL" },
    };

    let activeSection = "";

    function updateTrack(track) {
        if (!track || track.dataset.motionPinned === "true") return;

        const rect = track.getBoundingClientRect();
        if (rect.height <= 0) return;

        const progress = clamp((window.innerHeight * 0.7 - rect.top) / rect.height, 0, 1);
        track.style.setProperty("--track-fill", (progress * 100).toFixed(2) + "%");
    }

    function updateSector(id) {
        const meta = sectorMap[id] || sectorMap.home;

        if (sectorCurrent) sectorCurrent.textContent = meta.number;
        if (sectorName) sectorName.textContent = meta.name;

        navAnchors.forEach(function (anchor) {
            anchor.classList.toggle("active", anchor.getAttribute("href") === "#" + id);
        });
    }

    function activeSectionFor(y) {
        if (y + window.innerHeight >= document.documentElement.scrollHeight - 4) {
            return "contact";
        }

        let current = "home";
        const marker = y + window.innerHeight * 0.34;

        sections.forEach(function (section) {
            if (section.offsetTop <= marker) current = section.id;
        });

        return current;
    }

    function updateScrollUI() {
        const y = window.scrollY || window.pageYOffset || 0;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = max > 0 ? (y / max) * 100 : 0;

        if (header) header.classList.toggle("scrolled", y > 12);
        if (scrollProgress) scrollProgress.style.width = ratio + "%";
        if (backToTop) backToTop.classList.toggle("show", y > 560);

        World.setScroll(y);

        const id = activeSectionFor(y);
        if (id !== activeSection) {
            activeSection = id;
            updateSector(id);
        }

        updateTrack(originTrack);
        updateTrack(processRoad);
    }

    let scrollQueued = false;

    function queueScrollUpdate() {
        if (scrollQueued) return;
        scrollQueued = true;

        window.requestAnimationFrame(function () {
            scrollQueued = false;
            updateScrollUI();
        });
    }

    window.addEventListener("scroll", queueScrollUpdate, { passive: true });
    window.addEventListener("resize", queueScrollUpdate);

    if (backToTop) {
        backToTop.addEventListener("click", function () {
            window.scrollTo({
                top: 0,
                behavior: currentMotion() === "reduced" ? "auto" : "smooth",
            });
        });
    }

    /* ============================================================
       REVEALS
       ============================================================ */

    const revealElements = Array.from(document.querySelectorAll(".reveal"));

    function revealNow(element) {
        element.classList.add("is-visible");
    }

    const gsapDrivenReveals = Boolean(window.gsap && window.ScrollTrigger) &&
        currentMotion() === "full";

    if (!gsapDrivenReveals && "IntersectionObserver" in window) {
        const revealObserver = new IntersectionObserver(
            function (entries) {
                entries.forEach(function (entry) {
                    if (!entry.isIntersecting) return;

                    const element = entry.target;
                    const parent = element.parentElement;
                    const index = parent
                        ? Array.prototype.indexOf.call(parent.children, element)
                        : 0;

                    element.style.setProperty(
                        "--reveal-delay",
                        Math.min(Math.max(index, 0), 6) * 70 + "ms"
                    );

                    revealNow(element);
                    revealObserver.unobserve(element);
                });
            },
            { threshold: 0.08, rootMargin: "0px 0px -6% 0px" }
        );

        revealElements.forEach(function (element) {
            revealObserver.observe(element);
        });
    } else {
        revealElements.forEach(revealNow);
    }

    /* ============================================================
       HERO TILT + CURSOR GLOW
       ============================================================ */

    const heroVisual = document.querySelector("[data-tilt]");
    const cursorGlow = document.getElementById("cursorGlow");
    let tiltQueued = false;

    if (heroVisual && finePointer.matches) {
        heroVisual.addEventListener("pointermove", function (event) {
            if (currentMotion() === "reduced" || currentAmbient() === "off") return;
            if (tiltQueued) return;

            tiltQueued = true;

            window.requestAnimationFrame(function () {
                tiltQueued = false;

                const rect = heroVisual.getBoundingClientRect();
                if (!rect.width || !rect.height) return;

                const px = (event.clientX - rect.left) / rect.width - 0.5;
                const py = (event.clientY - rect.top) / rect.height - 0.5;

                heroVisual.style.setProperty("--tilt-x", (px * 8).toFixed(2) + "deg");
                heroVisual.style.setProperty("--tilt-y", (-py * 8).toFixed(2) + "deg");
            });
        });

        heroVisual.addEventListener("pointerleave", function () {
            heroVisual.style.setProperty("--tilt-x", "0deg");
            heroVisual.style.setProperty("--tilt-y", "0deg");
        });
    }

    if (cursorGlow && finePointer.matches) {
        let glowQueued = false;
        let pointerX = 0;
        let pointerY = 0;

        document.addEventListener("pointermove", function (event) {
            pointerX = event.clientX;
            pointerY = event.clientY;

            if (glowQueued) return;
            glowQueued = true;

            window.requestAnimationFrame(function () {
                glowQueued = false;

                if (currentMotion() === "reduced" || currentAmbient() === "off") {
                    cursorGlow.style.opacity = "0";
                    return;
                }

                cursorGlow.style.opacity = "";
                cursorGlow.style.transform =
                    "translate3d(" + pointerX + "px, " + pointerY + "px, 0)";
            });
        }, { passive: true });
    }

    /* ============================================================
       PROJECT DIALOG
       ============================================================ */

    const projectDialog = document.getElementById("projectDialog");
    const projectDialogBody = document.getElementById("projectDialogBody");
    const projectDialogLabel = document.getElementById("projectDialogLabel");
    let projectTrigger = null;

    function openProject(key, trigger) {
        if (!projectDialog || !projectDialogBody) return;

        const template = document.getElementById("details-" + key);
        if (!template) return;

        projectTrigger = trigger || null;
        projectDialogBody.replaceChildren(template.content.cloneNode(true));

        if (projectDialogLabel) {
            projectDialogLabel.textContent = "PROJECT FILE // " + key.toUpperCase();
        }

        if (!projectDialog.open) projectDialog.showModal();
        syncBodyLock();
    }

    document.addEventListener("click", function (event) {
        const trigger = event.target.closest(".project-open");
        if (!trigger) return;

        event.preventDefault();
        openProject(trigger.dataset.project, trigger);
    });

    if (projectDialog) {
        projectDialog.addEventListener("click", function (event) {
            if (event.target === projectDialog) projectDialog.close();
        });

        projectDialog.addEventListener("close", function () {
            syncBodyLock();
            if (projectDialogBody) projectDialogBody.replaceChildren();

            if (projectTrigger && typeof projectTrigger.focus === "function") {
                projectTrigger.focus();
            }
            projectTrigger = null;

            window.setTimeout(function () {
                if (window.ScrollTrigger) window.ScrollTrigger.refresh();
            }, 80);
        });
    }

    /* ============================================================
       CERTIFICATE DIALOG
       ============================================================ */

    const certDialog = document.getElementById("certDialog");
    const certPreview = document.getElementById("certPreview");
    const certDialogTitle = document.getElementById("certDialogTitle");
    const certDialogKicker = document.getElementById("certDialogKicker");
    const certDialogIndex = document.getElementById("certDialogIndex");
    const certDialogIssuer = document.getElementById("certDialogIssuer");
    const certDialogDate = document.getElementById("certDialogDate");
    const certDialogId = document.getElementById("certDialogId");
    const certDialogIdWrap = document.getElementById("certDialogIdWrap");
    const certDialogNote = document.getElementById("certDialogNote");
    const certDialogOriginal = document.getElementById("certDialogOriginal");
    const certDialogVerify = document.getElementById("certDialogVerify");
    let certTrigger = null;

    function buildCertPreview(button) {
        if (!certPreview) return;

        certPreview.replaceChildren();

        const file = button.dataset.certFile || "";
        const title = button.dataset.certTitle || "Certificate";
        const type = button.dataset.certType || "pdf";

        if (type === "image") {
            const image = document.createElement("img");
            image.src = file;
            image.alt = title + " certificate";
            image.loading = "eager";
            certPreview.appendChild(image);
            return;
        }

        const frame = document.createElement("iframe");
        frame.src = file + "#view=FitH";
        frame.title = title + " certificate (PDF)";
        frame.loading = "eager";
        certPreview.appendChild(frame);

        const fallback = document.createElement("p");
        fallback.className = "cert-preview-fallback";

        const link = document.createElement("a");
        link.href = file;
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = "Open the original PDF";

        fallback.appendChild(document.createTextNode("Preview not loading? "));
        fallback.appendChild(link);
        fallback.appendChild(document.createTextNode("."));
        certPreview.appendChild(fallback);
    }

    function openCert(button) {
        if (!certDialog) return;

        const index = button.dataset.certIndex || "01";
        const title = button.dataset.certTitle || "Certificate";
        const issuer = button.dataset.certIssuer || "";
        const date = button.dataset.certDate || "";
        const credentialId = button.dataset.certId || "";
        const note = button.dataset.certNote || "";
        const verify = button.dataset.certVerify || "";
        const file = button.dataset.certFile || "";

        certTrigger = button;

        buildCertPreview(button);

        if (certDialogKicker) certDialogKicker.textContent = "ACHIEVEMENT FILE // " + index;
        if (certDialogIndex) certDialogIndex.textContent = "ACHIEVEMENT " + index + " // UNLOCKED";
        if (certDialogTitle) certDialogTitle.textContent = title;
        if (certDialogIssuer) certDialogIssuer.textContent = issuer;
        if (certDialogDate) certDialogDate.textContent = date;

        if (certDialogId) certDialogId.textContent = credentialId;
        if (certDialogIdWrap) certDialogIdWrap.hidden = !credentialId;

        if (certDialogNote) {
            certDialogNote.textContent = note;
            certDialogNote.hidden = !note;
        }

        if (certDialogOriginal) certDialogOriginal.href = file;

        if (certDialogVerify) {
            if (verify) {
                certDialogVerify.href = verify;
                certDialogVerify.hidden = false;
            } else {
                certDialogVerify.hidden = true;
            }
        }

        if (!certDialog.open) certDialog.showModal();
        syncBodyLock();
    }

    document.addEventListener("click", function (event) {
        const trigger = event.target.closest(".cert-open");
        if (!trigger) return;

        event.preventDefault();
        openCert(trigger);
    });

    if (certDialog) {
        certDialog.addEventListener("click", function (event) {
            if (event.target === certDialog) certDialog.close();
        });

        certDialog.addEventListener("close", function () {
            syncBodyLock();
            if (certPreview) certPreview.replaceChildren();

            if (certTrigger && typeof certTrigger.focus === "function") {
                certTrigger.focus();
            }
            certTrigger = null;

            window.setTimeout(function () {
                if (window.ScrollTrigger) window.ScrollTrigger.refresh();
            }, 80);
        });
    }

    /* Shared close buttons for both native dialogs. */
    document.querySelectorAll("[data-close-dialog]").forEach(function (button) {
        button.addEventListener("click", function () {
            const dialog = document.getElementById(button.dataset.closeDialog);
            if (dialog && dialog.open) dialog.close();
        });
    });

    /* ============================================================
       CONTACT FORM
       ============================================================ */

    const form = document.getElementById("form");
    const sendBtn = document.getElementById("sendBtn");
    const formSuccess = document.getElementById("formSuccess");

    const fields = {
        name: {
            input: document.getElementById("name"),
            error: document.getElementById("r_name"),
        },
        email: {
            input: document.getElementById("email"),
            error: document.getElementById("r_mail"),
        },
        subject: {
            input: document.getElementById("subject"),
            error: document.getElementById("r_subject"),
        },
        message: {
            input: document.getElementById("message"),
            error: document.getElementById("r_message"),
        },
    };

    const touched = { name: false, email: false, subject: false, message: false };
    let successTimer = 0;

    function validateField(key) {
        const field = fields[key];
        if (!field || !field.input) return true;

        const value = field.input.value.trim();
        let message = "";

        if (key === "name" && value.length < 3) {
            message = "At least 3 characters";
        } else if (key === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            message = "Enter a valid email address";
        } else if (key === "subject" && value.length < 3) {
            message = "At least 3 characters";
        } else if (key === "message" && value.length < 5) {
            message = "At least 5 characters";
        }

        if (field.error) field.error.textContent = message;
        field.input.classList.toggle("invalid", Boolean(message));
        field.input.setAttribute("aria-invalid", String(Boolean(message)));

        return !message;
    }

    Object.keys(fields).forEach(function (key) {
        const field = fields[key];
        if (!field.input) return;

        field.input.addEventListener("input", function () {
            if (touched[key]) validateField(key);
        });

        field.input.addEventListener("blur", function () {
            touched[key] = true;
            validateField(key);
        });
    });

    function showFormMessage(message, isError) {
        if (!formSuccess) return;

        if (successTimer) window.clearTimeout(successTimer);

        formSuccess.textContent = message;
        formSuccess.classList.toggle("is-error", Boolean(isError));
        formSuccess.classList.add("show");

        successTimer = window.setTimeout(function () {
            formSuccess.classList.remove("show");
        }, 6500);
    }

    if (form) {
        form.addEventListener("submit", async function (event) {
            event.preventDefault();

            Object.keys(touched).forEach(function (key) {
                touched[key] = true;
            });

            const validity = Object.keys(fields).map(validateField);
            const valid = validity.every(Boolean);

            if (!valid) {
                const firstInvalid = Object.keys(fields).find(function (key, index) {
                    return !validity[index] && fields[key].input;
                });

                if (firstInvalid) fields[firstInvalid].input.focus();
                return;
            }

            if (formSuccess) {
                formSuccess.classList.remove("show", "is-error");
            }

            const original = sendBtn ? sendBtn.innerHTML : "";
            const values = {
                from_name: fields.name.input.value.trim(),
                from_email: fields.email.input.value.trim(),
                subject: fields.subject.input.value.trim(),
                message: fields.message.input.value.trim(),
                to_email: "yb109324@gmail.com",
            };

            if (sendBtn) {
                sendBtn.disabled = true;
                sendBtn.setAttribute("aria-busy", "true");
                sendBtn.innerHTML = "TRANSMITTING...";
            }

            try {
                ensureEmailJsInit();

                if (!window.emailjs || typeof window.emailjs.send !== "function") {
                    throw new Error("Email service unavailable");
                }

                await window.emailjs.send("service_iwrah5p", "template_0no30vq", values);

                showFormMessage("TRANSMISSION SENT — THANK YOU. I WILL REPLY SOON.", false);
                form.reset();

                Object.keys(touched).forEach(function (key) {
                    touched[key] = false;
                    if (fields[key].error) fields[key].error.textContent = "";
                    if (fields[key].input) {
                        fields[key].input.classList.remove("invalid");
                        fields[key].input.removeAttribute("aria-invalid");
                    }
                });
            } catch (error) {
                if (window.console && console.error) {
                    console.error("EmailJS Error:", error);
                }

                showFormMessage("TRANSMISSION FAILED. PLEASE EMAIL DIRECTLY INSTEAD.", true);
            } finally {
                if (sendBtn) {
                    sendBtn.disabled = false;
                    sendBtn.removeAttribute("aria-busy");
                    sendBtn.innerHTML = original;
                }
            }
        });
    }

    /* ============================================================
       CINEMATIC MOTION / GSAP SCROLLTRIGGER
       ============================================================ */

    const Motion = (function () {
        const gsap = window.gsap;
        const ScrollTrigger = window.ScrollTrigger;
        const sectionList = Array.from(document.querySelectorAll("main section[id]"));

        const state = {
            enabled: false,
            context: null,
            matchMedia: null,
            refreshQueued: false,
        };

        function gsapReady() {
            return Boolean(gsap && ScrollTrigger);
        }

        function shouldRun() {
            return gsapReady() && currentMotion() === "full";
        }

        function revealAll() {
            document.querySelectorAll(".reveal").forEach(function (element) {
                element.classList.add("is-visible");
            });
        }

        /* ---- Typography helpers --------------------------------- */

        function lineFromNode(node) {
            const line = document.createElement("span");
            const inner = document.createElement("span");

            line.className = "split-line";
            inner.className = "split-line-inner";

            if (node.nodeType === 3) {
                inner.textContent = node.textContent.replace(/\s+/g, " ").trim();
            } else {
                inner.appendChild(node);
            }

            line.appendChild(inner);
            return line;
        }

        function splitLines(element) {
            if (!element || element.dataset.split === "lines") return;

            const nodes = Array.from(element.childNodes);
            const fragment = document.createDocumentFragment();
            let count = 0;

            nodes.forEach(function (node) {
                if (node.nodeType === 3) {
                    if (!node.textContent.trim()) return;
                    fragment.appendChild(lineFromNode(node));
                    count += 1;
                    return;
                }

                if (node.nodeType !== 1 || node.tagName === "BR") return;

                fragment.appendChild(lineFromNode(node));
                count += 1;
            });

            if (!count) return;

            element.dataset.split = "lines";
            element.replaceChildren(fragment);
        }

        function splitWords(element) {
            if (!element || element.dataset.split === "words") return;

            const text = element.textContent.replace(/\s+/g, " ").trim();
            if (!text) return;

            const fragment = document.createDocumentFragment();
            const words = text.split(" ");

            words.forEach(function (word, index) {
                const span = document.createElement("span");

                span.className = "split-word";
                span.textContent = word;
                fragment.appendChild(span);

                if (index < words.length - 1) {
                    fragment.appendChild(document.createTextNode(" "));
                }
            });

            element.dataset.split = "words";
            element.replaceChildren(fragment);
        }

        function splitChars(element) {
            if (!element || element.dataset.split === "chars") return;

            const text = element.textContent.replace(/\s+/g, " ").trim();
            if (!text) return;

            const wrapper = document.createElement("span");
            wrapper.className = "split-chars";
            wrapper.setAttribute("aria-hidden", "true");

            Array.from(text).forEach(function (character) {
                const span = document.createElement("span");

                span.className = "split-char";
                span.textContent = character === " " ? "\u00a0" : character;
                wrapper.appendChild(span);
            });

            element.setAttribute("aria-label", text);
            element.dataset.split = "chars";
            element.replaceChildren(wrapper);
        }

        function prepareTypography() {
            document.querySelectorAll(".section-title, .contact-title").forEach(splitLines);
            document.querySelectorAll(".section-desc, .contact-lede, .hero-desc").forEach(splitWords);
            document.querySelectorAll(".section-kicker, .hero-role").forEach(splitChars);
        }

        function addAuras() {
            sectionList.forEach(function (section) {
                if (section.querySelector(":scope > .motion-aura")) return;

                const aura = document.createElement("span");

                aura.className = "motion-aura";
                aura.setAttribute("aria-hidden", "true");
                section.insertBefore(aura, section.firstChild);
            });
        }

        /* ---- Global scenes -------------------------------------- */

        function buildHero() {
            const hero = document.getElementById("home");
            if (!hero) return;

            const trigger = {
                trigger: hero,
                start: "top top",
                end: "bottom top",
                scrub: true,
            };

            gsap.to(".hero-copy", {
                y: 70,
                opacity: 0.55,
                ease: "none",
                scrollTrigger: trigger,
            });

            gsap.to(".hero-visual-wrap", {
                y: 110,
                scale: 0.94,
                ease: "none",
                scrollTrigger: trigger,
            });

            gsap.to(".hero-stats", {
                y: -38,
                opacity: 0,
                ease: "none",
                scrollTrigger: trigger,
            });

            gsap.to(".portrait-frame img", {
                yPercent: 9,
                scale: 1.045,
                ease: "none",
                scrollTrigger: trigger,
            });
        }

        function buildSectionIntros() {
            document.querySelectorAll(".section-intro, .contact-hero").forEach(function (intro) {
                const index = intro.querySelector(".section-index");
                const kicker = intro.querySelector(".section-kicker");
                const title = intro.querySelector(".section-title, .contact-title");
                const description = intro.querySelector(".section-desc, .contact-lede");

                const chars = kicker ? kicker.querySelectorAll(".split-char") : [];
                const lines = title ? title.querySelectorAll(".split-line-inner") : [];
                const words = description ? description.querySelectorAll(".split-word") : [];

                const timeline = gsap.timeline({
                    scrollTrigger: {
                        trigger: intro,
                        start: "top 88%",
                        end: "top 45%",
                        scrub: 0.8,
                    },
                });

                if (index) {
                    timeline.from(index, {
                        x: -26,
                        opacity: 0,
                        duration: 0.5,
                        ease: "none",
                    }, 0);
                }

                if (chars.length) {
                    timeline.from(chars, {
                        yPercent: 110,
                        opacity: 0,
                        duration: 0.5,
                        stagger: { each: 0.008, from: "start" },
                        ease: "none",
                    }, 0.04);
                }

                if (lines.length) {
                    timeline.from(lines, {
                        yPercent: 115,
                        duration: 0.75,
                        stagger: 0.12,
                        ease: "none",
                    }, 0.06);
                } else if (title) {
                    timeline.from(title, {
                        y: 52,
                        opacity: 0,
                        duration: 0.7,
                        ease: "none",
                    }, 0.06);
                }

                if (words.length) {
                    timeline.from(words, {
                        y: 18,
                        opacity: 0,
                        duration: 0.5,
                        stagger: 0.012,
                        ease: "none",
                    }, 0.24);
                } else if (description) {
                    timeline.from(description, {
                        y: 24,
                        opacity: 0,
                        duration: 0.6,
                        ease: "none",
                    }, 0.24);
                }

                if (title) {
                    gsap.to(title, {
                        yPercent: -7,
                        ease: "none",
                        scrollTrigger: {
                            trigger: intro,
                            start: "top bottom",
                            end: "bottom top",
                            scrub: true,
                        },
                    });
                }
            });
        }

        function buildSectionAuras() {
            gsap.utils.toArray(".motion-aura").forEach(function (aura) {
                const section = aura.parentElement;
                const timeline = gsap.timeline({
                    scrollTrigger: {
                        trigger: section,
                        start: "top bottom",
                        end: "bottom top",
                        scrub: 1,
                    },
                });

                timeline
                    .fromTo(aura, {
                        opacity: 0,
                        scale: 0.84,
                    }, {
                        opacity: 1,
                        scale: 1,
                        duration: 1,
                        ease: "none",
                    }, 0.16)
                    .to(aura, {
                        opacity: 0.24,
                        scale: 1.08,
                        duration: 1,
                        ease: "none",
                    }, 1.7);
            });
        }

        function buildCertificates() {
            const grid = document.querySelector(".cert-grid");
            if (!grid) return;

            const cards = gsap.utils.toArray(".cert-card", grid);
            const images = cards
                .map(function (card) { return card.querySelector(".cert-media img"); })
                .filter(Boolean);

            const timeline = gsap.timeline({
                scrollTrigger: {
                    trigger: grid,
                    start: "top 85%",
                    once: true,
                },
            });

            timeline.fromTo(cards, {
                opacity: 0,
                y: 70,
                rotationX: 10,
                transformPerspective: 1200,
                transformOrigin: "50% 0%",
                clipPath: "inset(0 0 100% 0)",
            }, {
                opacity: 1,
                y: 0,
                rotationX: 0,
                clipPath: "inset(0% 0% 0% 0%)",
                duration: 1,
                ease: "power3.out",
                stagger: { each: 0.08, from: "start" },
            }, 0);

            if (images.length) {
                timeline.fromTo(images, {
                    scale: 1.14,
                }, {
                    scale: 1,
                    duration: 1.1,
                    ease: "power3.out",
                    stagger: 0.06,
                }, 0.08);
            }

            timeline.eventCallback("onComplete", function () {
                gsap.set(cards.concat(images), {
                    clearProps: "transform,clipPath,opacity,visibility",
                });
            });
        }

        function buildProcess() {
            gsap.utils.toArray(".process-step").forEach(function (step, index) {
                gsap.from(step, {
                    x: index % 2 ? 70 : -70,
                    opacity: 0,
                    rotateY: index % 2 ? -4 : 4,
                    transformPerspective: 900,
                    duration: 0.9,
                    ease: "power3.out",
                    scrollTrigger: {
                        trigger: step,
                        start: "top 88%",
                        once: true,
                    },
                    onComplete: function () {
                        gsap.set(step, { clearProps: "transform,opacity" });
                    },
                });
            });
        }

        function buildContact() {
            const info = document.querySelector(".contact-info");

            if (info) {
                gsap.from(info.querySelectorAll(".info-card, .player-two"), {
                    clipPath: "inset(0 100% 0 0)",
                    opacity: 0,
                    duration: 1,
                    ease: "power3.out",
                    stagger: 0.09,
                    scrollTrigger: {
                        trigger: info,
                        start: "top 84%",
                        once: true,
                    },
                    onComplete: function () {
                        gsap.set(info.querySelectorAll(".info-card, .player-two"), {
                            clearProps: "clipPath,opacity",
                        });
                    },
                });
            }

            const formCard = document.querySelector(".form-card");

            if (formCard) {
                gsap.from(formCard, {
                    clipPath: "inset(0 0 0 100%)",
                    opacity: 0,
                    duration: 1.05,
                    ease: "power3.out",
                    scrollTrigger: {
                        trigger: formCard,
                        start: "top 86%",
                        once: true,
                    },
                    onComplete: function () {
                        gsap.set(formCard, { clearProps: "clipPath,opacity" });
                    },
                });
            }
        }

        function buildFooter() {
            const footer = document.querySelector(".site-footer");
            if (!footer) return;

            gsap.from(footer.querySelectorAll(".footer-inner > *"), {
                y: 36,
                opacity: 0,
                duration: 0.8,
                ease: "power3.out",
                stagger: 0.1,
                scrollTrigger: {
                    trigger: footer,
                    start: "top 92%",
                    once: true,
                },
                onComplete: function () {
                    gsap.set(footer.querySelectorAll(".footer-inner > *"), {
                        clearProps: "transform,opacity",
                    });
                },
            });
        }

        /* ---- Desktop pinned scenes ------------------------------ */

        function buildOriginDesktop() {
            const track = document.getElementById("originTrack");
            if (!track) return;

            const levels = track.querySelector(".origin-levels");
            const cards = gsap.utils.toArray(".level-card, .final-level", levels);
            const fill = track.querySelector(".origin-line-fill");

            if (!levels || !cards.length) return;

            track.dataset.motionPinned = "true";

            const timeline = gsap.timeline({
                defaults: { ease: "power2.out" },
                scrollTrigger: {
                    trigger: track,
                    start: "top top+=104",
                    end: function () {
                        return "+=" + Math.max(2200, window.innerHeight * 0.62 * cards.length);
                    },
                    pin: true,
                    scrub: 0.75,
                    anticipatePin: 1,
                    invalidateOnRefresh: true,
                },
            });

            cards.forEach(function (card, index) {
                timeline.fromTo(card, {
                    autoAlpha: 0,
                    y: 90,
                    x: index % 2 ? 70 : -70,
                    scale: 0.96,
                    rotateY: index % 2 ? -5 : 5,
                    transformPerspective: 1200,
                    transformOrigin: "center center",
                }, {
                    autoAlpha: 1,
                    x: 0,
                    y: 0,
                    scale: 1,
                    rotateY: 0,
                    duration: 0.7,
                }, index * 0.9);

                if (index < cards.length - 1) {
                    timeline.to(card, {
                        autoAlpha: 0,
                        y: -72,
                        scale: 0.98,
                        rotateY: index % 2 ? 4 : -4,
                        duration: 0.42,
                    }, index * 0.9 + 0.72);
                }
            });

            if (fill) {
                timeline.fromTo(fill, {
                    scaleY: 0,
                    transformOrigin: "top center",
                }, {
                    scaleY: 1,
                    duration: cards.length * 0.9,
                    ease: "none",
                }, 0);
            }

            return function () {
                track.removeAttribute("data-motion-pinned");
            };
        }

        function buildArcadeDesktop() {
            const viewport = document.querySelector(".arcade-viewport");
            const track = viewport ? viewport.querySelector(".project-grid") : null;
            if (!viewport || !track) return;

            const cards = gsap.utils.toArray(".project-card", track);
            const rail = viewport.querySelector(".arcade-scrollbar span");

            function distance() {
                return Math.max(0, track.scrollWidth - viewport.clientWidth);
            }

            const horizontal = gsap.to(track, {
                x: function () { return -distance(); },
                ease: "none",
                scrollTrigger: {
                    trigger: viewport,
                    start: "top top+=104",
                    end: function () {
                        return "+=" + Math.max(window.innerHeight, distance() + window.innerHeight * 0.35);
                    },
                    pin: true,
                    scrub: 0.8,
                    anticipatePin: 1,
                    invalidateOnRefresh: true,
                    onUpdate: function (self) {
                        if (rail) rail.style.transform = "scaleX(" + self.progress + ")";
                    },
                },
            });

            cards.forEach(function (card) {
                const image = card.querySelector(".project-media img");
                const title = card.querySelector(".project-body h3");
                const number = card.querySelector(".project-number");
                const details = card.querySelectorAll(
                    ".project-meta, .project-body > p, .project-vitals, .project-actions"
                );

                if (image) {
                    gsap.fromTo(image, {
                        xPercent: -6,
                        scale: 1.09,
                    }, {
                        xPercent: 6,
                        scale: 1.04,
                        ease: "none",
                        scrollTrigger: {
                            trigger: card,
                            containerAnimation: horizontal,
                            start: "left right",
                            end: "right left",
                            scrub: true,
                        },
                    });
                }

                if (number) {
                    gsap.fromTo(number, {
                        xPercent: -22,
                    }, {
                        xPercent: 22,
                        ease: "none",
                        scrollTrigger: {
                            trigger: card,
                            containerAnimation: horizontal,
                            start: "left right",
                            end: "right left",
                            scrub: true,
                        },
                    });
                }

                if (title) {
                    gsap.fromTo(title, {
                        clipPath: "inset(0 0 100% 0)",
                        yPercent: 22,
                    }, {
                        clipPath: "inset(0% 0% 0% 0%)",
                        yPercent: 0,
                        duration: 0.8,
                        ease: "power3.out",
                        scrollTrigger: {
                            trigger: card,
                            containerAnimation: horizontal,
                            start: "left 92%",
                            end: "left 54%",
                            toggleActions: "play none none reverse",
                        },
                    });
                }

                if (details.length) {
                    gsap.from(details, {
                        y: 18,
                        opacity: 0,
                        duration: 0.6,
                        ease: "power2.out",
                        stagger: 0.06,
                        scrollTrigger: {
                            trigger: card,
                            containerAnimation: horizontal,
                            start: "left 88%",
                            end: "left 48%",
                            toggleActions: "play none none reverse",
                        },
                    });
                }
            });

            return function () {
                if (rail) rail.style.transform = "";
            };
        }

        function buildArsenalDesktop() {
            const grid = document.querySelector(".arsenal-grid");
            if (!grid) return;

            const cards = gsap.utils.toArray(".arsenal-card", grid);
            const techs = gsap.utils.toArray(".arsenal-card .tech", grid);

            gsap.from(cards, {
                y: 80,
                opacity: 0,
                rotationX: 8,
                transformPerspective: 1100,
                transformOrigin: "top center",
                duration: 1,
                ease: "power3.out",
                stagger: 0.1,
                scrollTrigger: {
                    trigger: grid,
                    start: "top 88%",
                    once: true,
                },
                onComplete: function () {
                    gsap.set(cards, { clearProps: "transform,opacity" });
                },
            });

            const timeline = gsap.timeline({
                scrollTrigger: {
                    trigger: grid,
                    start: "top top+=110",
                    end: "+=62%",
                    pin: true,
                    scrub: 0.8,
                    anticipatePin: 1,
                    invalidateOnRefresh: true,
                },
            });

            timeline.fromTo(grid, {
                scale: 1,
                y: 0,
            }, {
                scale: 1.022,
                y: -14,
                ease: "none",
                duration: 1,
            }, 0);

            if (techs.length) {
                timeline.fromTo(techs, {
                    opacity: 0.18,
                    y: 10,
                }, {
                    opacity: 1,
                    y: 0,
                    ease: "none",
                    duration: 0.55,
                    stagger: 0.04,
                }, 0.1);
            }

            cards.forEach(function (card, index) {
                const icon = card.querySelector(".arsenal-icon");

                if (icon) {
                    timeline.to(icon, {
                        rotation: index % 2 ? 8 : -8,
                        y: -5,
                        ease: "none",
                        duration: 0.8,
                    }, 0.15);
                }
            });
        }

        /* ---- Touch / small-screen scenes ------------------------ */

        function buildMobile() {
            gsap.utils.toArray(".level-card, .final-level").forEach(function (card, index) {
                gsap.from(card, {
                    x: index % 2 ? 54 : -54,
                    opacity: 0,
                    rotateY: index % 2 ? 4 : -4,
                    transformPerspective: 900,
                    duration: 0.9,
                    ease: "power3.out",
                    scrollTrigger: {
                        trigger: card,
                        start: "top 90%",
                        once: true,
                    },
                    onComplete: function () {
                        gsap.set(card, { clearProps: "transform,opacity" });
                    },
                });
            });

            gsap.utils.toArray(".project-card").forEach(function (card, index) {
                gsap.from(card, {
                    x: index % 2 ? 54 : -54,
                    y: 34,
                    opacity: 0,
                    duration: 0.9,
                    ease: "power3.out",
                    scrollTrigger: {
                        trigger: card,
                        start: "top 90%",
                        once: true,
                    },
                    onComplete: function () {
                        gsap.set(card, { clearProps: "transform,opacity" });
                    },
                });
            });

            gsap.utils.toArray(".arsenal-card").forEach(function (card, index) {
                gsap.from(card, {
                    y: 54,
                    opacity: 0,
                    rotationX: 6,
                    transformPerspective: 900,
                    duration: 0.85,
                    ease: "power3.out",
                    delay: (index % 4) * 0.04,
                    scrollTrigger: {
                        trigger: card,
                        start: "top 90%",
                        once: true,
                    },
                    onComplete: function () {
                        gsap.set(card, { clearProps: "transform,opacity" });
                    },
                });
            });
        }

        /* ---- Lifecycle ------------------------------------------ */

        function scheduleRefresh() {
            if (!state.enabled || state.refreshQueued || !ScrollTrigger) return;

            state.refreshQueued = true;
            window.requestAnimationFrame(function () {
                state.refreshQueued = false;
                ScrollTrigger.refresh();
            });
        }

        function enable() {
            if (state.enabled || !shouldRun()) return;

            state.enabled = true;
            root.classList.add("gsap-motion");
            gsap.registerPlugin(ScrollTrigger);
            revealAll();
            prepareTypography();
            addAuras();

            state.context = gsap.context(function () {
                buildHero();
                buildSectionIntros();
                buildSectionAuras();
                buildCertificates();
                buildProcess();
                buildContact();
                buildFooter();
            }, document.body);

            state.matchMedia = gsap.matchMedia();
            state.matchMedia.add("(min-width: 1025px)", function () {
                const cleanOrigin = buildOriginDesktop();
                const cleanArcade = buildArcadeDesktop();

                buildArsenalDesktop();

                return function () {
                    if (cleanOrigin) cleanOrigin();
                    if (cleanArcade) cleanArcade();
                };
            });
            state.matchMedia.add("(max-width: 1024px)", function () {
                buildMobile();
            });

            scheduleRefresh();
        }

        function disable() {
            if (!state.enabled) return;

            if (state.matchMedia) {
                state.matchMedia.revert();
                state.matchMedia = null;
            }

            if (state.context) {
                state.context.revert();
                state.context = null;
            }

            const track = document.getElementById("originTrack");
            if (track) track.removeAttribute("data-motion-pinned");

            root.classList.remove("gsap-motion");
            state.enabled = false;
            revealAll();
        }

        function sync() {
            if (shouldRun()) enable();
            else disable();
        }

        function refresh() {
            scheduleRefresh();
        }

        window.addEventListener("load", scheduleRefresh, { once: true });
        window.addEventListener("resize", scheduleRefresh, { passive: true });
        window.addEventListener("orientationchange", scheduleRefresh);
        window.addEventListener("youssef:ready", scheduleRefresh);

        document.addEventListener("visibilitychange", function () {
            if (!document.hidden) scheduleRefresh();
        });

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(scheduleRefresh).catch(function () {});
        }

        return {
            sync: sync,
            enable: enable,
            disable: disable,
            refresh: refresh,
            isEnabled: function () { return state.enabled; },
        };
    })();

    /* ============================================================
       INITIALIZATION
       ============================================================ */

    let emailJsInitialized = false;

    function ensureEmailJsInit() {
        if (emailJsInitialized) return true;

        if (window.emailjs && typeof window.emailjs.init === "function") {
            window.emailjs.init("5puN63s5wiSnXbp3p");
            emailJsInitialized = true;
            return true;
        }

        return false;
    }

    function runCoreInit() {
        try {
            ensureEmailJsInit();

            setAccent(currentAccent(), false);
            setMotion(currentMotion(), false);
            setAmbient(currentAmbient(), false);

            World.resize();
            syncWorld();
            updateScrollUI();

            return Promise.resolve({ ok: true, label: "core" });
        } catch (error) {
            if (window.console && console.error) {
                console.error("YOUSSEF.EXE initialization error:", error);
            }

            document.querySelectorAll(".reveal").forEach(function (element) {
                element.classList.add("is-visible");
            });

            return Promise.resolve({ ok: false, label: "core", error: error });
        }
    }

    bootIntro(runCoreInit());

    window.addEventListener("load", function () {
        ensureEmailJsInit();
        updateScrollUI();
    }, { once: true });

    if (prefersReducedMotion.addEventListener) {
        prefersReducedMotion.addEventListener("change", function (event) {
            if (!readStore("youssef-motion") && event.matches) {
                setMotion("reduced", false);
            }
        });
    }
})();
