/* GigLens — interactive opportunity-lens demo. */
import {
  SCENE, STEP_LABELS, SPOTS, HINT, HINT_DONE, THAI_NOTE, SCAN_STAGES
} from './data.js';
import { clearRecords, loadRecords, saveRecords } from './storage.js';

const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const state = {
  scanning: false,
  records: [],
  currentId: null,
  steps: []
};

/* ---------------- storage ---------------- */
function save(){
  saveRecords(state.records);
}

function load(){
  state.records = loadRecords();
}

function current(){
  return state.records.find(r => r.id === state.currentId) || null;
}

function pad(n){ return String(n).padStart(2, '0'); }
function countDone(rec){ return rec.steps.filter(s => s.state === 'done').length; }

function pinState(rec){
  const done = countDone(rec);
  if (!done) return 'new';
  return done === rec.steps.length ? 'done' : 'doing';
}

function statusText(rec){
  const done = countDone(rec);
  if (!done) return 'โอกาสใหม่ · รอจัดการ';
  if (done === rec.steps.length) return 'ส่งมอบแล้ว';
  return 'กำลังทำ · ' + done + '/' + rec.steps.length;
}

/* ---------------- sync feedback ---------------- */
let syncTimer = null;
function sync(msg){
  const dot = $('#liveDot');
  dot.classList.remove('pulse');
  void dot.offsetWidth;
  dot.classList.add('pulse');

  const screen = $('#bigscreen');
  screen.classList.add('flash');
  setTimeout(() => screen.classList.remove('flash'), 500);

  const toast = $('#syncToast');
  toast.textContent = '↻ ' + msg + ' · ' + (9 + Math.floor(Math.random() * 18)) + 'ms';
  toast.classList.add('show');
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => toast.classList.remove('show'), 1600);
}

/* ---------------- steps ---------------- */
function renderSteps(){
  const ol = $('#steps');
  if (!state.steps.length){
    ol.innerHTML = '';
    $('#stepsMeta').textContent = '0 / 0';
    return;
  }

  ol.innerHTML = state.steps.map((s, i) => {
    const done = s.state === 'done';
    const doing = s.state === 'doing';
    const right = done
      ? '<span class="step-tag">เสร็จแล้ว</span>'
      : doing
        ? '<button class="step-btn" data-i="' + i + '">เสร็จ</button>'
        : '<span class="step-tag dim">ยังไม่เริ่ม</span>';
    return '<li class="step ' + s.state + '">'
      + '<span class="step-dot">' + (done ? '✓' : (i + 1)) + '</span>'
      + '<span class="step-label">' + s.label + '</span>'
      + right
      + '</li>';
  }).join('');

  ol.querySelectorAll('.step-btn').forEach(b => {
    b.onclick = () => completeStep(Number(b.dataset.i));
  });

  const doneCount = state.steps.filter(s => s.state === 'done').length;
  $('#stepsMeta').textContent = doneCount + ' / ' + state.steps.length;
}

function updateActionUI(){
  const rec = current();
  const btn = $('#execBtn');
  const prog = $('#phoneProgress');

  if (!rec){
    btn.disabled = true;
    btn.textContent = 'เริ่มทำเลย';
    prog.hidden = true;
    $('#stepsWrap').hidden = true;
    return;
  }

  const steps = rec.steps;
  const done = countDone(rec);
  const started = steps.some(s => s.state !== 'todo');

  prog.hidden = !started;
  if (started) prog.textContent = 'ดำเนินการ ' + done + ' / ' + steps.length;
  $('#stepsWrap').hidden = !started;

  if (done === steps.length){
    btn.disabled = true;
    btn.textContent = 'เสร็จทั้งหมด ✓';
    $('#stepsHint').textContent = HINT_DONE;
  } else if (started){
    btn.disabled = true;
    btn.textContent = 'กำลังทำ…';
    $('#stepsHint').textContent = HINT;
  } else {
    btn.disabled = false;
    btn.textContent = 'เริ่มทำเลย';
    $('#stepsHint').textContent = HINT;
  }
}

/* ---------------- board / phone ---------------- */
function renderBoard(rec){
  $('#boardEmpty').hidden = true;
  $('#boardContent').hidden = false;
  $('#boardContent').classList.add('reveal');

  $('#cardName').textContent = rec.name;
  $('#cardMeta').textContent = rec.meta;
  $('#stamp').textContent = rec.time;
  $('#oppId').textContent = '#' + rec.id;

  $('#issues').innerHTML = rec.issues.map((txt, i) =>
    '<span class="chip' + (i < 2 ? ' warn' : '') + '">' + txt + '</span>'
  ).join('');

  $('#priceNum').innerHTML = rec.price + ' <small>/ งาน</small>';
  $('#jobTags').innerHTML = rec.tags.map(t => '<span class="dot"></span>' + t).join('');
  $('#pitchText').textContent = rec.pitch;

  state.steps = rec.steps;
  renderSteps();
  updateActionUI();
}

