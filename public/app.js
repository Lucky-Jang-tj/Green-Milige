'use strict';
// 메롱 그린마일리지 - 프런트엔드 (CSP 때문에 인라인 핸들러/스타일 사용 안 함)
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = $('#app');
let me = null;
let categories = [];

async function api(method, path, body) {
  const r = await fetch('/api/' + path, {
    method, credentials: 'same-origin',
    headers: body !== undefined ? { 'content-type': 'application/json' } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.error || '오류가 발생했습니다.'); e.status = r.status; throw e; }
  return d;
}
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}
const fmt = (iso) => new Date(iso).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', year: '2-digit', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const sgn = (n) => (n > 0 ? '+' + n : String(n));
const cls = (n) => (n >= 0 ? 'pos' : 'neg');
const stuLabel = (s) => `${s.grade}학년 ${s.class_no}반 ${s.number}번`;
const errBox = (el, e) => { el.textContent = e.message; };

function setWho() {
  const w = $('#who');
  if (!me) { w.innerHTML = ''; return; }
  const role = { admin: '관리자', teacher: '교사', student: '학생' }[me.role];
  w.innerHTML = `<span>${esc(me.name)} (${role})</span><button class="small sub" id="logout">로그아웃</button>`;
  $('#logout').onclick = async () => { await api('POST', 'logout', {}).catch(() => {}); me = null; boot(); };
}

// ---------- 시작 ----------
async function boot() {
  try { me = (await api('GET', 'me')).user; } catch { me = null; }
  setWho();
  if (!me) return loginView();
  if (me.must_change) return changePwView(true);
  if (me.role === 'student') return studentView();
  return staffView('give');
}

// ---------- 로그인 ----------
async function loginView() {
  const st = await api('GET', 'status').catch(() => ({}));
  app.innerHTML = `
    <div class="hero"><img src="/img/banner.svg" alt="메롱 그린마일리지 소개 배너"></div>
    <div class="card">
      <h2>로그인</h2>
      <form id="f">
        <label>학번 (교사·관리자는 아이디)</label>
        <input id="lid" autocomplete="username" inputmode="text" required>
        <label>비밀번호</label>
        <input id="pw" type="password" autocomplete="current-password" required>
        <div class="hint">학생은 처음에 학번과 생년월일 8자리(예: 20080315)로 로그인한 뒤 비밀번호를 새로 정합니다.</div>
        <div class="err" id="err"></div>
        <button class="block">로그인</button>
      </form>
      ${st.needs_setup ? '<p class="hint"><a href="#" id="setup">최초 관리자 설정</a></p>' : ''}
    </div>`;
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    try { await api('POST', 'login', { login_id: $('#lid').value, password: $('#pw').value }); boot(); }
    catch (er) { errBox($('#err'), er); }
  };
  if (st.needs_setup) $('#setup').onclick = (e) => { e.preventDefault(); setupView(); };
}
function setupView() {
  app.innerHTML = `<div class="card"><h2>최초 관리자 설정</h2>
    <form id="f">
      <label>설정 키 (Cloudflare에 등록한 SETUP_KEY)</label><input id="k" type="password" required>
      <label>관리자 아이디</label><input id="i" required>
      <label>관리자 이름</label><input id="n" required>
      <label>비밀번호 (8자 이상)</label><input id="p" type="password" minlength="8" required>
      <div class="err" id="err"></div>
      <button>관리자 만들기</button>
    </form></div>`;
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api('POST', 'setup', { setup_key: $('#k').value, login_id: $('#i').value, name: $('#n').value, password: $('#p').value });
      toast('관리자가 만들어졌습니다. 로그인하세요.'); loginView();
    } catch (er) { errBox($('#err'), er); }
  };
}

