import Svg, { Circle, G, Path } from 'react-native-svg';
import { color } from './theme';

type Pose = 'stand' | 'sit' | 'kneel' | 'walk';

export function poseOf(text: string): Pose {
  if (text.startsWith('무릎')) return 'kneel';
  if (text.startsWith('앉')) return 'sit';
  if (text.startsWith('줄')) return 'walk';
  return 'stand';
}

// 원형 픽토그램: 머리 위치, 몸통, 팔, 다리
const FIGURES: Record<Pose, { head: [number, number]; torso: string; arms: string[]; legs: string }> = {
  stand: { head: [32, 10], torso: 'M32 22V36', arms: ['M31 23L23 36', 'M33 23L41 36'], legs: 'M30 39L28 57M34 39L36 57' },
  sit: { head: [27, 13], torso: 'M27 25V39', arms: ['M28 26L32 36L40 37'], legs: 'M28 41H43V57' },
  kneel: { head: [29, 17], torso: 'M29 29V44', arms: ['M30 31L37 37L43 30'], legs: 'M29 45L37 57H19' },
  walk: { head: [35, 10], torso: 'M34 22L31 36', arms: ['M33 24L24 31', 'M34 24L43 34'], legs: 'M30 39L21 57M31 39L41 47L43 57' },
};

export function PoseFigure({ pose }: { pose: string }) {
  const kind = poseOf(pose);
  const f = FIGURES[kind];
  const line = { stroke: color.card, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  return (
    <Svg width={72} height={72} viewBox="0 0 64 64" accessibilityLabel={`자세: ${pose}`}>
      <Circle cx={32} cy={32} r={31} fill={color.ink} />
      <G transform="translate(6.4 5.5) scale(0.8)">
        {kind === 'sit' && <Path d="M17 26V59M17 44H42M42 44V59" {...line} stroke={color.gold} strokeWidth={3.5} />}
        <Circle cx={f.head[0]} cy={f.head[1]} r={7} fill={color.card} />
        <Path d={f.torso} {...line} strokeWidth={12} />
        {f.arms.map((d) => <Path key={d} d={d} {...line} strokeWidth={5.5} />)}
        <Path d={f.legs} {...line} strokeWidth={7} />
      </G>
    </Svg>
  );
}
