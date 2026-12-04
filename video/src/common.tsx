import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

export const C = {g: '#2e7d32', g2: '#e8f3e8', r: '#c62828', r2: '#fdecea', bg: '#f4f8f4', tx: '#1d2b1d', mut: '#5f6f5f', bd: '#d5dfd5'};
export const FONT = '"Noto Sans CJK KR","Noto Sans KR","Malgun Gothic",sans-serif';
export const sec = (n: number) => Math.round(n * 30);

// 장면 틀: 페이드 인·아웃, 상단 제목, 하단 자막
export const Scene: React.FC<{title?: string; caption?: string; children?: React.ReactNode; dark?: boolean; duration: number}> = ({title, caption, children, dark, duration}) => {
  const f = useCurrentFrame();
  const op = interpolate(f, [0, 10, duration - 10, duration], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: dark ? C.g : C.bg, fontFamily: FONT, color: dark ? '#fff' : C.tx, opacity: op}}>
      {title && (
        <div style={{position: 'absolute', left: 60, top: 36, fontSize: 40, fontWeight: 800, color: dark ? '#fff' : C.g}}>{title}</div>
      )}
      {children}
      {caption && (
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, minHeight: 92, background: 'rgba(20,35,20,0.88)', color: '#fff', fontSize: 30, lineHeight: 1.45, padding: '16px 70px', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', boxSizing: 'border-box'}}>
          {caption}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const usePop = (delay = 0) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: f - delay, fps, config: {damping: 16, stiffness: 120}});
};

export const Pop: React.FC<{delay?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({delay = 0, children, style}) => {
  const p = usePop(delay);
  return <div style={{opacity: p, transform: `translateY(${(1 - p) * 30}px)`, ...style}}>{children}</div>;
};

export const Chip: React.FC<{text: string; kind: 'before' | 'after'}> = ({text, kind}) => (
  <div style={{display: 'inline-block', padding: '6px 18px', borderRadius: 20, fontSize: 24, fontWeight: 700, color: '#fff', background: kind === 'before' ? C.r : C.g}}>{text}</div>
);

// 고치기 전·후 나란히
export const BeforeAfter: React.FC<{before: string; after: string; w: number; h: number}> = ({before, after, w, h}) => {
  const p = usePop(8);
  const panel = (src: string, kind: 'before' | 'after', label: string) => (
    <div style={{textAlign: 'center'}}>
      <Chip text={label} kind={kind} />
      <div style={{marginTop: 12, width: w, height: h, border: `3px solid ${kind === 'before' ? C.r : C.g}`, borderRadius: 14, overflow: 'hidden', background: '#fff'}}>
        <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top'}} />
      </div>
    </div>
  );
  return (
    <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 36, opacity: p, transform: `scale(${0.96 + 0.04 * p})`}}>
      {panel(before, 'before', '고치기 전')}
      <div style={{fontSize: 56, color: C.g, fontWeight: 800}}>→</div>
      {panel(after, 'after', '고친 뒤')}
    </div>
  );
};

// 폰 모양 틀 안에서 화면을 천천히 스크롤
export const Phone: React.FC<{src: string; imgW: number; imgH: number; frames: number; w?: number; h?: number}> = ({src, imgW, imgH, frames, w = 330, h = 520}) => {
  const f = useCurrentFrame();
  const scale = (w - 20) / imgW;
  const total = imgH * scale;
  const maxScroll = Math.max(0, total - (h - 20));
  const y = interpolate(f, [20, frames - 20], [0, maxScroll], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{width: w, height: h, borderRadius: 36, border: '8px solid #1d2b1d', background: '#fff', overflow: 'hidden', boxShadow: '0 14px 40px rgba(0,0,0,0.25)', boxSizing: 'border-box'}}>
      <Img src={staticFile(src)} style={{width: w - 20, marginLeft: 2, marginTop: -y, display: 'block'}} />
    </div>
  );
};