// ---------- 비밀번호 변경 ----------
function changePwView(forced) {
  app.innerHTML = `<div class="card"><h2>${forced ? '처음 로그인: 비밀번호를 새로 정하세요' : '비밀번호 변경'}</h2>
    <form id="f">
      <label>현재 비밀번호${forced ? ' (초기 비밀번호)' : ''}</label><input id="o" type="password" required autocomplete="current-password">
      <label>새 비밀번호 (8자 이상)</label><input id="n1" type="password" minlength="8" required autocomplete="new-password">
      <label>새 비밀번호 확인</label><input id="n2" type="password" minlength="8" required autocomplete="new-password">
      <div class="err" id="err"></div>
      <button>변경</button>
    </form></div>`;
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    if ($('#n1').value !== $('#n2').value) return errBox($('#err'), new Error('새 비밀번호가 서로 다릅니다.'));
    try { await api('POST', 'change-password', { old_password: $('#o').value, new_password: $('#n1').value }); toast('비밀번호가 변경되었습니다.'); boot(); }
    catch (er) { errBox($('#err'), er); }
  };
}

// ---------- 학생 ----------
async function studentView() {
  const d = await api('GET', 'my/records');
  app.innerHTML = `
    <div class="card total"><div class="mut">${esc(me.name)} · ${stuLabel(me)}</div>
      <div class="n ${cls(d.total)}">${sgn(d.total)}점</div>
      <div class="sum"><div class="a">상점 ${sgn(d.reward)}</div><div class="b">벌점 ${d.penalty}</div></div></div>
    <div class="card"><h2>내 상벌점 기록</h2>
      ${d.records.length ? `<ul class="list">${d.records.map((r) => `
        <li><div class="grow"><b>${esc(r.category_name)}</b><div class="mut">${fmt(r.created_at)}</div>${r.memo ? `<div>${esc(r.memo)}</div>` : ''}</div>
        <div class="pts ${cls(r.points)}">${sgn(r.points)}</div></li>`).join('')}</ul>` : '<p class="mut">아직 기록이 없습니다.</p>'}
    </div>
    <p><button class="sub small" id="cpw">비밀번호 변경</button></p>`;
  $('#cpw').onclick = () => changePwView(false);
}

// ---------- 교사/관리자 ----------
function staffView(tab) {
  const tabs = me.role === 'admin'
    ? `<div class="tabs"><button data-t="give" class="${tab === 'give' ? 'on' : ''}">상벌점 부여</button><button data-t="admin" class="${tab === 'admin' ? 'on' : ''}">관리</button></div>` : '';
  app.innerHTML = `${tabs}<div id="pane"></div><p><button class="sub small" id="cpw">비밀번호 변경</button></p>`;
  $$('.tabs button').forEach((b) => (b.onclick = () => staffView(b.dataset.t)));
  $('#cpw').onclick = () => changePwView(false);
  if (tab === 'give') giveView(); else adminView();
}

async function giveView() {
  if (!categories.length) categories = (await api('GET', 'categories')).categories;
  $('#pane').innerHTML = `
    <div class="card"><h2>학생 검색</h2>
      <input id="q" placeholder="학번 또는 이름" autocomplete="off">
      <ul class="list" id="res"></ul></div>
    <div id="detail"></div>`;
  let timer;
  $('#q').oninput = () => { clearTimeout(timer); timer = setTimeout(search, 250); };
  async function search() {
    const q = $('#q').value.trim();
    if (!q) { $('#res').innerHTML = ''; return; }
    const { students } = await api('GET', 'students?q=' + encodeURIComponent(q));
    $('#res').innerHTML = students.length ? students.map((s) => `
      <li class="st" data-id="${s.id}"><div class="grow"><b>${esc(s.name)}</b> <span class="mut">${esc(s.login_id)} · ${stuLabel(s)}</span></div>
      <div class="pts ${cls(s.total)}">${sgn(s.total)}</div></li>`).join('') : '<li class="mut">검색 결과가 없습니다.</li>';
    $$('#res .st').forEach((li) => (li.onclick = () => openStudent(li.dataset.id)));
  }
}

