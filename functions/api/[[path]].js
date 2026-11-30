// 메롱 그린마일리지 API (Cloudflare Pages Functions + D1)
const enc = new TextEncoder();
const SESSION_HOURS = 12;
const DEFAULT_ITER = 100000;

// ---------- 공통 ----------
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const bad = (msg, status = 400) => { throw new HttpError(status, msg); };
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
});
const nowIso = () => new Date().toISOString();
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

// ---------- 비밀번호 ----------
// 'sha256'은 학생 초기 비밀번호(생년월일) 대량 등록용(첫 로그인 때 PBKDF2로 교체됨)
async function derive(pw, saltB64, algo) {
  const salt = unb64(saltB64);
  if (algo === 'sha256') {
    const d = await crypto.subtle.digest('SHA-256', new Uint8Array([...salt, ...enc.encode(pw)]));
    return b64(d);
  }
  const iter = parseInt(algo.split('-')[1], 10) || DEFAULT_ITER;
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
  return b64(bits);
}
async function makeHash(pw, env, fast = false) {
  const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
  const algo = fast ? 'sha256' : `pbkdf2-${parseInt(env.PBKDF2_ITER, 10) || DEFAULT_ITER}`;
  return { pw_hash: await derive(pw, salt, algo), pw_salt: salt, pw_algo: algo };
}
const sha256Hex = async (s) => toHex(await crypto.subtle.digest('SHA-256', enc.encode(s)));

// ---------- 세션 ----------
function getCookie(request, name) {
  const m = (request.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : null;
}
const cookieHeader = (value, maxAge) =>
  `sid=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;

async function getUser(request, env) {
  const token = getCookie(request, 'sid');
  if (!token) return null;
  const th = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1`
  ).bind(th, Date.now()).first();
  return row || null;
}
async function createSession(env, userId) {
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Date.now()),
    env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?,?,?)')
      .bind(await sha256Hex(token), userId, Date.now() + SESSION_HOURS * 3600 * 1000),
  ]);
  return token;
}

const publicUser = (u) => ({
  id: u.id, role: u.role, login_id: u.login_id, name: u.name,
  grade: u.grade, class_no: u.class_no, number: u.number, must_change: !!u.must_change,
});

// ---------- 입력 검증 ----------
const str = (v, max, label) => {
  const s = String(v ?? '').trim();
  if (!s) bad(`${label}을(를) 입력하세요.`);
  if (s.length > max) bad(`${label}이(가) 너무 깁니다.`);
  return s;
};
const intIn = (v, min, max, label) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) bad(`${label}은(는) ${min}~${max} 사이의 정수여야 합니다.`);
  return n;
};
const likeEsc = (s) => s.replace(/[\\%_]/g, (c) => '\\' + c);
function parseStudentNo(no) {
  if (!/^\d{5}$/.test(no)) return null; // 예: 10101 = 1학년 01반 01번
  return { grade: +no[0], class_no: +no.slice(1, 3), number: +no.slice(3, 5) };
}

// ---------- 라우터 ----------
const routes = [];
const R = (method, path, roles, fn) => routes.push({ method, segs: path.split('/'), roles, fn });
function matchRoute(method, parts) {
  for (const r of routes) {
    if (r.method !== method || r.segs.length !== parts.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < parts.length; i++) {
      if (r.segs[i][0] === ':') params[r.segs[i].slice(1)] = parts[i];
      else if (r.segs[i] !== parts[i]) { ok = false; break; }
    }
    if (ok) return { route: r, params };
  }
  return null;
}

export async function onRequest({ request, env }) {
  try {
    const url = new URL(request.url);
    const parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
    const method = request.method;
    let body = {};
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      if (!(request.headers.get('content-type') || '').includes('application/json')) bad('잘못된 요청입니다.', 415);
      body = await request.json().catch(() => bad('요청 형식이 올바르지 않습니다.'));
    }
    const m = matchRoute(method, parts);
    if (!m) bad('요청한 기능을 찾을 수 없습니다.', 404);

    const c = { request, env, url, body, params: m.params, db: env.DB, user: null };
    if (m.route.roles) {
      c.user = await getUser(request, env);
      if (!c.user) bad('로그인이 필요합니다.', 401);
      const free = ['me', 'logout', 'change-password'].includes(parts.join('/'));
      if (c.user.must_change && !free) bad('먼저 비밀번호를 변경하세요.', 403);
      if (m.route.roles.length && !m.route.roles.includes(c.user.role)) bad('권한이 없습니다.', 403);
    }
    return await m.route.fn(c);
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: '서버 오류가 발생했습니다.' }, 500);
  }
}