function renderPhone(rec){
  $('#sheetJob').textContent = rec.job;
  $('#sheetPrice').innerHTML = rec.price + ' <span class="src">EXA</span>';
  $('#sheetPill').textContent = rec.issues.length + ' จุดปัญหา';
  $('#sheet').classList.add('up');
  $('#shutter').classList.add('gone');
  document.querySelectorAll('.box').forEach(b => b.classList.add('show'));
}

function showEmptyBoard(){
  $('#boardEmpty').hidden = false;
  $('#boardContent').hidden = true;
}

/* ---------------- map ---------------- */
function renderPins(){
  const wrap = $('#pins');
  wrap.innerHTML = state.records.map(rec => {
    const st = pinState(rec);
    return '<div class="pin' + (rec.id === state.currentId ? ' active' : '') + '"'
      + ' data-id="' + rec.id + '" data-state="' + st + '"'
      + ' style="left:' + rec.x + '%;top:' + rec.y + '%">'
      + '<div class="pin-label"><b>โอกาส #' + rec.id + '</b><span>' + statusText(rec) + '</span></div>'
      + '<div class="pin-ring"></div><div class="pin-dot"></div>'
      + '</div>';
  }).join('');

  wrap.querySelectorAll('.pin').forEach(p => {
    p.addEventListener('click', () => selectRecord(p.dataset.id));
  });

  $('#mapEmpty').classList.toggle('gone', state.records.length > 0);
}

/* ---------------- history ---------------- */
const THUMB = '<span class="hthumb"><svg viewBox="0 0 40 40">'
  + '<rect width="40" height="40" fill="#3c3a35"/>'
  + '<rect x="6" y="8" width="28" height="24" fill="#e9e1cf"/>'
  + '<rect x="10" y="14" width="20" height="2" fill="#5b5346"/>'
  + '<rect x="10" y="19" width="14" height="1.6" fill="#5b5346"/>'
  + '<rect x="10" y="23" width="17" height="1.6" fill="#5b5346"/>'
  + '</svg></span>';

function renderHistory(){
  const list = $('#historyList');
  list.innerHTML = state.records.slice().reverse().map(rec => {
    const st = pinState(rec);
    return '<button class="hitem' + (rec.id === state.currentId ? ' active' : '') + '" data-id="' + rec.id + '">'
      + THUMB
      + '<span class="hmain">'
      + '<span class="hline1">' + rec.name + '<i>#' + rec.id + '</i></span>'
      + '<span class="hline2">' + rec.job + ' · ' + rec.price + '</span>'
      + '<span class="hline3">' + rec.time + ' · ' + rec.issues.length + ' จุดปัญหา</span>'
      + '</span>'
      + '<span class="hstatus" data-s="' + st + '">' + statusText(rec) + '</span>'
      + '</button>';
  }).join('');

  list.querySelectorAll('.hitem').forEach(b => {
    b.addEventListener('click', () => {
      selectRecord(b.dataset.id);
      closeHistory();
    });
  });

  $('#historyEmpty').hidden = state.records.length > 0;
  $('#historyCount').textContent = state.records.length;
  $('#historyBtn').classList.toggle('has', state.records.length > 0);
}

function openHistory(){
  renderHistory();
  $('#historyPanel').classList.add('up');
}
function closeHistory(){
  $('#historyPanel').classList.remove('up');
}

/* ---------------- selection ---------------- */
function selectRecord(id){
  const rec = state.records.find(r => r.id === id);
  if (!rec) return;
  state.currentId = id;
  renderBoard(rec);
  renderPhone(rec);
  renderPins();
  renderHistory();
}

