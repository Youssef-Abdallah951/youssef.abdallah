#!/usr/bin/env node
/**
 * YOUSSEF.EXE — static production verification.
 *
 * No bundler is required: the site is plain HTML/CSS/JS served from /public.
 * This script makes sure everything the page promises (sections, counters,
 * certificate files, project links, contact wiring, local assets) is present
 * and internally consistent before a deploy.
 */

"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const PUBLIC = path.join(ROOT, "public");

const failures = [];
const notes = [];

function fail(message) {
    failures.push(message);
}

function pass(message) {
    notes.push(message);
}

function read(file) {
    return fs.readFileSync(path.join(PUBLIC, file), "utf8");
}

function exists(relative) {
    return fs.existsSync(path.join(PUBLIC, relative));
}

function normalizeRef(ref) {
    return ref.split("#")[0].split("?")[0].replace(/^\.\//, "").replace(/\\/g, "/");
}

function isLocalRef(ref) {
    if (!ref) return false;
    if (/^(?:https?:|mailto:|tel:|data:|javascript:|\/\/|#|%)/i.test(ref)) return false;
    return true;
}

/* ------------------------------------------------------------------ */
/* Required files                                                      */
/* ------------------------------------------------------------------ */

const requiredFiles = [
    "index.html",
    "style.css",
    "script.js",
    "favicon.svg",
    "vendor/gsap.min.js",
    "vendor/ScrollTrigger.min.js",
    "profile.jpg",
    "HTML.pdf",
    "python.pdf",
    "js.pdf",
    "C++.pdf",
    "SIC_certificate.pdf",
    "SSCS.pdf",
    "SBS_Cer.pdf",
    "IBMDesign20260604-31-88naku.pdf",
    "images/IEEE.jfif",
    "projects/convertify.jpg",
    "projects/streetvision.jpg",
    "projects/ecommerce.jpg",
    "projects/gym.jpg",
    "images/thumbs/html.jpg",
    "images/thumbs/ibm.jpg",
    "images/thumbs/python.jpg",
    "images/thumbs/js.jpg",
    "images/thumbs/cpp.jpg",
    "images/thumbs/sic.jpg",
    "images/thumbs/ieee-icsit.jpg",
    "images/thumbs/ieee-sscs.jpg",
    "images/thumbs/sbs.jpg",
];

requiredFiles.forEach(function (file) {
    if (!exists(file)) fail("Missing required file: public/" + file);
});

/* ------------------------------------------------------------------ */
/* HTML                                                                */
/* ------------------------------------------------------------------ */

const html = read("index.html");

const requiredSections = [
    "intro",
    "home",
    "origin",
    "arcade",
    "arsenal",
    "achievements",
    "process",
    "contact",
];

requiredSections.forEach(function (id) {
    if (!new RegExp('id="' + id + '"').test(html)) {
        fail('Missing required section id="' + id + '"');
    }
});

const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), function (match) {
    return match[1];
});
const duplicateIds = ids.filter(function (id, index) {
    return ids.indexOf(id) !== index;
});
if (duplicateIds.length) {
    fail("Duplicate HTML ids: " + Array.from(new Set(duplicateIds)).join(", "));
}

function countMatches(regex) {
    return (html.match(regex) || []).length;
}

const levels = countMatches(/data-level="/g);
const projects = countMatches(/data-project-card="/g);
const certificates = countMatches(/data-cert-index="/g);
const projectTemplates = countMatches(/<template id="details-/g);
const dialogs = countMatches(/<dialog\b/g);
const processSteps = countMatches(/class="process-step\b/g);

if (levels !== 6) fail("Expected 6 origin level cards, found " + levels);
if (projects !== 4) fail("Expected 4 project cards, found " + projects);
if (certificates !== 9) fail("Expected 9 certificate cards, found " + certificates);
if (projectTemplates !== 4) fail("Expected 4 project detail templates, found " + projectTemplates);
if (dialogs !== 2) fail("Expected 2 preview dialogs, found " + dialogs);
if (processSteps !== 7) fail("Expected 7 workflow steps, found " + processSteps);

const arsenalStart = html.indexOf('<section id="arsenal"');
const arsenalEnd = html.indexOf("</section>", arsenalStart);
const arsenalHtml = arsenalStart > -1 && arsenalEnd > -1 ? html.slice(arsenalStart, arsenalEnd) : "";
const technologies = (arsenalHtml.match(/class="tech"/g) || []).length;

if (technologies !== 11) {
    fail("Expected 11 verified arsenal technologies, found " + technologies);
}

if (!/<strong>11<\/strong>\s*<span>CORE TECHNOLOGIES<\/span>/.test(html)) {
    fail("Hero technology counter must match the 11 verified arsenal technologies");
}

/* Local asset references in HTML ---------------------------------- */

const htmlRefs = Array.from(
    html.matchAll(/\s(?:src|href|poster)="([^"]+)"/g),
    function (match) {
        return match[1];
    }
);

const missingRefs = [];

htmlRefs.forEach(function (ref) {
    if (!isLocalRef(ref)) return;
    const clean = normalizeRef(ref);
    if (!clean) return;
    if (!exists(clean)) missingRefs.push(ref);
});

if (missingRefs.length) {
    fail("Broken local HTML references: " + Array.from(new Set(missingRefs)).join(", "));
}

/* Certificate data attributes must resolve too --------------------- */

Array.from(html.matchAll(/data-cert-(?:file|image)="([^"]+)"/g), function (match) {
    return match[1];
}).forEach(function (ref) {
    if (!isLocalRef(ref)) return;
    const clean = normalizeRef(ref);
    if (!exists(clean)) fail("Missing certificate asset: " + ref);
});

/* External links --------------------------------------------------- */

const hrefs = Array.from(html.matchAll(/href="([^"]+)"/g), function (match) {
    return match[1];
});
const insecure = hrefs.filter(function (href) {
    return /^http:\/\//i.test(href);
});
if (insecure.length) {
    fail("Insecure external links: " + Array.from(new Set(insecure)).join(", "));
}

const expectedLinks = [
    "https://convertivy.lovable.app/",
    "https://github.com/Youssef-Abdallah951/convertivy-9379ffa1.git",
    "https://street-vision-ai.vercel.app/",
    "https://github.com/Youssef-Abdallah951/Street-Vision-Ai.git",
    "https://youssef-abdallah951.github.io/e-commerce/",
    "https://github.com/Youssef-Abdallah951/e-commerce.git",
    "https://youssef-abdallah951.github.io/Youssef-abdallah-gym/",
    "https://github.com/Youssef-Abdallah951/Youssef-abdallah-gym.git",
    "https://github.com/Youssef-Abdallah951",
    "https://www.linkedin.com/in/youssef-abdallah-5853b7379",
    "https://wa.me/201202382205",
    "https://www.credly.com/badges/74eead8b-5ef3-4198-84ab-4001d69f0f4f",
];

expectedLinks.forEach(function (link) {
    if (html.indexOf(link) === -1) fail("Missing expected link: " + link);
});

/* Contact + identity ----------------------------------------------- */

["youssefabdallah.701@gmail.com", "yb109324@gmail.com"].forEach(function (mail) {
    if (html.indexOf(mail) === -1) fail("Missing contact email: " + mail);
});

if (html.indexOf("email.min.js") === -1) {
    fail("Missing EmailJS browser script");
}

["vendor/gsap.min.js", "vendor/ScrollTrigger.min.js"].forEach(function (ref) {
    if (html.indexOf(ref) === -1) {
        fail("Missing local motion vendor script: " + ref);
    }
});

if (html.indexOf('<div class="arcade-viewport">') === -1) {
    fail("Missing horizontal arcade viewport wrapper");
}

if (html.indexOf('<div class="arcade-scrollbar"') === -1) {
    fail("Missing arcade scroll progress rail");
}

if (!/PLAYER 1/.test(html) || !/YOUSSEF\.EXE/.test(html)) {
    fail("Missing core intro branding (PLAYER 1 / YOUSSEF.EXE)");
}

if (/lorem ipsum/i.test(html)) {
    fail("Placeholder lorem ipsum found in index.html");
}

/* Meta / deployment basics ---------------------------------------- */

if (!/<meta name="viewport"/.test(html)) fail("Missing viewport meta tag");
if (!/<h1 id="heroTitle"/.test(html) || countMatches(/<h1\b/g) !== 1) {
    fail("The page must contain exactly one visible h1 (#heroTitle)");
}
if (!/<meta name="description"[^>]+content="[^"]+"/.test(html)) fail("Missing meta description");
if (!/property="og:title"/.test(html)) fail("Missing Open Graph title");
if (!/"@type"\s*:\s*"Person"/.test(html)) fail("Missing Person structured data");

/* ------------------------------------------------------------------ */
/* CSS                                                                 */
/* ------------------------------------------------------------------ */

const css = read("style.css");
const strippedCss = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/"(?:[^"\\]|\\.)*"/g, "")
    .replace(/'(?:[^'\\]|\\.)*'/g, "");