// ---------- 최초 설정 ----------
const DEFAULT_CATEGORIES = [
  ['reward', '봉사활동', 3], ['reward', '선행·모범행동', 2], ['reward', '행사 협조', 2], ['reward', '학업·자기주도 활동', 1],
  ['penalty', '지각', 1], ['penalty', '복장 불량', 1], ['penalty', '휴대전화 규정 위반', 2], ['penalty', '교내 질서 위반', 3],
];
R('GET', 'status', null, async (c) => {
  const a = await c.db.prepare("SELECT COUNT(*) n FROM users WHERE role='admin'").first();
  return json({ needs_setup: a.n === 0 });
});
R('POST', 'setup', null, async (c) => {
  const a = await c.db.prepare("SELECT COUNT(*) n FROM users WHERE role='admin'").first();
  if (a.n > 0) bad('이미 관리자가 설정되어 있습니다.', 403);
  if (!c.env.SETUP_KEY || c.body.setup_key !== c.env.SETUP_KEY) bad('설정 키가 올바르지 않습니다.', 403);
  const login_id = str(c.body.login_id, 30, '아이디');
  const name = str(c.body.name, 30, '이름');
  const pw = str(c.body.password, 100, '비밀번호');
  if (pw.length < 8) bad('비밀번호는 8자 이상이어야 합니다.');
  const h = await makeHash(pw, c.env);
  const stmts = [
    c.db.prepare(`INSERT INTO users (role, login_id, name, pw_hash, pw_salt, pw_algo, must_change, created_at)
                  VALUES ('admin',?,?,?,?,?,0,?)`).bind(login_id, name, h.pw_hash, h.pw_salt, h.pw_algo, nowIso()),
  ];
  const cats = await c.db.prepare('SELECT COUNT(*) n FROM categories').first();
  if (cats.n === 0) DEFAULT_CATEGORIES.forEach(([t, n, p], i) =>
    stmts.push(c.db.prepare('INSERT INTO categories (type,name,points,sort) VALUES (?,?,?,?)').bind(t, n, p, i)));
  await c.db.batch(stmts);
  return json({ ok: true });
});

// ---------- 인증 ----------
R('POST', 'login', null, async (c) => {
  const login_id = String(c.body.login_id ?? '').trim();
  const password = String(c.body.password ?? '');
  if (!login_id || !password) bad('아이디(학번)와 비밀번호를 입력하세요.');
  const u = await c.db.prepare('SELECT * FROM users WHERE login_id = ?').bind(login_id).first();
  const fail = () => bad('아이디(학번) 또는 비밀번호가 올바르지 않습니다.', 401);
  if (!u || !u.active) fail();
  const now = Date.now();
  if (u.locked_until > now) bad(`로그인 시도가 너무 많습니다. ${Math.ceil((u.locked_until - now) / 60000)}분 뒤 다시 시도하세요.`, 429);
  if ((await derive(password, u.pw_salt, u.pw_algo)) !== u.pw_hash) {
    const f = u.fail_count + 1;
    await c.db.prepare('UPDATE users SET fail_count=?, locked_until=? WHERE id=?')
      .bind(f >= 5 ? 0 : f, f >= 5 ? now + 10 * 60000 : 0, u.id).run();
    fail();
  }
  await c.db.prepare('UPDATE users SET fail_count=0, locked_until=0 WHERE id=?').bind(u.id).run();
  const token = await createSession(c.env, u.id);
  return json({ user: publicUser(u) }, 200, { 'set-cookie': cookieHeader(token, SESSION_HOURS * 3600) });
});
R('POST', 'logout', [], async (c) => {
  const token = getCookie(c.request, 'sid');
  if (token) await c.db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256Hex(token)).run();
  return json({ ok: true }, 200, { 'set-cookie': cookieHeader('', 0) });
});
R('GET', 'me', [], async (c) => json({ user: publicUser(c.user) }));
R('POST', 'change-password', [], async (c) => {
  const oldPw = String(c.body.old_password ?? '');
  const newPw = String(c.body.new_password ?? '');
  if ((await derive(oldPw, c.user.pw_salt, c.user.pw_algo)) !== c.user.pw_hash) bad('현재 비밀번호가 올바르지 않습니다.', 401);
  if (newPw.length < 8) bad('새 비밀번호는 8자 이상이어야 합니다.');
  if (newPw === oldPw) bad('현재와 다른 비밀번호를 입력하세요.');
  if (newPw === c.user.login_id) bad('아이디(학번)와 같은 비밀번호는 사용할 수 없습니다.');
  const h = await makeHash(newPw, c.env);
  const token = getCookie(c.request, 'sid');
  await c.db.batch([
    c.db.prepare('UPDATE users SET pw_hash=?, pw_salt=?, pw_algo=?, must_change=0 WHERE id=?')
      .bind(h.pw_hash, h.pw_salt, h.pw_algo, c.user.id),
    // 현재 세션 외 다른 세션 모두 종료
    c.db.prepare('DELETE FROM sessions WHERE user_id=? AND token_hash<>?').bind(c.user.id, await sha256Hex(token || '')),
  ]);
  return json({ ok: true });
});

