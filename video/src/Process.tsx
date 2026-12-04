import React from 'react';
import {Img, Series, staticFile} from 'remotion';
import {BeforeAfter, C, Pop, Scene, sec} from './common';

const D = {title: sec(6), intro: sec(10), first: sec(14), hdr: sec(22), total: sec(22), btn: sec(22), deploy: sec(12), commits: sec(12), prompts: sec(22), end: sec(8)};
export const PROCESS_FRAMES = Object.values(D).reduce((a, b) => a + b, 0);

const Reason: React.FC<{what: string; why: string; delay?: number}> = ({what, why, delay = 40}) => (
  <Pop delay={delay} style={{position: 'absolute', left: 90, right: 90, top: 470}}>
    <div style={{fontSize: 34, fontWeight: 800, color: C.g, marginBottom: 8}}>{what}</div>
    <div style={{fontSize: 30, color: C.tx, lineHeight: 1.45}}>이유: {why}</div>
  </Pop>
);

const Pic: React.FC<{src: string; w: number; label: string; kind: 'before' | 'after'}> = ({src, w, label, kind}) => (
  <div style={{textAlign: 'center'}}>
    <div style={{display: 'inline-block', padding: '6px 18px', borderRadius: 20, fontSize: 24, fontWeight: 700, color: '#fff', background: kind === 'before' ? C.r : C.g}}>{label}</div>
    <div style={{marginTop: 10, width: w, height: 440, overflow: 'hidden', border: `3px solid ${kind === 'before' ? C.r : C.g}`, borderRadius: 14, background: '#fff'}}>
      <Img src={staticFile(src)} style={{width: '100%', objectFit: 'cover', objectPosition: 'top'}} />
    </div>
  </div>
);

const commits: [string, number][] = [['11/30', 4], ['12/1', 2], ['12/2', 3], ['12/3', 2], ['12/4', 1]];
const quotes: [string, string][] = [
  ['12/1', '"그래, 12월 9일 까지 완성하지말고, 그냥 5일까지 계속 작업해서 끝내버리자는거야"'],
  ['12/1', '"사이트 띄워봐"'],
  ['12/3', '"스크린샷 안해?"'],
  ['12/4', '"내가 한건 없어 너가 제대로 작업해"'],
  ['12/4', '"1,2,3 다 해서 이제 끝내고 싶어"'],
];