const openBraces = (strippedCss.match(/{/g) || []).length;
const closeBraces = (strippedCss.match(/}/g) || []).length;

if (openBraces !== closeBraces) {
    fail("CSS braces are unbalanced (" + openBraces + " open / " + closeBraces + " close)");
}

const cssRefs = Array.from(css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g), function (match) {
    return match[1];
});

cssRefs.forEach(function (ref) {
    if (!isLocalRef(ref)) return;
    if (!exists(normalizeRef(ref))) fail("Broken CSS url(): " + ref);
});

[
    "--accent:",
    "@media",
    "prefers-reduced-motion",
    ".project-card",
    ".cert-card",
    ".origin-track",
    ".process-road",
    ".settings-panel",
    ".motion-aura",
    ".arcade-viewport",
    ".split-line",
    ".gsap-motion",
].forEach(function (token) {
    if (css.indexOf(token) === -1) fail("Missing expected CSS token: " + token);
});

/* ------------------------------------------------------------------ */
/* JavaScript                                                          */
/* ------------------------------------------------------------------ */

const js = read("script.js");

try {
    new vm.Script(js, { filename: "public/script.js" });
} catch (error) {
    fail("JavaScript syntax error: " + error.message);
}

[
    "service_iwrah5p",
    "template_0no30vq",
    "5puN63s5wiSnXbp3p",
    "yb109324@gmail.com",
    "IntersectionObserver",
    "requestAnimationFrame",
    "dataset.certIndex",
    ".project-open",
    "localStorage",
    "prefers-reduced-motion",
    "ScrollTrigger",
    "gsap.context",
    "gsap.matchMedia",
    "buildOriginDesktop",
    "buildArcadeDesktop",
    "buildArsenalDesktop",
].forEach(function (token) {
    if (js.indexOf(token) === -1) fail("Missing expected JS token: " + token);
});

