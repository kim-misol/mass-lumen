'use dom';

// 악보 그리기와 재생. abcjs는 DOM이 필요해서 앱에서는 WebView, 웹에서는 그대로 그린다.
import abcjs, { type TuneObject } from 'abcjs';
import type { DOMProps } from 'expo/dom';
import { useCallback, useEffect, useRef, useState } from 'react';
import { pickVerse, verseCount } from './verses';

export type ScoreColors = { panel: string; ink: string; soft: string; accent: string; line: string; button: string; buttonText: string };

type Props = {
  abc: string[];
  bpm: number;
  verse: number;
  onVerse: (verse: number) => Promise<void>;
  colors: ScoreColors;
  /** 앱이 뒤로 가면 false가 되어 재생을 멈춘다 */
  active: boolean;
  /** 전체 화면: 조옮김·확대·빠르기 */
  full?: boolean;
  onEnlarge?: () => Promise<void>;
  onHeight?: (height: number) => Promise<void>;
  dom?: DOMProps;
};

export default function ScoreView({ abc, bpm: baseBpm, verse, onVerse, colors, active, full, onEnlarge, onHeight }: Props) {
  const [shift, setShift] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [bpm, setBpm] = useState(baseBpm);
  const [width, setWidth] = useState(0);
  const [playing, setPlaying] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const tune = useRef<TuneObject>(undefined);
  const player = useRef<{ audio?: AudioContext; nodes: OscillatorNode[]; timing?: abcjs.TimingCallbacks; run: number }>({ nodes: [], run: 0 });

  const clearMarks = () => paper.current?.querySelectorAll('.on').forEach((e) => e.classList.remove('on'));
  const stop = useCallback(() => {
    const p = player.current;
    p.run++;
    p.timing?.stop();
    p.nodes.forEach((n) => n.stop());
    p.nodes = [];
    p.timing = undefined;
    clearMarks();
    setPlaying(false);
  }, []);

  useEffect(() => () => { stop(); player.current.audio?.close(); player.current.audio = undefined; }, [stop]);
  useEffect(() => { if (!active) stop(); }, [active, stop]);
  useEffect(() => {
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, [stop]);

  // 너비는 abcjs가 건드리지 않는 바깥(scroller) 기준. 높이는 앱에 알려 WebView를 맞춘다.
  useEffect(() => {
    const watch = new ResizeObserver(() => {
      setWidth(scroller.current?.clientWidth ?? 0);
      if (root.current) onHeight?.(Math.ceil(root.current.getBoundingClientRect().height));
    });
    if (root.current) watch.observe(root.current);
    return () => watch.disconnect();
  }, [onHeight]);

  useEffect(() => {
    if (!width || !paper.current) return;
    stop();
    tune.current = abcjs.renderAbc(paper.current, pickVerse(abc, verse), {
      responsive: 'resize',
      staffwidth: Math.max(440, width - 20),
      visualTranspose: shift,
      add_classes: true,
      // 스크롤하다 음표를 건드려도 선택 표시(빨간색)가 생기지 않게
      selectTypes: false,
      paddingleft: 0,
      paddingright: 0,
    })[0];
  }, [abc, verse, shift, width, stop]);

  // 기기에서 직접 만드는 음이라 인터넷 없이도 난다
  const play = async () => {
    const p = player.current;
    const visual = tune.current;
    if (playing) return stop();
    if (!visual) return;
    const mine = ++p.run;
    setPlaying(true);
    // iOS: 무음 스위치가 켜져 있어도 소리가 나게 한다
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
    p.audio ??= new AudioContext();
    const audio = p.audio;
    await audio.resume();
    if (mine !== p.run) return;
    const notes = visual.setUpAudio({ midiTranspose: shift }).tracks.flat().flatMap((n) => (n.cmd === 'note' ? [n] : []));
    const whole = 240 / bpm;
    const start = audio.currentTime + 0.05;
    p.nodes = notes.map((n) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const at = start + n.start * whole;
      const end = at + n.duration * whole;
      osc.type = 'triangle';
      osc.frequency.value = 440 * 2 ** ((n.pitch - 69) / 12);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.25, at + 0.02);
      gain.gain.setTargetAtTime(0.12, at + 0.02, 0.2);
      gain.gain.setTargetAtTime(0, end - 0.04, 0.015);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(end + 0.05);
      return osc;
    });
    p.timing = new abcjs.TimingCallbacks(visual, {
      qpm: bpm,
      eventCallback: (event) => {
        clearMarks();
        if (!event) setTimeout(() => { if (mine === p.run) stop(); }, 800);
        else event.elements?.flat().forEach((e) => e.classList.add('on'));
        return undefined;
      },
    });
    p.timing.start();
  };

  const chip = (label: string, onClick: () => void, on?: boolean, disabled?: boolean, aria?: string) => (
    <button key={label} type="button" aria-label={aria} aria-pressed={on} disabled={disabled} onClick={onClick}
      className={on ? 'score-chip score-on' : 'score-chip'}>{label}</button>
  );

  return (
    <div ref={root} className={full ? 'score score-full' : 'score'}>
      <style>{css(colors)}</style>
      {verseCount(abc) > 1 && (
        <div className="score-row">
          {Array.from({ length: verseCount(abc) + 1 }, (_, i) => chip(i ? `${i}절` : '전체', () => { onVerse(i); }, verse === i))}
        </div>
      )}
      {full && (
        <>
          <div className="score-row">
            <span className="score-label">조옮김</span>
            {chip('−', () => setShift(shift - 1), false, shift <= -7, '반음 내리기')}
            <output>{shift > 0 ? `+${shift}` : shift}</output>
            {chip('+', () => setShift(shift + 1), false, shift >= 7, '반음 올리기')}
          </div>
          <label className="score-row">
            <span className="score-label">확대</span>
            <input type="range" min={1} max={2} step={0.25} value={zoom} onChange={(e) => setZoom(+e.target.value)} />
            <output>{zoom}배</output>
          </label>
          <label className="score-row">
            <span className="score-label">빠르기</span>
            <input type="range" min={50} max={160} value={bpm} onChange={(e) => { stop(); setBpm(+e.target.value); }} />
            <output>{bpm}</output>
          </label>
        </>
      )}
      <div className="score-row">
        <button type="button" className="score-chip score-on score-play" onClick={play}>{playing ? '■ 정지' : '▶ 들어 보기'}</button>
        {onEnlarge && chip('크게 보기', () => { stop(); onEnlarge(); })}
      </div>
      <div ref={scroller} className="score-scroller">
        <div style={{ width: full ? width * zoom : '100%' }}>
          <div ref={paper} className="score-paper" />
        </div>
      </div>
    </div>
  );
}