// ---------- 학생 본인 ----------
R('GET', 'my/records', ['student'], async (c) => {
  // 부여 교사 정보는 학생에게 절대 반환하지 않는다
  const { results } = await c.db.prepare(
    `SELECT id, category_name, points, memo, created_at FROM records
     WHERE student_id=? AND deleted=0 ORDER BY created_at DESC, id DESC`
  ).bind(c.user.id).all();
  const total = results.reduce((s, r) => s + r.points, 0);
  const reward = results.filter((r) => r.points > 0).reduce((s, r) => s + r.points, 0);
  const penalty = results.filter((r) => r.points < 0).reduce((s, r) => s + r.points, 0);
  return json({ total, reward, penalty, records: results });
});

// ---------- 교사/관리자 ----------
const STAFF = ['teacher', 'admin'];
R('GET', 'categories', STAFF, async (c) => {
  const { results } = await c.db.prepare('SELECT id,type,name,points FROM categories WHERE active=1 ORDER BY type DESC, sort, id').all();
  return json({ categories: results });
});
R('GET', 'students', STAFF, async (c) => {
  const q = (c.url.searchParams.get('q') || '').trim().slice(0, 30);
  if (!q) return json({ students: [] });
  const like = `%${likeEsc(q)}%`;
  const { results } = await c.db.prepare(
    `SELECT u.id, u.login_id, u.name, u.grade, u.class_no, u.number,
       COALESCE((SELECT SUM(points) FROM records r WHERE r.student_id=u.id AND r.deleted=0),0) AS total
     FROM users u
     WHERE u.role='student' AND u.active=1 AND (u.name LIKE ?1 ESCAPE '\\' OR u.login_id LIKE ?1 ESCAPE '\\')
     ORDER BY u.login_id LIMIT 30`
  ).bind(like).all();
  return json({ students: results });
});
R('GET', 'students/:id/records', STAFF, async (c) => {
  const st = await c.db.prepare(
    "SELECT id, login_id, name, grade, class_no, number FROM users WHERE id=? AND role='student'"
  ).bind(c.params.id).first();
  if (!st) bad('학생을 찾을 수 없습니다.', 404);
  const { results } = await c.db.prepare(
    `SELECT r.id, r.category_name, r.points, r.memo, r.created_at, r.giver_id, g.name AS giver_name
     FROM records r JOIN users g ON g.id = r.giver_id
     WHERE r.student_id=? AND r.deleted=0 ORDER BY r.created_at DESC, r.id DESC`
  ).bind(st.id).all();
  return json({ student: st, total: results.reduce((s, r) => s + r.points, 0), records: results });
});
R('POST', 'records', STAFF, async (c) => {
  const b = c.body;
  const student = await c.db.prepare("SELECT id FROM users WHERE id=? AND role='student' AND active=1").bind(b.student_id).first();
  if (!student) bad('학생을 찾을 수 없습니다.', 404);
  const memo = String(b.memo ?? '').trim().slice(0, 500);
  let sign, category_name, category_id = null;
  if (b.category_id) {
    const cat = await c.db.prepare('SELECT * FROM categories WHERE id=? AND active=1').bind(b.category_id).first();
    if (!cat) bad('항목을 찾을 수 없습니다.', 404);
    sign = cat.type === 'reward' ? 1 : -1;
    category_name = cat.name; category_id = cat.id;
  } else {
    if (!['reward', 'penalty'].includes(b.type)) bad('상점/벌점을 선택하세요.');
    if (!memo) bad('항목을 선택하지 않은 경우 사유를 입력해야 합니다.');
    sign = b.type === 'reward' ? 1 : -1;
    category_name = '직접 입력';
  }
  const points = sign * intIn(b.points, 1, 100, '점수');
  const r = await c.db.prepare(
    `INSERT INTO records (student_id, giver_id, category_id, category_name, points, memo, created_at)
     VALUES (?,?,?,?,?,?,?)`
  ).bind(student.id, c.user.id, category_id, category_name, points, memo, nowIso()).run();
  return json({ ok: true, id: r.meta.last_row_id });
});
R('DELETE', 'records/:id', STAFF, async (c) => {
  const rec = await c.db.prepare('SELECT * FROM records WHERE id=? AND deleted=0').bind(c.params.id).first();
  if (!rec) bad('기록을 찾을 수 없습니다.', 404);
  if (c.user.role !== 'admin' && rec.giver_id !== c.user.id) bad('본인이 부여한 기록만 취소할 수 있습니다.', 403);
  await c.db.prepare('UPDATE records SET deleted=1, deleted_by=? WHERE id=?').bind(c.user.id, rec.id).run();
  return json({ ok: true });
});