async function openStudent(id) {
  const d = await api('GET', `students/${id}/records`);
  const s = d.student;
  let type = 'reward', catId = null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  $('#detail').innerHTML = `
    <div class="card"><h2>${esc(s.name)} <span class="mut">${esc(s.login_id)} · ${stuLabel(s)}</span></h2>
      <div class="total"><div class="n ${cls(d.total)}">${sgn(d.total)}점</div></div>
      <div class="seg"><button data-type="reward" class="reward on">상점</button><button data-type="penalty" class="penalty">벌점</button></div>
      <div class="chips" id="chips"></div>
      <div class="row"><div><label>점수</label><input id="pts" type="number" min="1" max="100" value="1" inputmode="numeric"></div></div>
      <label>사유 (서술)</label>
      <textarea id="memo" maxlength="500" placeholder="구체적인 사유를 적어 주세요."></textarea>
      <div class="row">${SR ? '<button class="sub mic" id="mic" type="button">음성 입력</button>' : ''}<span class="hint">${SR ? '' : '키보드의 마이크 버튼으로 음성 입력할 수 있습니다.'}</span></div>
      <div class="err" id="err"></div>
      <button id="give">부여하기</button>
    </div>
    <div class="card"><h2>부여 기록 (부여한 교사 포함)</h2>
      ${d.records.length ? `<ul class="list">${d.records.map((r) => `
        <li><div class="grow"><b>${esc(r.category_name)}</b> <span class="mut">${esc(r.giver_name)} · ${fmt(r.created_at)}</span>
        ${r.memo ? `<div>${esc(r.memo)}</div>` : ''}</div>
        <div class="pts ${cls(r.points)}">${sgn(r.points)}</div>
        ${me.role === 'admin' || r.giver_id === me.id ? `<button class="small danger" data-del="${r.id}">취소</button>` : ''}</li>`).join('')}</ul>` : '<p class="mut">기록이 없습니다.</p>'}
    </div>`;
  const drawChips = () => {
    $('#chips').innerHTML = categories.filter((c) => c.type === type).map((c) =>
      `<button class="chip ${type === 'penalty' ? 'pen' : ''} ${c.id === catId ? 'on' : ''}" data-c="${c.id}" type="button">${esc(c.name)} ${c.points}</button>`).join('');
    $$('#chips .chip').forEach((b) => (b.onclick = () => {
      catId = catId === +b.dataset.c ? null : +b.dataset.c;
      const c = categories.find((x) => x.id === catId); if (c) $('#pts').value = c.points;
      drawChips();
    }));
  };
  drawChips();
  $$('.seg button').forEach((b) => (b.onclick = () => {
    type = b.dataset.type; catId = null;
    $$('.seg button').forEach((x) => x.classList.toggle('on', x === b)); drawChips();
  }));
  if (SR) {
    let rec = null;
    $('#mic').onclick = () => {
      if (rec) { rec.stop(); return; }
      rec = new SR(); rec.lang = 'ko-KR'; rec.interimResults = false;
      $('#mic').classList.add('rec'); $('#mic').textContent = '듣는 중… (누르면 종료)';
      rec.onresult = (e) => { const t = [...e.results].map((r) => r[0].transcript).join(' '); const m = $('#memo'); m.value = (m.value ? m.value + ' ' : '') + t; };
      rec.onend = () => { rec = null; $('#mic').classList.remove('rec'); $('#mic').textContent = '음성 입력'; };
      rec.onerror = () => {};
      rec.start();
    };
  }
  $('#give').onclick = async () => {
    try {
      await api('POST', 'records', { student_id: s.id, category_id: catId, type, points: Number($('#pts').value), memo: $('#memo').value });
      toast('부여되었습니다.'); openStudent(id);
    } catch (e) { errBox($('#err'), e); }
  };
  $$('[data-del]').forEach((b) => (b.onclick = async () => {
    if (!confirm('이 기록을 취소하시겠습니까?')) return;
    try { await api('DELETE', 'records/' + b.dataset.del); toast('취소되었습니다.'); openStudent(id); } catch (e) { toast(e.message); }
  }));
  $('#detail').scrollIntoView({ behavior: 'smooth' });
}