const css = (c: ScoreColors) => `
  html, body, #root { width: 100%; }
  body { margin: 0; background: ${c.panel}; }
  .score { box-sizing: border-box; width: 100%; align-self: stretch; display: flex; flex-direction: column; gap: 8px;padding: 2px; font-family: -apple-system, system-ui, sans-serif; color: ${c.ink}; background: ${c.panel}; }
  .score-full { padding: 8px 8px 32px; }
  .score-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 13px; }
  .score-row output { min-width: 36px; text-align: center; color: ${c.soft}; }
  .score-row input { flex: 1; min-width: 0; height: 44px; accent-color: ${c.accent}; }
  .score-label { width: 44px; color: ${c.soft}; }
  .score-chip { min-height: 44px; min-width: 44px; padding: 0 13px; border-radius: 999px; border: 1px solid ${c.line}; background: transparent; color: ${c.soft}; font: inherit; font-size: 13px; }
  .score-on { background: ${c.button}; border-color: ${c.button}; color: ${c.buttonText}; font-weight: 700; }
  .score-chip:disabled { opacity: 0.35; }
  .score-play { flex: 1; }
  .score-scroller { overflow-x: auto; }
  .score-paper { color: ${c.ink}; }
  .score-paper .on, .score-paper .on * { fill: ${c.accent}; }
`;