/* ---------------- scan ---------------- */
function clearPhone(){
  $('#sheet').classList.remove('up');
  $('#shutter').classList.remove('gone');
  document.querySelectorAll('.box').forEach(b => b.classList.remove('show'));
  $('#voiceNote').hidden = true;
  $('#wave').classList.remove('on');
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

function createRecord(){
  const n = state.records.length;
  const now = new Date();
  const spot = SPOTS[n % SPOTS.length];
  const rec = {
    id: 'A' + (17 + n),
    ts: now.getTime(),
    time: pad(now.getHours()) + ':' + pad(now.getMinutes()),
    name: SCENE.name,
    meta: SCENE.meta,
    job: SCENE.job,
    price: SCENE.price,
    issues: SCENE.issues.slice(),
    tags: SCENE.tags.slice(),
    pitch: SCENE.pitch,
    steps: STEP_LABELS.map(label => ({ label: label, state: 'todo' })),
    x: spot[0],
    y: spot[1]
  };
  state.records.push(rec);
  save();
  return rec;
}

async function scan(){
  if (state.scanning) return;
  state.scanning = true;
  clearPhone();

  const vf = $('#viewfinder');
  const statusEl = $('#scanStatus');
  vf.classList.add('scanning');
  statusEl.hidden = false;

  for (const txt of SCAN_STAGES){
    statusEl.textContent = txt;
    await wait(420);
  }

  vf.classList.remove('scanning');
  statusEl.hidden = true;

  for (const b of document.querySelectorAll('.box')){
    b.classList.add('show');
    await wait(210);
  }

  const rec = createRecord();
  state.currentId = rec.id;
  state.scanning = false;

  renderBoard(rec);
  renderPhone(rec);
  renderPins();
  renderHistory();

  sync('โอกาสใหม่ #' + rec.id + ' บันทึกแล้ว');
}

/* ---------------- execute ---------------- */
function execute(){
  const rec = current();
  if (!rec) return;
  if (rec.steps.some(s => s.state !== 'todo')) return;

  rec.steps[0].state = 'doing';
  state.steps = rec.steps;

  save();
  updateActionUI();
  renderSteps();
  renderPins();
  renderHistory();

  sync('สถานะการทำถูกซิงก์ · 4 ขั้นตอน');
}

function completeStep(i){
  const rec = current();
  if (!rec) return;

  const s = rec.steps[i];
  if (!s || s.state !== 'doing') return;

  s.state = 'done';
  const next = rec.steps.find(x => x.state === 'todo');
  if (next) next.state = 'doing';

  save();
  updateActionUI();
  renderSteps();
  renderPins();
  renderHistory();
  sync('ขั้นตอน ' + (i + 1) + ' เสร็จแล้ว');

  if (!next){
    setTimeout(() => sync('โอกาส #' + rec.id + ' ส่งมอบแล้ว'), 500);
  }
}

/* ---------------- voice ---------------- */

function speak(){
  const note = $('#voiceNote');
  const wave = $('#wave');
  note.hidden = false;

  if (!('speechSynthesis' in window)){
    wave.classList.add('on');
    setTimeout(() => wave.classList.remove('on'), 1400);
    sync('เบราว์เซอร์ไม่รองรับเสียง · แสดงคำบรรยายแทน');
    return;
  }

  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(THAI_NOTE);
  u.lang = 'th-TH';
  u.rate = 0.92;
  u.pitch = 1.02;

  const voices = window.speechSynthesis.getVoices() || [];
  const th = voices.find(v => (v.lang || '').toLowerCase().indexOf('th') === 0);
  if (th) u.voice = th;

  u.onstart = () => wave.classList.add('on');
  u.onend = () => wave.classList.remove('on');
  u.onerror = () => wave.classList.remove('on');

  wave.classList.add('on');
  window.speechSynthesis.speak(u);
  sync(th ? 'ElevenLabs · ฟังเสียงไทย' : 'ไม่พบชุดเสียงไทย · ใช้เสียงเริ่มต้น');
}

/* ---------------- citations ---------------- */
function toggleCites(){
  const c = $('#cites');
  c.classList.toggle('open');
  $('#citeToggle').textContent = c.classList.contains('open') ? 'ย่อแหล่งอ้างอิง ▴' : 'แหล่งอ้างอิง 3 แหล่ง ▾';
}

/* ---------------- wire up ---------------- */
$('#shutterBtn').addEventListener('click', scan);
$('#rescanBtn').addEventListener('click', scan);
$('#execBtn').addEventListener('click', execute);
$('#voiceBtn').addEventListener('click', speak);
$('#citeToggle').addEventListener('click', toggleCites);
$('#laterBtn').addEventListener('click', () => $('#mexty').classList.add('up'));
$('#mextyClose').addEventListener('click', () => $('#mexty').classList.remove('up'));

$('#historyBtn').addEventListener('click', openHistory);
$('#historyClose').addEventListener('click', closeHistory);

$('#resetBtn').addEventListener('click', () => location.reload());

let clearArm = false;
let clearTimer = null;
$('#historyClear').addEventListener('click', () => {
  const btn = $('#historyClear');
  if (!state.records.length){ return; }

  if (!clearArm){
    clearArm = true;
    btn.textContent = 'กดอีกครั้งเพื่อยืนยัน';
    clearTimer = setTimeout(() => {
      clearArm = false;
      btn.textContent = 'ล้างทั้งหมด';
    }, 2600);
    return;
  }

  clearTimeout(clearTimer);
  clearArm = false;
  btn.textContent = 'ล้างทั้งหมด';

  state.records = [];
  state.currentId = null;
  state.steps = [];

  clearRecords();
  renderPins();
  renderHistory();
  showEmptyBoard();
  clearPhone();
  closeHistory();
});

$('#autoBtn').addEventListener('click', async () => {
  const btn = $('#autoBtn');
  if (btn.disabled) return;
  btn.disabled = true;
  btn.textContent = 'กำลังสาธิต…';

  if (!current()) await scan();
  await wait(500);

  const rec = current();
  if (!rec){
    btn.disabled = false;
    btn.textContent = '▶ สาธิตอัตโนมัติ';
    return;
  }

  if (!rec.steps.some(s => s.state !== 'todo')) execute();

  for (let i = 0; i < rec.steps.length; i++){
    await wait(1250);
    if (state.currentId !== rec.id) break;
    if (rec.steps[i].state === 'doing') completeStep(i);
  }
  btn.textContent = '✓ เสร็จ';
});

// preload voices (some browsers populate async)
if ('speechSynthesis' in window){
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}

const params = new URLSearchParams(location.search);
if (params.get('demo') === '1' || params.get('demo') === 'auto'){
  setTimeout(() => { $('#autoBtn').click(); }, 350);
}

load();
renderPins();
renderHistory();
renderSteps();
updateActionUI();