export const Process: React.FC = () => (
  <Series>
    <Series.Sequence durationInFrames={D.title}>
      <Scene dark duration={D.title} caption="AI가 만든 첫 화면을 어떻게 고쳤는지 보여 드립니다.">
        <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, paddingBottom: 80}}>
          <Pop><div style={{fontSize: 80, fontWeight: 800}}>메롱 그린마일리지</div></Pop>
          <Pop delay={14}><div style={{fontSize: 44, color: '#d7ecd8'}}>만든 과정 소개</div></Pop>
        </div>
      </Scene>
    </Series.Sequence>

    <Series.Sequence durationInFrames={D.intro}>
      <Scene title="무엇을 만들었나" duration={D.intro} caption="교사가 학생에게 상점·벌점을 주고, 학생이 자기 기록을 보는 모바일 웹앱입니다.">
        <div style={{position: 'absolute', left: 90, top: 150, display: 'flex', flexDirection: 'column', gap: 26}}>
          {['모바일 우선 상벌점 관리 웹앱 (교사·학생·관리자)', 'Cloudflare Pages로 배포, 데이터는 D1(DB)에 저장', '배포 주소: meong-green-mileage.pages.dev', '수업 과제용 시연 버전 · 가짜 학생 데이터만 사용'].map((t, i) => (
            <Pop key={t} delay={8 + i * 16}><div style={{fontSize: 36, fontWeight: 700}}>• {t}</div></Pop>
          ))}
        </div>
      </Scene>
    </Series.Sequence>

    <Series.Sequence durationInFrames={D.first}>
      <Scene title="AI가 처음 만들어 준 화면" duration={D.first} caption="처음 화면은 동작은 했지만, 군데군데 불편한 점이 있었습니다.">
        <div style={{position: 'absolute', left: 0, right: 0, top: 110, display: 'flex', justifyContent: 'center', gap: 40}}>
          <Pop delay={6}><Pic src="img/login_before_full.png" w={520} label="로그인 (처음)" kind="before" /></Pop>
          <Pop delay={20}><Pic src="img/give_before_full.png" w={520} label="상벌점 부여 (처음)" kind="before" /></Pop>
        </div>
      </Scene>
    </Series.Sequence>

    <Series.Sequence durationInFrames={D.hdr}>
      <Scene title="고친 곳 ① 헤더" duration={D.hdr} caption="로고에 이미 앱 이름이 있는데 옆에 같은 글자가 또 있었습니다. 글자를 지웠습니다.">
        <div style={{position: 'absolute', left: 0, right: 0, top: 110}}>
          <BeforeAfter before="img/hdr_before.png" after="img/hdr_after.png" w={520} h={200} />
        </div>
        <Reason what={'"그린마일리지" 글자를 지우고 로고만 남김'} why="같은 말이 두 번 보여서 화면이 어수선했기 때문입니다." />
      </Scene>
    </Series.Sequence>

    <Series.Sequence durationInFrames={D.total}>
      <Scene title="고친 곳 ② 총점 카드" duration={D.total} caption="흰 배경에 숫자만 있던 총점을, 상점은 초록·벌점은 빨강 카드로 바꿨습니다.">
        <div style={{position: 'absolute', left: 0, right: 0, top: 110}}>
          <BeforeAfter before="img/total_before.png" after="img/total_after.png" w={520} h={285} />
        </div>
        <Reason what="흰 배경 → 초록/빨강 그라데이션 배경과 테두리" why="숫자를 읽기 전에 색으로 좋은 점수인지 나쁜 점수인지 알 수 있게 하려고 했습니다." delay={50} />
      </Scene>
    </Series.Sequence>

    <Series.Sequence durationInFrames={D.btn}>
      <Scene title="고친 곳 ③ 부여하기 버튼" duration={D.btn} caption="가장 중요한 동작인 부여하기 버튼을 가로 전체로 넓히고 글자를 키웠습니다.">
        <div style={{position: 'absolute', left: 0, right: 0, top: 110}}>
          <BeforeAfter before="img/btn_before.png" after="img/btn_after.png" w={520} h={285} />
        </div>
        <Reason what="작은 버튼 → 가로 전체 · 큰 글자 · 굵게" why="스마트폰에서 엄지로 누르기 쉽고, 눈에 가장 먼저 띄게 하려고 했습니다." delay={50} />
      </Scene>
    </Series.Sequence>

    <Series.Sequence durationInFrames={D.deploy}>
      <Scene title="고치다 생긴 실수도 있었습니다" duration={D.deploy} caption="총점 카드 색이 학생 화면에만 적용되던 것을 교사 화면에도 적용했습니다.">
        <div style={{position: 'absolute', left: 90, right: 90, top: 150, display: 'flex', flexDirection: 'column', gap: 26}}>
          <Pop delay={8}><div style={{fontSize: 34, fontWeight: 700}}>배포된 사이트에서 직접 확인해 보니 교사 화면의 총점 카드에 색이 없었음</div></Pop>
          <Pop delay={30}><div style={{fontSize: 34, fontWeight: 700}}>원인: CSS 선택자가 <span style={{color: C.r}}>.card.total</span> (학생 화면만 해당)</div></Pop>
          <Pop delay={52}><div style={{fontSize: 34, fontWeight: 700}}>수정: <span style={{color: C.g}}>.total</span> 로 바꾸고 다시 배포 → 사이트에서 다시 확인</div></Pop>
        </div>
      </Scene>
    </Series.Sequence>

    <Series.Sequence durationInFrames={D.commits}>
      <Scene title="커밋 기록: 5일, 12개" duration={D.commits} caption="5일에 나눠서 조금씩 고쳤고, 커밋 기록은 지우지 않았습니다.">
        <div style={{position: 'absolute', left: 0, right: 0, top: 160, display: 'flex', justifyContent: 'center', gap: 28}}>
          {commits.map(([d, n], i) => (
            <Pop key={d} delay={8 + i * 10}>
              <div style={{width: 190, background: '#fff', border: `2px solid ${C.bd}`, borderRadius: 16, padding: '26px 0', textAlign: 'center'}}>
                <div style={{fontSize: 40, fontWeight: 800, color: C.g}}>{d}</div>
                <div style={{fontSize: 30, marginTop: 8}}>커밋 {n}개</div>
              </div>
            </Pop>
          ))}
        </div>
      </Scene>
    </Series.Sequence>

    <Series.Sequence durationInFrames={D.prompts}>
      <Scene title="AI에게 실제로 한 요청" duration={D.prompts} caption="12/1~12/4 대화에서 제가 AI에게 직접 한 말입니다.">
        <div style={{position: 'absolute', left: 70, right: 70, top: 112, display: 'flex', flexDirection: 'column', gap: 18}}>
          {quotes.map(([d, q], i) => (
            <Pop key={q} delay={8 + i * 22}>
              <div style={{display: 'flex', gap: 18, alignItems: 'baseline', background: '#fff', border: `2px solid ${C.bd}`, borderRadius: 14, padding: '14px 24px'}}>
                <span style={{fontSize: 26, fontWeight: 800, color: C.g, minWidth: 70}}>{d}</span>
                <span style={{fontSize: 27, lineHeight: 1.4, letterSpacing: -0.6, whiteSpace: 'nowrap'}}>{q}</span>
              </div>
            </Pop>
          ))}
        </div>
      </Scene>
    </Series.Sequence>

    <Series.Sequence durationInFrames={D.end}>
      <Scene dark duration={D.end} caption="바꾼 것과 이유는 저장소의 CHECKLIST.md 표에 정리했습니다.">
        <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, paddingBottom: 80}}>
          <Pop><div style={{fontSize: 64, fontWeight: 800}}>처음 화면에서 멈추지 않고 고쳤습니다</div></Pop>
          <Pop delay={14}><div style={{fontSize: 36, color: '#d7ecd8'}}>meong-green-mileage.pages.dev</div></Pop>
        </div>
      </Scene>
    </Series.Sequence>
  </Series>
);
