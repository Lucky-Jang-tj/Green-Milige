import React from 'react';
import {Series} from 'remotion';
import {C, Chip, Phone, Pop, Scene, sec, FONT} from './common';
import {Img, staticFile} from 'remotion';

const D = {hook: sec(6), who: sec(8), teacher: sec(12), student: sec(9), trust: sec(9), end: sec(10)};
export const TRAILER_FRAMES = Object.values(D).reduce((a, b) => a + b, 0);

const Big: React.FC<{children: React.ReactNode; size?: number; color?: string}> = ({children, size = 64, color}) => (
  <div style={{fontSize: size, fontWeight: 800, color: color ?? C.tx, lineHeight: 1.3}}>{children}</div>
);

export const Trailer: React.FC = () => (
  <Series>
    <Series.Sequence durationInFrames={D.hook}>
      <Scene dark duration={D.hook} caption="학생 상벌점 기록, 스마트폰으로 바로 남기세요.">
        <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 24, paddingBottom: 80}}>
          <Pop><Big color="#fff" size={76}>상벌점 기록,</Big></Pop>
          <Pop delay={12}><Big color="#fff" size={76}>아직 종이에 적으세요?</Big></Pop>
          <Pop delay={30}><div style={{fontSize: 36, color: '#d7ecd8'}}>메롱 그린마일리지</div></Pop>
        </div>
      </Scene>
    </Series.Sequence>

    <Series.Sequence durationInFrames={D.who}>
      <Scene title="누가 쓰는 앱인가요?" duration={D.who} caption="교사는 기록하고, 학생은 확인하고, 관리자는 계정과 항목을 관리합니다.">
        <div style={{position: 'absolute', left: 60, right: 60, top: 150, display: 'flex', gap: 30}}>
          {[
            ['교사', '학번·이름으로 학생을 찾고 상점·벌점을 바로 부여'],
            ['학생', '내 점수와 기록을 폰으로 확인 (본인 기록만 열람)'],
            ['관리자', '학생 일괄 등록, 교사 계정, 상벌점 항목 관리'],
          ].map(([t, d], i) => (
            <Pop key={t} delay={10 + i * 14} style={{flex: 1}}>
              <div style={{background: '#fff', border: `2px solid ${C.bd}`, borderRadius: 18, padding: 30, height: 330}}>
                <div style={{fontSize: 46, fontWeight: 800, color: C.g, marginBottom: 18}}>{t}</div>
                <div style={{fontSize: 30, lineHeight: 1.5, color: C.tx}}>{d}</div>
              </div>
            </Pop>
          ))}
        </div>
      </Scene>
    </Series.Sequence>

    <Series.Sequence durationInFrames={D.teacher}>
      <Scene title="교사: 세 번 누르면 기록 끝" duration={D.teacher} caption="항목을 고르고 부여하기만 누르면 됩니다. 말로 사유를 입력할 수도 있습니다.">
        <div style={{position: 'absolute', left: 80, top: 130, display: 'flex', flexDirection: 'column', gap: 22}}>
          {['① 학번 또는 이름으로 검색', '② 상점·벌점 항목 선택', '③ 부여하기 (음성 입력 가능)'].map((t, i) => (
            <Pop key={t} delay={10 + i * 25}><div style={{fontSize: 40, fontWeight: 700}}>{t}</div></Pop>
          ))}
          <Pop delay={90}><div style={{fontSize: 28, color: C.mut, marginTop: 10}}>부여한 교사는 기록에 남고, 취소도 가능합니다.</div></Pop>
        </div>
        <div style={{position: 'absolute', right: 120, top: 78}}>
          <Phone src="img/give_after_full.png" imgW={1137} imgH={1436} frames={D.teacher} w={340} h={520} />
        </div>
      </Scene>
    </Series.Sequence>

    <Series.Sequence durationInFrames={D.student}>
      <Scene title="학생: 내 점수가 색으로 먼저 보여요" duration={D.student} caption="상점은 초록, 벌점은 빨강. 숫자를 읽기 전에 한눈에 알 수 있습니다.">
        <div style={{position: 'absolute', left: 0, right: 0, top: 130, display: 'flex', justifyContent: 'center', gap: 40, alignItems: 'center'}}>
          <Pop delay={8}>
            <div style={{width: 520, border: `3px solid ${C.g}`, borderRadius: 18, overflow: 'hidden', background: C.g2, textAlign: 'center', padding: '30px 0'}}>
              <div style={{fontSize: 24, color: C.mut}}>내 점수</div>
              <div style={{fontSize: 96, fontWeight: 800, color: C.g}}>+12점</div>
            </div>
          </Pop>
          <Pop delay={24}>
            <div style={{width: 520, border: `3px solid ${C.r}`, borderRadius: 18, overflow: 'hidden', background: C.r2, textAlign: 'center', padding: '30px 0'}}>
              <div style={{fontSize: 24, color: C.mut}}>내 점수</div>
              <div style={{fontSize: 96, fontWeight: 800, color: C.r}}>-3점</div>
            </div>
          </Pop>
        </div>
        <Pop delay={50}><div style={{position: 'absolute', left: 0, right: 0, top: 440, textAlign: 'center', fontSize: 26, color: C.mut}}>※ 화면 예시용 숫자입니다</div></Pop>
      </Scene>
    </Series.Sequence>

    <Series.Sequence durationInFrames={D.trust}>
      <Scene title="안심하고 쓰도록" duration={D.trust} caption="학생 정보는 안전하게, 기록은 투명하게 관리합니다.">
        <div style={{position: 'absolute', left: 90, top: 150, display: 'flex', flexDirection: 'column', gap: 34}}>
          {['학생 화면에는 부여한 교사 정보를 보내지 않음', '로그인 5회 실패 시 10분 잠금', '비밀번호는 해시로 저장, 첫 로그인 때 새로 정함', '교사는 부여 기록을 취소할 수 있음'].map((t, i) => (
            <Pop key={t} delay={8 + i * 18}><div style={{fontSize: 38, fontWeight: 700}}><span style={{color: C.g}}>✔ </span>{t}</div></Pop>
          ))}
        </div>
      </Scene>
    </Series.Sequence>

    <Series.Sequence durationInFrames={D.end}>
      <Scene dark duration={D.end} caption="meong-green-mileage.pages.dev 에서 직접 열어 볼 수 있습니다.">
        <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22, paddingBottom: 80}}>
          <Pop><Big color="#fff" size={84}>메롱 그린마일리지</Big></Pop>
          <Pop delay={14}><div style={{fontSize: 36, color: '#d7ecd8'}}>작은 실천을 기록하는 상벌점 관리 앱</div></Pop>
          <Pop delay={28}><div style={{fontSize: 40, fontWeight: 700, background: '#fff', color: C.g, padding: '10px 34px', borderRadius: 14}}>https://meong-green-mileage.pages.dev</div></Pop>
          <Pop delay={44}><div style={{fontSize: 26, color: '#d7ecd8'}}>수업 과제용 시연 버전 · 가짜 학생 데이터만 사용</div></Pop>
        </div>
      </Scene>
    </Series.Sequence>
  </Series>
);