// ---------- 관리자 ----------
const ADMIN = ['admin'];
R('GET', 'admin/stats', ADMIN, async (c) => {
  const r = await c.db.prepare(
    `SELECT (SELECT COUNT(*) FROM users WHERE role='student') students,
            (SELECT COUNT(*) FROM users WHERE role='teacher') teachers,
            (SELECT COUNT(*) FROM records WHERE deleted=0) records`).first();
  return json(r);
});
R('POST', 'admin/students/import', ADMIN, async (c) => {
  const rows = Array.isArray(c.body.rows) ? c.body.rows : bad('등록할 학생 목록이 없습니다.');
  if (rows.length > 300) bad('한 번에 300명까지 등록할 수 있습니다.');
  const resetPw = !!c.body.reset_password;
  const errors = []; const stmts = []; let ok = 0;
  for (let i = 0; i < rows.length; i++) {
    const no = String(rows[i].student_no ?? '').trim();
    const name = String(rows[i].name ?? '').trim();
    const birth = String(rows[i].birth ?? '').replace(/\D/g, '');
    const p = parseStudentNo(no);
    if (!p || !name || name.length > 30 || birth.length !== 8) { errors.push(`${i + 1}번째 줄: 학번(5자리)·이름·생년월일(8자리) 확인`); continue; }
    const h = await makeHash(birth, c.env, true);
    stmts.push(c.db.prepare(
      `INSERT INTO users (role, login_id, name, grade, class_no, number, pw_hash, pw_salt, pw_algo, must_change, created_at)
       VALUES ('student',?,?,?,?,?,?,?,?,1,?)
       ON CONFLICT(login_id) DO UPDATE SET name=excluded.name, grade=excluded.grade, class_no=excluded.class_no, number=excluded.number, active=1
         ${resetPw ? ', pw_hash=excluded.pw_hash, pw_salt=excluded.pw_salt, pw_algo=excluded.pw_algo, must_change=1' : ''}
       WHERE users.role='student'`
    ).bind(no, name, p.grade, p.class_no, p.number, h.pw_hash, h.pw_salt, h.pw_algo, nowIso()));
    ok++;
  }
  for (let i = 0; i < stmts.length; i += 50) await c.db.batch(stmts.slice(i, i + 50));
  return json({ ok, errors });
});
R('GET', 'admin/teachers', ADMIN, async (c) => {
  const { results } = await c.db.prepare(
    "SELECT id, role, login_id, name, active, must_change FROM users WHERE role IN ('teacher','admin') ORDER BY role, name"
  ).all();
  return json({ teachers: results });
});
R('POST', 'admin/teachers', ADMIN, async (c) => {
  const login_id = str(c.body.login_id, 30, '아이디');
  const name = str(c.body.name, 30, '이름');
  const pw = str(c.body.password, 100, '임시 비밀번호');
  if (pw.length < 8) bad('임시 비밀번호는 8자 이상이어야 합니다.');
  if (await c.db.prepare('SELECT 1 FROM users WHERE login_id=?').bind(login_id).first()) bad('이미 사용 중인 아이디입니다.', 409);
  const h = await makeHash(pw, c.env);
  await c.db.prepare(
    `INSERT INTO users (role, login_id, name, pw_hash, pw_salt, pw_algo, must_change, created_at) VALUES ('teacher',?,?,?,?,?,1,?)`
  ).bind(login_id, name, h.pw_hash, h.pw_salt, h.pw_algo, nowIso()).run();
  return json({ ok: true });
});
R('POST', 'admin/users/:id/reset-password', ADMIN, async (c) => {
  const pw = String(c.body.password ?? '');
  const target = await c.db.prepare('SELECT id, role FROM users WHERE id=?').bind(c.params.id).first();
  if (!target) bad('사용자를 찾을 수 없습니다.', 404);
  const isStudent = target.role === 'student';
  if (isStudent ? !/^\d{8}$/.test(pw) : pw.length < 8) bad(isStudent ? '학생 초기 비밀번호는 생년월일 8자리입니다.' : '임시 비밀번호는 8자 이상이어야 합니다.');
  const h = await makeHash(pw, c.env, isStudent);
  await c.db.batch([
    c.db.prepare('UPDATE users SET pw_hash=?, pw_salt=?, pw_algo=?, must_change=1, fail_count=0, locked_until=0 WHERE id=?')
      .bind(h.pw_hash, h.pw_salt, h.pw_algo, target.id),
    c.db.prepare('DELETE FROM sessions WHERE user_id=?').bind(target.id),
  ]);
  return json({ ok: true });
});
R('POST', 'admin/users/:id/active', ADMIN, async (c) => {
  if (Number(c.params.id) === c.user.id) bad('본인 계정은 비활성화할 수 없습니다.');
  const active = c.body.active ? 1 : 0;
  await c.db.batch([
    c.db.prepare('UPDATE users SET active=? WHERE id=?').bind(active, c.params.id),
    ...(active ? [] : [c.db.prepare('DELETE FROM sessions WHERE user_id=?').bind(c.params.id)]),
  ]);
  return json({ ok: true });
});
R('GET', 'admin/categories', ADMIN, async (c) => {
  const { results } = await c.db.prepare('SELECT * FROM categories ORDER BY type DESC, sort, id').all();
  return json({ categories: results });
});
R('POST', 'admin/categories', ADMIN, async (c) => {
  if (!['reward', 'penalty'].includes(c.body.type)) bad('상점/벌점 구분이 올바르지 않습니다.');
  const name = str(c.body.name, 40, '항목명');
  const points = intIn(c.body.points, 1, 100, '기본 점수');
  await c.db.prepare('INSERT INTO categories (type,name,points,sort) VALUES (?,?,?,(SELECT COALESCE(MAX(sort),0)+1 FROM categories))')
    .bind(c.body.type, name, points).run();
  return json({ ok: true });
});
R('PUT', 'admin/categories/:id', ADMIN, async (c) => {
  const name = str(c.body.name, 40, '항목명');
  const points = intIn(c.body.points, 1, 100, '기본 점수');
  await c.db.prepare('UPDATE categories SET name=?, points=?, active=? WHERE id=?')
    .bind(name, points, c.body.active === false ? 0 : 1, c.params.id).run();
  return json({ ok: true });
});
R('GET', 'admin/records', ADMIN, async (c) => {
  const { results } = await c.db.prepare(
    `SELECT r.id, r.category_name, r.points, r.memo, r.created_at,
            s.name AS student_name, s.login_id AS student_no, g.name AS giver_name
     FROM records r JOIN users s ON s.id=r.student_id JOIN users g ON g.id=r.giver_id
     WHERE r.deleted=0 ORDER BY r.created_at DESC, r.id DESC LIMIT 100`
  ).all();
  return json({ records: results });
});
R('POST', 'admin/reset', ADMIN, async (c) => {
  if (c.body.confirm !== '초기화') bad('확인 문구로 "초기화"를 입력하세요.');
  if ((await derive(String(c.body.password ?? ''), c.user.pw_salt, c.user.pw_algo)) !== c.user.pw_hash) bad('관리자 비밀번호가 올바르지 않습니다.', 401);
  if (c.body.scope === 'records') {
    await c.db.prepare('DELETE FROM records').run();
  } else if (c.body.scope === 'students') {
    await c.db.batch([
      c.db.prepare('DELETE FROM records'),
      c.db.prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE role='student')"),
      c.db.prepare("DELETE FROM users WHERE role='student'"),
    ]);
  } else bad('초기화 범위가 올바르지 않습니다.');
  return json({ ok: true });
});