/* ------------------------------------------------------------------ */
/* Config / deploy                                                     */
/* ------------------------------------------------------------------ */

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
if (!pkg.scripts || !pkg.scripts.build) fail("package.json is missing a build script");
if (!pkg.scripts || !pkg.scripts.verify) fail("package.json is missing a verify script");
if (!pkg.dependencies || !pkg.dependencies.gsap) {
    fail("package.json is missing the pinned GSAP dependency");
}

if (!fs.existsSync(path.join(ROOT, "vercel.json"))) {
    fail("Missing vercel.json");
} else {
    const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
    if (vercel.outputDirectory !== "public") {
        fail('vercel.json must set "outputDirectory": "public"');
    }
}

/* ------------------------------------------------------------------ */
/* Report                                                              */
/* ------------------------------------------------------------------ */

if (failures.length) {
    console.error("\nYOUSSEF.EXE verification FAILED\n");
    failures.forEach(function (message) {
        console.error("  x " + message);
    });
    console.error("\n" + failures.length + " problem(s) found.\n");
    process.exit(1);
}

console.log("\nYOUSSEF.EXE static verification passed.\n");
console.log("  sections ....... " + requiredSections.length);
console.log("  origin levels .. " + levels);
console.log("  projects ....... " + projects);
console.log("  certificates ... " + certificates);
console.log("  technologies ... " + technologies);
console.log("  workflow ....... " + processSteps);
console.log("  dialogs ........ " + dialogs);
console.log("  local assets ... " + htmlRefs.filter(isLocalRef).length + " referenced, all present");
console.log("  external links . all https");
console.log("  contact ........ EmailJS + both emails wired");
console.log("\nReady to deploy from /public.\n");
