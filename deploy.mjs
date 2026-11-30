// 메롱 그린마일리지 - Cloudflare 자동 배포 스크립트 (Windows/맥 공통)
// 사용: 배포하기.bat 더블클릭  (또는 node deploy.mjs)
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const PROJECT = 'meong-green-mileage';
const DB = 'green-mileage';

function run(args, { input, inherit = false, allowFail = false } = {}) {
  console.log('\n> npx wrangler ' + args.join(' '));
  const r = spawnSync('npx', ['--yes', 'wrangler@4', ...args], {
    shell: true, encoding: 'utf8', input, stdio: inherit ? 'inherit' : ['pipe', 'pipe', 'pipe'],
  });
  const out = (r.stdout || '') + (r.stderr || '');
  if (!inherit) console.log(out.trim().split('\n').slice(-8).join('\n'));
  if (r.status !== 0 && !allowFail) { console.error('\n[실패] 위 메시지를 Claude에게 알려주세요.'); process.exit(1); }
  return { ok: r.status === 0, out };
}

// 1) 로그인 (브라우저가 열리면 Cloudflare에서 "허용" 클릭)
const who = run(['whoami'], { allowFail: true });
if (!who.ok || /not authenticated/i.test(who.out)) run(['login'], { inherit: true });

// 2) D1 데이터베이스 (이미 있으면 재사용)
let id;
const list = run(['d1', 'list', '--json'], { allowFail: true });
try { id = JSON.parse(list.out.slice(list.out.indexOf('['))).find((d) => d.name === DB)?.uuid; } catch {}
if (!id) {
  const c = run(['d1', 'create', DB], { input: 'n\n' });
  id = (c.out.match(/database_id"?\s*[:=]\s*"?([0-9a-f-]{36})/i) || [])[1];
}
if (!id) { console.error('database_id를 찾지 못했습니다. Claude에게 알려주세요.'); process.exit(1); }
console.log('\nD1 database_id =', id);

// 3) wrangler.toml 에 id 기록
let toml = readFileSync('wrangler.toml', 'utf8');
toml = toml.replace(/database_id\s*=\s*".*"/, `database_id = "${id}"`);
writeFileSync('wrangler.toml', toml);

// 4) 테이블 생성 (이미 있으면 건너뜀: IF NOT EXISTS)
run(['d1', 'execute', DB, '--remote', '--file=schema.sql', '--yes']);

// 5) Pages 프로젝트 + 최초 관리자 설정 키
run(['pages', 'project', 'create', PROJECT, '--production-branch', 'main'], { allowFail: true });
const key = randomBytes(9).toString('hex');
run(['pages', 'secret', 'put', 'SETUP_KEY', '--project-name', PROJECT], { input: key + '\n' });

// 6) 배포
const d = run(['pages', 'deploy', 'public', '--project-name', PROJECT, '--branch', 'main', '--commit-dirty=true']);

console.log('\n==================================================');
console.log(' 배포 완료!');
console.log(' 주소      : https://' + PROJECT + '.pages.dev');
console.log(' 설정 키   : ' + key + '   (최초 관리자 만들 때 입력, 메모해 두세요)');
console.log('==================================================');
