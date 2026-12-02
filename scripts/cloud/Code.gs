// 시몬·소피아 책 읽기 기록 저장소 (Google Apps Script 웹 앱).
// 읽기 페이지(assets/cloud.js)가 진행 기록, 노트 사진, 녹음, 카드 그림을 이 웹 앱으로 보내면
// 내 드라이브의 "시몬 책장/기록/<아이>/" 아래에 저장해요. 카드 그림은 "시몬 책장/기록/카드/"에 한 번씩만 저장해요.
// 비밀 키(스크립트 속성 KEY)가 맞는 요청만 받아요. 키는 setup()을 한 번 실행하면 만들어지고 로그에 나와요.
// 배포: 웹 앱, 실행 사용자 = 나, 액세스 권한 = 모든 사용자. 소스: scripts/cloud/Code.gs (simon-reading-books).
var ROOT = ['시몬 책장', '기록'];
var KIDS = { simon: 1, sophia: 1 };

function setup() {
  Logger.log('KEY=' + key_());
  Logger.log('folder=' + folder_([]).getUrl());
}

function key_() {
  var p = PropertiesService.getScriptProperties(), k = p.getProperty('KEY');
  if (!k) { k = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); p.setProperty('KEY', k); }
  return k;
}

function folder_(path) {
  var f = DriveApp.getRootFolder();
  ROOT.concat(path).forEach(function (name) {
    var it = f.getFoldersByName(name);
    f = it.hasNext() ? it.next() : f.createFolder(name);
  });
  return f;
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function readJson_(folder, name, dflt) {
  var it = folder.getFilesByName(name);
  if (!it.hasNext()) return dflt;
  try { return JSON.parse(it.next().getBlob().getDataAsString('UTF-8')); } catch (e) { return dflt; }
}
function writeJson_(folder, name, obj) {
  var text = JSON.stringify(obj), it = folder.getFilesByName(name);
  if (it.hasNext()) it.next().setContent(text); else folder.createFile(name, text, 'application/json');
}

// 두 기기의 기록을 합쳐요: 다 읽은 책은 책마다 하나(나중 것이 덮어써요), 카드는 더 많이 가진 쪽 수를 써요.
// 지금 읽는 책(미션)은 더 앞선 기기 것을 써요: 아직 읽는 중인 책 > 이미 책장에 간 책, 그다음 나중에 고른 책, 나중에 바뀐 기록.
function rank_(s, done) {
  if (!s) return [-1, '', 0];
  return [s.pick && !done[s.pick] ? 1 : 0, s.pickedAt || '', s.updatedAt || 0];
}
function ahead_(x, y) { for (var i = 0; i < 3; i++) { if (x[i] > y[i]) return true; if (x[i] < y[i]) return false; } return false; }
function merge_(a, b) {
  a = a || {}; b = b || {};
  var done = {};
  (a.history || []).concat(b.history || []).forEach(function (h) { if (h && h.slug && !h.trial) done[h.slug] = 1; });
  var newer = ahead_(rank_(a, done), rank_(b, done)) ? a : b, older = newer === b ? a : b;
  var out = {};
  Object.keys(older).forEach(function (k) { out[k] = older[k]; });
  Object.keys(newer).forEach(function (k) { out[k] = newer[k]; });
  // 미션 칸은 앞선 기기 것만 써요(뒤처진 기기의 진행이 섞이지 않게).
  ['week', 'pick', 'pickBook', 'pickedAt', 'acts', 'finale', 'photo', 'written', 'talked', 'doneAt', 'next', 'updatedAt'].forEach(function (k) {
    if (newer[k] === undefined) delete out[k]; else out[k] = newer[k];
  });
  var hist = {}, order = [];
  (a.history || []).concat(b.history || []).forEach(function (h) {
    if (!h || !h.slug || h.trial) return;
    if (!hist[h.slug]) { order.push(h.slug); hist[h.slug] = {}; }
    Object.keys(h).forEach(function (k) { if (filled_(h[k]) || hist[h.slug][k] === undefined) hist[h.slug][k] = h[k]; });
  });
  out.history = order.map(function (s) { return hist[s]; });
  var binder = {};
  [a.binder || {}, b.binder || {}].forEach(function (bd) {
    Object.keys(bd).forEach(function (k) { if (!binder[k] || (bd[k].n || 0) > (binder[k].n || 0)) binder[k] = bd[k]; });
  });
  out.binder = binder;
  return out;
}

function filled_(v) { return v != null && !(typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length); }

function handle_(req) {
  var kid0 = req && KIDS[req.kid] ? req.kid : null;
  // 읽기 상태(지금 읽는 책, 책장, 활동 답, 모은 카드)는 키 없이도 읽을 수 있어요. 사진과 녹음은 키가 있어야 해요.
  if (req && req.action === 'status' && kid0) {
    var st = readJson_(folder_([kid0]), 'state.json', null);
    if (st) delete st.up;
    return { ok: true, state: st, cards: readJson_(folder_(['카드']), 'cards.json', {}) };
  }
  if (!req || req.key !== key_()) return { ok: false, error: 'key' };
  var kid = kid0;
  if (!kid) return { ok: false, error: 'kid' };
  var home = folder_([kid]);
  var index = readJson_(home, 'files.json', {});
  if (req.action === 'pull') {
    return { ok: true, state: readJson_(home, 'state.json', null), files: index, cards: readJson_(folder_(['카드']), 'cards.json', {}) };
  }
  if (req.action === 'state') {
    var merged = merge_(readJson_(home, 'state.json', null), req.state);
    writeJson_(home, 'state.json', merged);
    return { ok: true, state: merged };
  }
  if (req.action === 'file') {
    // path: books/<slug>/<name>. Same path again replaces the file.
    if (!/^books\/[a-z0-9-]+\/[a-z0-9:._-]+$/i.test(req.path || '')) return { ok: false, error: 'path' };
    var parts = req.path.split('/'), dir = folder_([kid, 'books', parts[1]]), name = parts[2];
    var blob = Utilities.newBlob(Utilities.base64Decode(req.data), req.mime || 'application/octet-stream', name);
    var old = dir.getFilesByName(name);
    while (old.hasNext()) old.next().setTrashed(true);
    var file = dir.createFile(blob);
    index[req.path] = { id: file.getId(), mime: blob.getContentType(), size: blob.getBytes().length, at: new Date().toISOString() };
    writeJson_(home, 'files.json', index);
    return { ok: true, id: file.getId() };
  }
  if (req.action === 'get') {
    var hit = null;
    Object.keys(index).forEach(function (p) { if (index[p].id === req.id) hit = index[p]; });
    if (!hit) return { ok: false, error: 'not found' };
    var f = DriveApp.getFileById(req.id), b = f.getBlob();
    return { ok: true, mime: hit.mime || b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
  }
  if (req.action === 'cards') {
    // 카드 그림을 받아 드라이브에 한 번씩 저장하고, 누구나 링크로 볼 수 있게 해요(공식 카드 그림이라 비밀이 아니에요).
    var cdir = folder_(['카드']), cards = readJson_(cdir, 'cards.json', {}), saved = 0;
    (req.cards || []).slice(0, 40).forEach(function (c) {
      if (!c || !c.id || !/^https:\/\//.test(c.url || '')) return;
      var k = c.id + (c.big ? '' : ':s');
      if (cards[k]) return;
      try {
        var res = UrlFetchApp.fetch(c.url, { muteHttpExceptions: true, followRedirects: true });
        if (res.getResponseCode() !== 200) return;
        var ext = (c.url.match(/\.(png|jpe?g|webp|avif)(\?|$)/i) || [0, 'png'])[1];
        var file = cdir.createFile(res.getBlob().setName(k.replace(/[^a-z0-9._-]/gi, '_') + '.' + ext));
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        cards[k] = { id: file.getId(), name: c.name || '', src: c.url };
        saved++;
      } catch (e) { /* 다음에 다시 시도해요 */ }
    });
    writeJson_(cdir, 'cards.json', cards);
    return { ok: true, saved: saved, cards: cards };
  }
  return { ok: false, error: 'action' };
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return out_(handle_(JSON.parse(e.postData.contents))); }
  catch (err) { return out_({ ok: false, error: String(err) }); }
  finally { lock.releaseLock(); }
}
function doGet(e) {
  try { return out_(handle_(e.parameter)); } catch (err) { return out_({ ok: false, error: String(err) }); }
}
