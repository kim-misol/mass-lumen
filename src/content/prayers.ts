export type Prayer = { id: string; name: string; when: string; text?: string };

export const PRAYERS: Prayer[] = [
  { id: 'cross', name: '성호경', when: '기도를 시작하고 마칠 때 몸에 십자 모양을 그으며 바쳐요.', text: '(십자성호를 그으며)\n성부와 성자와 성령의 이름으로.\n아멘.' },
  { id: 'father', name: '주님의 기도', when: '예수님이 가르치신 기도예요. 미사 중 영성체 전에 함께 바쳐요.', text: '하늘에 계신 우리 아버지,\n아버지의 이름이 거룩히 빛나시며\n아버지의 나라가 오시며\n아버지의 뜻이 하늘에서와 같이\n땅에서도 이루어지소서!\n\n오늘 저희에게 일용할 양식을 주시고\n저희에게 잘못한 이를 저희가 용서하오니\n저희를 유혹에 빠지지 않게 하시고\n악에서 구하소서.\n아멘.' },
  { id: 'mary', name: '성모송', when: '성모님께 함께 기도해 달라고 청해요. 묵주기도에서 여러 번 바쳐요.', text: '은총이 가득하신 마리아님, 기뻐하소서!\n주님께서 함께 계시니 여인 중에 복되시며\n태중의 아들 예수님 또한 복되시나이다.\n\n천주의 성모 마리아님,\n이제와 저희 죽을 때에\n저희 죄인을 위하여 빌어주소서.\n아멘.' },
  { id: 'glory', name: '영광송', when: '삼위일체 하느님을 찬미하는 짧은 기도예요.' },
  { id: 'creed', name: '사도신경', when: '교회의 믿음을 고백해요. 세례 준비 때 익혀요.' },
  { id: 'meal', name: '식사 전후 기도', when: '음식을 주심에 감사드려요.' },
];
export const PRAYER_PLACEHOLDER = '(샘플) 아직 본문이 없어요. 직접 넣어 두면 여기에 보여요.';
export const PRAYER_INPUT_HINT = '기도문을 입력하거나 붙여 넣어 주세요.';
export const PRAYER_PRIVACY = '입력한 글은 이 기기에만 저장돼요. 앱을 지우면 함께 사라져요.';
