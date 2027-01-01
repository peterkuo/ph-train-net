import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const calc = createRequire(import.meta.url)('../calc.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('(A) PH region-locked UI supports en with safe fallback and hides #language (R127)', () => {
  assert.deepEqual(Object.keys(messages), ['en']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], field);
  }
  assert.equal(detectLanguage(['tl-PH', 'en-US']), 'en');
  assert.equal(detectLanguage(['zh-TW']), 'en');
  assert.equal(detectLanguage([], 'fil'), 'en');
  const html = read('index.html');
  assert.match(html, /data-region="PH"/);
  assert.doesNotMatch(html.match(/<header\b[\s\S]*?<\/header>/i)?.[0] || '', /id="language"/);
  assert.match(html, /class="lang-row"[^>]*\bhidden\b/);
});

test('PH TRAIN Law + SSS 2025 + PhilHealth 5% + Pag-IBIG PHP 200 calculation accuracy and LAW_META', () => {
  assert.equal(calc.LAW_META.region, 'PH');
  assert.equal(calc.LAW_META.taxYear, '2025-2026');
  assert.ok(calc.LAW_META.effectiveFrom && calc.LAW_META.reviewDue && calc.LAW_META.authority && calc.LAW_META.officialUrl);
  assert.equal(calc.isLawReviewDue(new Date(Date.UTC(2026, 11, 27))), false);
  assert.equal(calc.isLawReviewDue(new Date(Date.UTC(2027, 0, 2))), true);

  // Zero salary boundary
  const zero = calc.evaluatePayroll({ payPeriod: 'monthly', basicInputCents: 0, taxableAllowCents: 0, deMinimisCents: 0 });
  assert.equal(zero.monthly.grossCents, 0);
  assert.equal(zero.monthly.statutoryEeCents, 0);
  assert.equal(zero.monthly.taxCents, 0);
  assert.equal(zero.monthly.netCents, 0);

  // SSS 2025 15% schedule boundaries: floor (<= 5,249.99 -> MSC 5,000) & ceiling (>= 34,750 -> MSC 35,000)
  const sssFloor = calc.calculateSss(500_000);
  assert.equal(sssFloor.mscCents, 500_000);
  assert.equal(sssFloor.eeCents, 25_000);   // PHP 250
  assert.equal(sssFloor.erCents, 51_000);   // PHP 500 + PHP 10 EC

  const sssStep = calc.calculateSss(525_000);
  assert.equal(sssStep.mscCents, 550_000);
  assert.equal(sssStep.eeCents, 27_500);

  const sssCeil = calc.calculateSss(4_500_000); // PHP 45,000
  assert.equal(sssCeil.mscCents, 3_500_000);
  assert.equal(sssCeil.eeRegCents, 100_000); // PHP 1,000
  assert.equal(sssCeil.eeMpfCents, 75_000);  // PHP 750
  assert.equal(sssCeil.eeCents, 175_000);    // PHP 1,750
  assert.equal(sssCeil.erCents, 353_000);    // PHP 2,000 + PHP 1,500 + PHP 30 EC

  // PhilHealth 5% floor (<= 10k) and ceiling (>= 100k)
  const phFloor = calc.calculatePhilHealth(800_000);
  assert.equal(phFloor.eeCents, 25_000);
  assert.equal(phFloor.erCents, 25_000);
  const phMid = calc.calculatePhilHealth(4_500_000);
  assert.equal(phMid.eeCents, 112_500);      // PHP 1,125
  assert.equal(phMid.erCents, 112_500);
  const phCeil = calc.calculatePhilHealth(15_000_000);
  assert.equal(phCeil.eeCents, 250_000);     // PHP 2,500
  assert.equal(phCeil.erCents, 250_000);

  // Pag-IBIG 1% <= 1,500, 2% > 1,500 capped at PHP 10,000 MFS (PHP 200)
  assert.equal(calc.calculatePagIbig(150_000).eeCents, 1_500);
  assert.equal(calc.calculatePagIbig(800_000).eeCents, 16_000);
  assert.equal(calc.calculatePagIbig(4_500_000).eeCents, 20_000);
  assert.equal(calc.calculatePagIbig(4_500_000).erCents, 20_000);

  // Standard PHP 45,000/mo + PHP 2,000 de minimis sample + zero-centavo conservation
  const sample = calc.evaluatePayroll({
    payPeriod: 'monthly',
    basicInputCents: 4_500_000,
    taxableAllowCents: 0,
    deMinimisCents: 200_000,
    isMwe: false,
    auto13th: true
  });
  // Statutory EE = 1750 + 1125 + 200 = 3075 PHP; Taxable = 45000 - 3075 = 41925 PHP
  // Tax = 1875 + 20% * (41925 - 33333) = 1875 + 1718.40 = 3593.40 PHP
  assert.equal(sample.monthly.statutoryEeCents, 307_500);
  assert.equal(sample.monthly.taxableCents, 4_192_500);
  assert.equal(sample.monthly.taxCents, 359_340);
  assert.equal(sample.monthly.netCents, 4_033_160); // 47,000 - 3,075 - 3,593.40
  assert.equal(
    sample.monthly.netCents + sample.monthly.statutoryEeCents + sample.monthly.taxCents,
    sample.monthly.grossCents
  );
  assert.equal(
    sample.semiMonthly.netCents + sample.semiMonthly.statutoryEeCents + sample.semiMonthly.taxCents,
    sample.semiMonthly.grossCents
  );
  assert.equal(
    sample.semiMonthly.basicCents + sample.semiMonthly.taxAllowCents + sample.semiMonthly.deMinimisCents,
    sample.semiMonthly.grossCents
  );

  // MWE tax-exempt & 13th-month PHP 90k exemption
  const mwe = calc.evaluatePayroll({ payPeriod: 'monthly', basicInputCents: 2_500_000, isMwe: true });
  assert.equal(mwe.monthly.taxCents, 0);
  assert.equal(sample.annual.exemptBonusCents, 4_500_000);
  assert.equal(sample.annual.taxableBonusCents, 0);

  // High salary exceeding 90k 13th-month cap
  const exec = calc.evaluatePayroll({ payPeriod: 'monthly', basicInputCents: 12_000_000, auto13th: true });
  assert.equal(exec.annual.exemptBonusCents, 9_000_000);
  assert.equal(exec.annual.taxableBonusCents, 3_000_000);

  // CSV formula injection defense (R190)
  assert.equal(calc.sanitizeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(calc.sanitizeCsvCell('+100'), "'+100");
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  const release = read('version.js').trim().match(/^const RELEASE = '(v(?:\d{3}|[1-9]\d{3,}))';$/)?.[1];
  assert.ok(release, 'Unrecognized version.js');
  assert.ok(html.includes(read('version.js').trim()));
  // Tag-aware HTML attribute check (R136/R147): ignores JS comments, strings, variable names (src) & Blob a.href = url.
  const homeUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/?$/;
  const feedbackUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?/;
  const staticHtml = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, m => m.slice(0, m.indexOf('>') + 1))
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const badRefs = [];
  for (const m of staticHtml.matchAll(/<([a-zA-Z][\w:-]*)\b([^>]*)>/g)) {
    const tag = m[1].toLowerCase();
    for (const am of m[2].matchAll(/\b(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi)) {
      const val = (am[2] ?? am[3] ?? am[4] ?? '').trim();
      if (!val || val.startsWith('#') || val.startsWith('data:') || val.startsWith('blob:')) continue;
      if (tag === 'a' && am[1].toLowerCase() === 'href' && (homeUrlRe.test(val) || feedbackUrlRe.test(val))) continue;
      badRefs.push(`${tag}[${am[1]}=${val}]`);
    }
  }
  assert.deepEqual(badRefs, [], 'Unexpected external/local href or src in offline.html');
  assert.doesNotMatch(staticHtml, /google-site-verification/i);
  assert.doesNotMatch(html, /goatcounter/i);
  assert.match(html, /id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=[^"&]+&amp;lang=en"/);
  const indexHtml = read('index.html');
  const fbVerMatch = /https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"'<>]*?(?:\?|&amp;|&)v=(v\d{3,})/.exec(indexHtml);
  if (fbVerMatch) assert.equal(fbVerMatch[1], release, 'feedback ?v= must match version.js (R142)');
  assert.match(indexHtml, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="moreApps"[\s\S]*?<\/dialog>/);
  assert.doesNotMatch(indexHtml.replace(/<dialog\b[\s\S]*?<\/dialog>/, ''), /id="moreApps"|https:\/\/peterkuo\.github\.io\/webApps\//);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(indexHtml, /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking','latest','updated','updateFailed','checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true,false]) {
    const link = {href:'./offline.html'};
    const urls = [];
    runInNewContext(read('version.js')+'\n'+read('download.js'), {
      document:{getElementById:()=>link,addEventListener(){}},
      installedMode:true, window:{caches:{}}, navigator:{serviceWorker:{ready:Promise.resolve({scope:'https://example.org/app/'})}},
      caches:{match:async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      }},
      URL:{createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; }}
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('only a click checks for updates and work in progress prevents a reload', async () => {
  for (const busy of [false,true]) {
    let checks = 0, reloads = 0;
    const hint = {dataset:{text:"browserUpdates"}};
    const elements = {update:{}, updateStatus:{dataset:{}}, language:{addEventListener(){}},
      trash:{disabled:!busy}, undo:{disabled:true}};
    const document = {documentElement:{lang:'en'}, visibilityState:'visible',
      getElementById:id => elements[id], querySelector:q => q==='[data-text="browserUpdates"]' ? hint : q==='dialog' ? {open:true} : null};
    const active = {postMessage(message,[port]) {
      assert.equal(message,'check-and-update');
      checks++;
      port.postMessage(10);
    }};
    const navigator = {standalone:true,serviceWorker:{controller:active,register:async () => ({}), ready:Promise.resolve({active})}};
    runInNewContext(read('site.js'), {document, navigator, messages, RELEASE:'v009', count:busy ? 1 : 0,
      matchLanguage:() => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location:{protocol:'https:', search:'', reload:() => reloads++}});
    assert.equal(hint.dataset.text,'updates');
    assert.equal(hint.textContent,messages.en.updates);
    assert.equal(checks,0);
    await elements.update.onclick();
    assert.equal(checks,1);
    assert.equal(reloads,busy ? 0 : 1);
    assert.equal(elements.updateStatus.textContent,messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names cover all 18 languages', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.equal(Object.keys(names).length, 18);
  validateDirectoryNames(names, 'ph-train-net');
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/ph-train-net/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/ph-train-net/');
    assert.equal(u.searchParams.get('t'),'ph-train-net');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///ph-train-net/index.html','http://localhost/ph-train-net/',
    'https://example.org/ph-train-net/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page,/src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker,/\.\/history\//);
  assert.doesNotMatch(read('offline.html'),/id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle','pastCurrent','pastHint','openPast','savePast','pastAll',
        'pastLoading','pastEmpty','pastUnavailable']) assert.ok(t[key]?.trim(),key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version,/^v\d{3,}$/);
  for (const {version,date,commit} of rows) {
    assert.match(version,/^v\d{3,}$/);
    assert.ok(!blocked.includes(version),version+' is blocked');
    assert.match(date,/^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit,/^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number>0 && number<previous);
    previous = number;
    const file = version+'.html';
    files.push(file);
    const html = read('history/'+file);
    assert.ok(html.includes("const RELEASE = '"+version+"';"));
    assert.match(html,/Content-Security-Policy.*default-src 'none'/);
    assert.match(html,/MIT License/);
    assert.doesNotMatch(html,/serviceWorker|goatcounter|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/(?:localStorage\.\w+|indexedDB\.open)\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:ph-train-net:"+version+":' + "),file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(),files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html,version,license),/Content-Security-Policy/);
  assert.throws(()=>fixedHTML(html.replace('</body>','<script>fetch(url)</script></body>'),version,license));
  assert.throws(()=>fixedHTML(html,version,''));
  assert.throws(()=>fixedHTML(html.replace('</body>','<script>localStorage.clear()</script></body>'),version,license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    const rel = f.replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('qr.js helper must be called directly instead of QrEncode.encodeQR', () => {
  if (!existsSync('qr.js')) return;
  const targets = ['index.html', ...readdirSync('.').filter(f => f.endsWith('.js') && f !== 'qr.js')];
  for (const file of targets) {
    assert.doesNotMatch(read(file), /\bQrEncode\.encodeQR\b/, file + ' must call QrEncode(url, ...) directly');
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});

test('CalculatorKit migration: LAW-SPEC spot checks, P1-001 negative retraction, clamp-bug fix, and state rollback', () => {
  // 5 independent spot checks from docs/LAW-SPEC.md (RA 10963 2023-2026 annual schedule)
  const lawCases = [
    ['340000', 25_000_000, 0],
    ['490000', 40_000_000, 2_250_000],
    ['690000', 60_000_000, 6_250_000],
    ['1090000', 100_000_000, 15_250_000],
    ['2590000', 250_000_000, 55_250_000],
    ['9090000', 900_000_000, 255_250_000]
  ];
  for (const [bonusAnnualInput, expTaxable, expTax] of lawCases) {
    const r = calc.evaluatePayrollStrict({
      payPeriod: 'monthly',
      basicSalary: '0',
      taxableAllow: '0',
      deMinimis: '0',
      isMwe: false,
      auto13th: false,
      bonusAnnualInput
    });
    assert.equal(r.actionsAllowed, true);
    assert.equal(r.result.annual.taxableCents, expTaxable);
    assert.equal(r.result.annual.taxCents, expTax);
  }

  // PH-TRAIN-NET-P1-001: Negative/blank/invalid inputs must retract cleanly (never list PHP 2,000 de minimis as net!)
  for (const bad of ['-45000', '\u221245000', '', '12abc', '45,00', '45000.123']) {
    const r = calc.evaluatePayrollStrict({
      payPeriod: 'monthly',
      basicSalary: bad,
      taxableAllow: '0',
      deMinimis: '2000',
      isMwe: false,
      auto13th: true,
      bonusAnnualInput: '0'
    });
    assert.equal(r.actionsAllowed, false, `Expected retraction for basicSalary=${JSON.stringify(bad)}`);
    assert.equal(r.result, null);
    assert.equal(r.snapshot, null);
  }

  // Zero basic salary with PHP 2,000 de minimis remains explicitly valid
  const zeroWithDm = calc.evaluatePayrollStrict({
    payPeriod: 'monthly',
    basicSalary: '0',
    taxableAllow: '0',
    deMinimis: '2000',
    isMwe: false,
    auto13th: true,
    bonusAnnualInput: '0'
  });
  assert.equal(zeroWithDm.actionsAllowed, true);
  assert.equal(zeroWithDm.result.monthly.netCents, 200_000);

  // Corrected legacy bug: taxable allowance pushing monthly taxable > PHP 10M must NOT be clamped
  const over10m = calc.evaluatePayrollStrict({
    payPeriod: 'monthly',
    basicSalary: '10000000',
    taxableAllow: '500000',
    deMinimis: '0',
    isMwe: false,
    auto13th: true,
    bonusAnnualInput: '0'
  });
  assert.equal(over10m.actionsAllowed, true);
  assert.equal(over10m.result.monthly.taxableCents, 1_049_555_000);

  // Non-destructive state migration & rollback check on ph-train-net.state.v1
  const legacySaved = {
    payPeriod: 'annual',
    basicInputCents: 54_000_000,
    taxableAllowCents: 100_000,
    deMinimisCents: 200_000,
    isMwe: false,
    auto13th: true,
    bonusAnnualInputCents: 0
  };
  const serializedV1 = JSON.stringify(legacySaved);
  const loadedInNew = JSON.parse(serializedV1);
  const evalNew = calc.evaluatePayrollStrict({
    payPeriod: loadedInNew.payPeriod,
    basicSalary: calc.formatInputPhp(loadedInNew.basicInputCents),
    taxableAllow: calc.formatInputPhp(loadedInNew.taxableAllowCents),
    deMinimis: calc.formatInputPhp(loadedInNew.deMinimisCents),
    isMwe: loadedInNew.isMwe,
    auto13th: loadedInNew.auto13th,
    bonusAnnualInput: calc.formatInputPhp(loadedInNew.bonusAnnualInputCents)
  });
  assert.equal(evalNew.actionsAllowed, true);
  const roundTripped = JSON.parse(JSON.stringify(evalNew.result.config));
  assert.deepEqual(roundTripped, legacySaved);
});
