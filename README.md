# 메롱 그린마일리지 (상벌점 관리)

> 수업 과제용 시연 버전입니다. 학교 실제 데이터·로고·계정은 포함하지 않으며, 시연에는 가짜 학생 데이터만 사용합니다.

배포 주소: https://meong-green-mileage.pages.dev

Cloudflare Pages + Pages Functions + D1(DB) 로 동작하는 모바일 우선 웹앱입니다. 모든 데이터는 Cloudflare D1에 저장됩니다.

## 권한
- **관리자(1명)**: 학생 일괄 등록, 교사 계정 생성/비번 초기화/비활성화, 상벌점 항목 관리, 전체 기록 조회, 기록 초기화(비밀번호 재확인 + "초기화" 입력)
- **교사**: 학번/이름 검색 → 상벌점 부여(항목 선택 또는 직접 입력 + 서술 사유, 음성 입력), 학생별 기록과 **부여 교사** 열람, 본인이 준 기록 취소
- **학생**: 학번/생년월일(8자리)로 첫 로그인 → 비밀번호 강제 변경 → 본인 기록만 열람(**부여 교사 정보는 서버에서 아예 보내지 않음**)

## 최초 배포 순서 (PC 터미널, Node.js 필요)
```
npm install
npx wrangler login
npx wrangler d1 create green-mileage          # 출력되는 database_id 를 wrangler.toml 에 붙여넣기
npx wrangler d1 execute green-mileage --remote --file=schema.sql
npx wrangler pages project create meong-green-mileage --production-branch main
npx wrangler pages deploy public --project-name meong-green-mileage
npx wrangler pages secret put SETUP_KEY --project-name meong-green-mileage   # 최초 관리자 설정용 비밀 키
```
배포된 주소에 접속 → 로그인 화면의 "최초 관리자 설정"에서 SETUP_KEY와 관리자 계정 생성(관리자가 생기면 이 기능은 잠깁니다).
(Pages 프로젝트를 Cloudflare 대시보드에서 만든 경우, 설정 > 함수 > D1 바인딩에 변수명 `DB` 로 연결하세요.)

## 학생 등록
관리 탭 > 학생 등록: `학번,이름,생년월일8자리` 한 줄씩 (엑셀 복사 붙여넣기 가능). 학번 5자리 = 학년1 + 반2 + 번호2 (예: 10101).

## 참고
- 로그인 5회 실패 시 10분 잠금, 세션 12시간.
- Workers 무료 플랜은 CPU 시간 제한(10ms)으로 로그인 해시 계산이 실패(오류 1102)할 수 있습니다. 그 경우 환경변수 `PBKDF2_ITER` 를 `10000` 정도로 낮추거나 Workers 유료 플랜($5/월)을 사용하세요.
- 로컬 테스트: `npm run dev` (로컬 D1 사용, 먼저 `npx wrangler d1 execute green-mileage --local --file=schema.sql`)

## 화면 개선 내용 (AI가 만든 첫 버전에서 바꾼 것)
- 헤더: 로고와 겹치는 "그린마일리지" 글자를 제거
- 총점 카드: 상점이면 초록, 벌점이면 빨강 배경으로 한눈에 구분
- 부여하기 버튼: 가로 전체로 넓히고 글자를 키워 스마트폰에서 누르기 쉽게 함

자세한 이유는 `CHECKLIST.md`에 있습니다. 고치기 전 화면은 `screenshots/` 폴더에 있습니다.
