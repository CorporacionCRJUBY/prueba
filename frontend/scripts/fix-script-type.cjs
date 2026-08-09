#!/usr/bin/env node
/**
 * Post-build script: extracts the inlined <script type="module" crossorigin>
 * code into a SEPARATE app.js file, then references it with a classic
 * <script src="./app.js"> tag at the end of <body>.
 *
 * Why a separate file instead of inline?
 *  - Inline classic scripts run IMMEDIATELY (not deferred like modules),
 *    which can run before #root exists. A <script src> at the END of body
 *    with defer-like behavior via positioning is cleaner.
 *  - More importantly: embedding 670KB of JS via String.replace('</body>', ...)
 *    caused HTML corruption (duplicated head/body tags). Writing to a
 *    separate file avoids that entirely.
 *  - S3 serves .js files fine — the CORS 403 issue only affects
 *    type="module" scripts, NOT classic <script src> scripts.
 *
 * Key transformations on the extracted JS:
 *  - Shims import.meta.url and import.meta.resolve
 *  - Neutralizes dynamic import() calls (returns empty module)
 */
const fs = require('fs');
const path = require('path');

const distDir = path.resolve(__dirname, '..', 'dist');
const indexFile = path.join(distDir, 'index.html');
const appJsFile = path.join(distDir, 'app.js');

let html = fs.readFileSync(indexFile, 'utf8');

// Pattern: <script type="module" crossorigin>CODE</script>
// Use a non-greedy match. The code is huge so we use [\s\S]*?
const moduleScriptRe = /<script\s+type="module"\s+crossorigin>([\s\S]*?)<\/script>/g;

const matches = [...html.matchAll(moduleScriptRe)];
if (matches.length === 0) {
  console.error('[fix-script-type] No inline module script found. Already converted?');
  process.exit(0);
}

console.log('[fix-script-type] Found', matches.length, 'inline module script(s).');

let extractedCode = '';

// Process each module script — extract the code (combine if multiple)
for (let i = matches.length - 1; i >= 0; i--) {
  const match = matches[i];
  let jsCode = match[1];

  // Shim import.meta.url — replace with document.currentScript.src or location.href
  jsCode = jsCode.split('import.meta.url').join('(document.currentScript&&document.currentScript.src||location.href)');

  // Shim import.meta.resolve
  jsCode = jsCode.split('import.meta.resolve').join('(function(s){try{return new URL(s,location.href).href}catch(e){return s}})');

  // Neutralize dynamic import() calls that try to fetch external ES modules
  // (e.g. React Router lazy loading). These would 403 on S3.
  jsCode = jsCode.replace(/\bimport\(/g, '(function(){return Promise.resolve({default:{}})})(');

  extractedCode = jsCode + '\n' + extractedCode;

  // Remove the original module script from its current location using
  // indexOf/substring (NOT String.replace) to avoid corruption with long strings
  const startIdx = match.index;
  const endIdx = startIdx + match[0].length;
  html = html.substring(0, startIdx) + html.substring(endIdx);
}

// Write the extracted JS to app.js (separate file — classic script, no CORS issue)
fs.writeFileSync(appJsFile, extractedCode, 'utf8');
console.log('[fix-script-type] Wrote app.js:', extractedCode.length, 'bytes');

// Build the error-capture script (small, inline — goes in head)
const errorCapture = [
  '<script>',
  'window.__appErrors=[];',
  'window.addEventListener("error",function(e){',
  '  window.__appErrors.push("ERROR: "+(e.message||e.error)+(e.error&&e.error.stack?"\\n"+e.error.stack:""));',
  '});',
  'window.addEventListener("unhandledrejection",function(e){',
  '  window.__appErrors.push("REJECTION: "+(e.reason&&e.reason.message?e.reason.message:String(e.reason)));',
  '});',
  '</script>',
  '',
].join('\n');

// Insert error capture before </head> using indexOf/substring (safe for any size)
const headCloseIdx = html.indexOf('</head>');
if (headCloseIdx !== -1) {
  html = html.substring(0, headCloseIdx) + errorCapture + '\n  ' + html.substring(headCloseIdx);
}

// Build the main script reference — classic script, external file, at END of body
// Using defer would be ideal but classic scripts don't truly defer; instead we
// place the tag at the very end of body so #root exists when app.js executes.
const mainScriptTag = '<script src="./app.js"></script>\n  ';

// Insert before </body> using indexOf/substring (safe for any size)
const bodyCloseIdx = html.indexOf('</body>');
if (bodyCloseIdx !== -1) {
  html = html.substring(0, bodyCloseIdx) + mainScriptTag + html.substring(bodyCloseIdx);
}

fs.writeFileSync(indexFile, html, 'utf8');
console.log('[fix-script-type] Updated index.html size:', html.length, 'bytes');

// Verification
const verifyHtml = fs.readFileSync(indexFile, 'utf8');
const remaining = (verifyHtml.match(/type="module"/g) || []).length;
const scriptSrcCount = (verifyHtml.match(/<script\s+src="\.\/app\.js">/g) || []).length;
const headCount = (verifyHtml.match(/<head>/g) || []).length;
const headCloseCount = (verifyHtml.match(/<\/head>/g) || []).length;
const bodyCount = (verifyHtml.match(/<body>/g) || []).length;
const bodyCloseCount = (verifyHtml.match(/<\/body>/g) || []).length;
const htmlCount = (verifyHtml.match(/<html/g) || []).length;
const htmlCloseCount = (verifyHtml.match(/<\/html>/g) || []).length;

console.log('[fix-script-type] Verification:');
console.log('  Remaining module scripts:', remaining, '(should be 0)');
console.log('  app.js script tags:', scriptSrcCount, '(should be 1)');
console.log('  <head>:', headCount, '</head>:', headCloseCount, '(should be 1/1)');
console.log('  <body>:', bodyCount, '</body>:', bodyCloseCount, '(should be 1/1)');
console.log('  <html:', htmlCount, '</html>:', htmlCloseCount, '(should be 1/1)');

// Verify app.js exists and is non-empty
const appJsStat = fs.statSync(appJsFile);
console.log('  app.js file size:', appJsStat.size, 'bytes (should be > 600000)');

if (remaining > 0 || scriptSrcCount !== 1 || headCount !== 1 || bodyCount !== 1) {
  console.error('[fix-script-type] VERIFICATION FAILED — HTML may be corrupted!');
  process.exit(1);
}

console.log('[fix-script-type] Done. ✓');