// ---------- 관리자 ----------
async function adminView() {
  const [stats, teachers, cats, recs] = await Promise.all([
    api('GET', 'admin/stats'), api('GET', 'admin/teachers'), api('GET', 'admin/categories'), api('GET', 'admin/records')]);
  $('#pane').innerHTML = `
    <div class="card"><h2>현황</h2><p>학생 ${stats.students}명 · 교사 ${stats.teachers}명 · 상벌점 기록 ${stats.records}건</p></div>

    <div class="card"><h2>학생 등록 / 수정</h2>
      <p class="hint">한 줄에 한 명: <b>학번,이름,생년월일8자리</b> (예: 10101,홍길동,20080315). 엑셀에서 복사해 붙여넣어도 됩니다. 학번 5자리 = 학년1+반2+번호2.</p>
      <textarea id="csv" placeholder="10101,홍길동,20080315"></textarea>
      <div class="row"><input type="file" id="file" accept=".csv,.txt"><label class="mut row"><input type="checkbox" id="rstpw"> 기존 학생 비밀번호도 초기화</label></div>
      <div class="err" id="imperr"></div>
      <button id="import">등록</button></div>

    <div class="card"><h2>교사 계정</h2>
      <ul class="list">${teachers.teachers.map((t) => `
        <li><div class="grow"><b>${esc(t.name)}</b> <span class="mut">${esc(t.login_id)} · ${t.role === 'admin' ? '관리자' : '교사'}${t.active ? '' : ' · 비활성'}</span></div>
        <button class="small sub" data-rp="${t.id}">비번 초기화</button>
        ${t.role === 'admin' ? '' : `<button class="small sub" data-act="${t.id}" data-to="${t.active ? 0 : 1}">${t.active ? '비활성화' : '활성화'}</button>`}</li>`).join('')}</ul>
      <details><summary>교사 추가</summary>
        <label>아이디</label><input id="tid"><label>이름</label><input id="tname"><label>임시 비밀번호 (8자 이상, 첫 로그인 시 변경)</label><input id="tpw">
        <div class="err" id="terr"></div><button id="addt">추가</button></details></div>

    <div class="card"><h2>상벌점 항목</h2>
      <ul class="list">${cats.categories.map((c) => `
        <li><div class="grow ${c.active ? '' : 'mut'}"><b>${c.type === 'reward' ? '상점' : '벌점'}</b> ${esc(c.name)} · ${c.points}점${c.active ? '' : ' (사용 안 함)'}</div>
        <button class="small sub" data-ce="${c.id}">수정</button>
        <button class="small sub" data-ct="${c.id}">${c.active ? '숨김' : '사용'}</button></li>`).join('')}</ul>
      <details><summary>항목 추가</summary>
        <label>구분</label><select id="ctype"><option value="reward">상점</option><option value="penalty">벌점</option></select>
        <label>항목명</label><input id="cname"><label>기본 점수</label><input id="cpts" type="number" min="1" max="100" value="1">
        <div class="err" id="cerr"></div><button id="addc">추가</button></details></div>

    <div class="card"><h2>최근 부여 기록 (100건)</h2>
      <ul class="list">${recs.records.map((r) => `<li><div class="grow"><b>${esc(r.student_name)}</b> <span class="mut">${esc(r.student_no)} · ${esc(r.category_name)} · 교사 ${esc(r.giver_name)} · ${fmt(r.created_at)}</span>
        ${r.memo ? `<div>${esc(r.memo)}</div>` : ''}</div><div class="pts ${cls(r.points)}">${sgn(r.points)}</div></li>`).join('') || '<li class="mut">기록이 없습니다.</li>'}</ul></div>

    <div class="card"><h2>초기화 (되돌릴 수 없음)</h2>
      <select id="scope"><option value="records">모든 상벌점 기록만 삭제</option><option value="students">학생 계정과 기록 모두 삭제 (새 학년도 시작)</option></select>
      <label>관리자 비밀번호</label><input id="rpw" type="password">
      <label>확인 문구: 초기화 라고 입력</label><input id="rconf">
      <div class="err" id="rerr"></div><button class="danger" id="reset">초기화 실행</button></div>`;

  $('#file').onchange = async (e) => { const f = e.target.files[0]; if (f) $('#csv').value = await f.text(); };
  $('#import').onclick = async () => {
    const rows = $('#csv').value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
      const p = l.split(/[,\t]/).map((x) => x.trim()); return { student_no: p[0], name: p[1], birth: p[2] };
    });
    let ok = 0; const errors = [];
    try {
      for (let i = 0; i < rows.length; i += 100) {
        const r = await api('POST', 'admin/students/import', { rows: rows.slice(i, i + 100), reset_password: $('#rstpw').checked });
        ok += r.ok; errors.push(...r.errors.map((m) => m.replace(/^\d+/, (n) => +n + i)));
      }
      $('#imperr').textContent = errors.join(' / '); toast(`${ok}명 등록 완료`); if (!errors.length) adminView();
    } catch (e) { errBox($('#imperr'), e); }
  };
  $$('[data-rp]').forEach((b) => (b.onclick = async () => {
    const pw = prompt('새 임시 비밀번호 (8자 이상)'); if (!pw) return;
    try { await api('POST', `admin/users/${b.dataset.rp}/reset-password`, { password: pw }); toast('초기화되었습니다.'); } catch (e) { toast(e.message); }
  }));
  $$('[data-act]').forEach((b) => (b.onclick = async () => {
    try { await api('POST', `admin/users/${b.dataset.act}/active`, { active: b.dataset.to === '1' }); adminView(); } catch (e) { toast(e.message); }
  }));
  $('#addt').onclick = async () => {
    try { await api('POST', 'admin/teachers', { login_id: $('#tid').value, name: $('#tname').value, password: $('#tpw').value }); toast('추가되었습니다.'); adminView(); }
    catch (e) { errBox($('#terr'), e); }
  };
  $$('[data-ce]').forEach((b) => (b.onclick = async () => {
    const c = cats.categories.find((x) => x.id === +b.dataset.ce);
    const name = prompt('항목명', c.name); if (!name) return;
    const pts = prompt('기본 점수', c.points); if (!pts) return;
    try { await api('PUT', 'admin/categories/' + c.id, { name, points: Number(pts), active: !!c.active }); categories = []; adminView(); } catch (e) { toast(e.message); }
  }));
  $$('[data-ct]').forEach((b) => (b.onclick = async () => {
    const c = cats.categories.find((x) => x.id === +b.dataset.ct);
    try { await api('PUT', 'admin/categories/' + c.id, { name: c.name, points: c.points, active: !c.active }); categories = []; adminView(); } catch (e) { toast(e.message); }
  }));
  $('#addc').onclick = async () => {
    try { await api('POST', 'admin/categories', { type: $('#ctype').value, name: $('#cname').value, points: Number($('#cpts').value) }); categories = []; adminView(); }
    catch (e) { errBox($('#cerr'), e); }
  };
  $('#reset').onclick = async () => {
    if (!confirm('정말 초기화하시겠습니까? 되돌릴 수 없습니다.')) return;
    try { await api('POST', 'admin/reset', { scope: $('#scope').value, password: $('#rpw').value, confirm: $('#rconf').value }); toast('초기화되었습니다.'); adminView(); }
    catch (e) { errBox($('#rerr'), e); }
  };
}

boot();
