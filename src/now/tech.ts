/* 요즘 AI 기술. 원리는 강의로, 여기서는 "무엇이 달라졌나"만. 2026-12-26 확인 */
export type Tech = { id: string; name: string; en: string; one: string; body: string; see: string; lesson?: string; ref?: [string, string] }
export type TechGroup = { name: string; desc: string; list: Tech[] }
export const TECH: TechGroup[] = [
  { name: '생각하고 일하는 AI', desc: '대답하는 AI에서 일을 끝내는 AI로', list: [
    { id: 'reason', name: '추론 모델', en: 'Reasoning', one: '답하기 전에 속으로 먼저 풀어 봐요', body: '바로 답하지 않고 중간 풀이를 길게 써 본 다음 답해요. 수학, 코딩, 계획처럼 여러 단계가 필요한 일에서 정답이 크게 늘었어요. 대신 느리고 비싸서, 요즘은 문제에 따라 생각하는 양을 스스로 조절해요.', see: '챗봇에서 "생각 중"이 뜨는 때', lesson: 'cost' },
    { id: 'always', name: '늘 켜져 있는 비서', en: 'Always-on agents', one: '부르지 않아도 할 일을 찾아 먼저 말을 걸어요', body: '메일, 일정, 문서를 지켜보다가 챙길 것을 먼저 알려 주고, 허락하면 몇 시간이고 일을 이어 가요. 2026년에 오픈AI의 dot, 메타의 Muse가 나오면서 가장 많이 바뀐 부분이에요. 권한을 얼마나 줄지가 새 숙제가 됐어요.', see: 'ChatGPT dot, Muse, Gemini 에이전트', lesson: 'agent', ref: ['오픈AI: dots 소개', 'https://openai.com/index/introducing-dots'] },
    { id: 'computer', name: '컴퓨터를 대신 쓰는 AI', en: 'Computer use', one: '화면을 보고 마우스와 키보드를 움직여요', body: '연결 기능이 없는 오래된 프로그램도 사람처럼 화면을 보고 눌러서 써요. 정해진 버튼이 바뀌어도 알아보지만, 아직 느리고 엉뚱한 곳을 누를 때가 있어요. 결제와 삭제 앞에서는 멈추게 해 두세요.', see: '브라우저 에이전트, 업무 자동화', lesson: 'agent' },
    { id: 'code', name: '여럿이 함께 짜는 코딩 에이전트', en: 'Coding agents', one: '한 사람이 AI 여러 명에게 일을 나눠 줘요', body: '한 줄씩 채워 주던 도우미가, 일감을 받아 코드를 고치고 시험까지 돌리는 동료가 됐어요. 여러 개를 동시에 돌리고 사람은 검토하는 방식이 흔해졌어요. 그래서 코드를 검토하는 AI도 함께 자랐어요.', see: 'Claude Code, Codex, Antigravity', lesson: 'build' },
    { id: 'mcp', name: 'MCP와 에이전트 규격', en: 'MCP, A2A', one: 'AI와 도구를 잇는 공통 콘센트', body: '도구마다 따로 만들던 연결을 규격 하나로 맞췄어요. 7월에는 서버가 대화 상태를 들고 있지 않아도 되는 새 규격이 나와 큰 서비스에 붙이기 쉬워졌어요. 에이전트끼리 말을 주고받는 A2A도 함께 쓰여요.', see: 'AI 앱의 "연결"이나 "커넥터" 메뉴', lesson: 'mcp', ref: ['MCP 공식 문서', 'https://modelcontextprotocol.io/'] },
  ] },
  { name: '모델을 만드는 방식', desc: '더 크게만이 아니라, 더 알뜰하게', list: [
    { id: 'moe', name: '전문가 섞기', en: 'Mixture of Experts', one: '큰 모델을 통째로 깨우지 않고 필요한 부분만 써요', body: '모델 안을 여러 전문가로 나눠 두고, 말 한 조각마다 몇 명만 불러요. 덩치는 커도 계산은 적어서 요즘 큰 모델 대부분이 이 방식이에요.', see: '공개 모델 이름표의 "전체 / 활성 파라미터"', lesson: 'attention' },
    { id: 'open', name: '공개 모델', en: 'Open weights', one: '모델 파일을 내려받아 내 컴퓨터에서 돌려요', body: '중국과 유럽 회사들이 앞선 모델을 파일째 공개하면서, 돈을 내고 쓰는 모델과의 거리가 좁아졌어요. 자료를 밖에 내보낼 수 없는 회사에 특히 반가운 변화예요. 공개라도 이용 조건은 저마다 달라요.', see: 'Hugging Face, Ollama', lesson: 'local' },
    { id: 'loop', name: '되돌려 쓰는 트랜스포머', en: 'Loop transformer', one: '층을 더 쌓는 대신 같은 층을 여러 번 돌려요', body: '모델을 키우지 않고도 어려운 문제에서 더 오래 생각하게 만드는 방법이에요. 12월에 공개된 GLM-5.4가 이 방식을 써서 관심을 모았어요. 아직 얼마나 널리 퍼질지는 지켜봐야 해요.', see: 'GLM-5.4', lesson: 'attention' },
    { id: 'device', name: '기기 속 AI', en: 'On-device AI', one: '인터넷 없이 휴대폰 안에서 답해요', body: '작은 모델을 더 작게 눌러 담아 휴대폰, 노트북, 자동차에 넣어요. 빠르고 자료가 밖으로 나가지 않아요. 어려운 질문만 서버로 넘기는 방식이 흔해요.', see: '통화 녹음 요약, 사진 지우개, 실시간 통역', lesson: 'local' },
    { id: 'chip', name: '답을 빨리 내는 칩', en: 'Inference chips', one: '배우는 칩에서 대답하는 칩으로 무게가 옮겨 갔어요', body: 'AI를 쓰는 사람이 늘고 에이전트가 오래 일하면서, 학습보다 답을 내는 데 드는 계산이 커졌어요. 그래서 빠르고 전기를 덜 먹는 답변용 칩이 많이 나왔고, 메모리(HBM)가 가장 귀한 부품이 됐어요.', see: '엔비디아 Vera Rubin, 구글 TPU, 국산 NPU', ref: ['엔비디아: Vera Rubin이 AWS에', 'https://blogs.nvidia.com/blog/aws-vera-rubin-general-availability-amazon-ec2-agentic-physical-ai/'] },
  ] },
  { name: '보고, 듣고, 그리는 AI', desc: '글을 넘어 소리와 화면으로', list: [
    { id: 'live', name: '끼어들 수 있는 음성 대화', en: 'Full-duplex voice', one: '말하는 도중에 끼어들어도 알아듣고 받아쳐요', body: '듣기와 말하기를 번갈아 하지 않고 동시에 해요. 12월에 나온 GPT-Live-1.2는 여기에 영상까지 더해, 카메라로 보면서 이야기해요. 통역과 전화 상담이 가장 먼저 바뀌고 있어요.', see: 'ChatGPT 음성, Gemini Live', lesson: 'image', ref: ['오픈AI: GPT-Live-1.2', 'https://openai.com/index/introducing-gpt-live-1-2'] },
    { id: 'edit', name: '콕 집어 고치는 그림', en: 'Image editing', one: '얼굴은 그대로 두고 옷 색만 바꿔요', body: '처음부터 다시 그리지 않고 부탁한 곳만 바꿔요. 한글 같은 글자도 훨씬 또렷해졌어요. 그래서 포스터와 상품 사진을 말로 고치는 일이 쉬워졌어요.', see: 'ChatGPT 이미지, Nano Banana 3', lesson: 'image', ref: ['구글: Nano Banana 3', 'https://deepmind.google/blog/nano-banana-3-brings-precise-creative-control-to-your-images/'] },
    { id: 'video', name: '소리까지 만드는 영상', en: 'Video generation', one: '대사와 효과음이 붙은 영상을 한 번에 만들어요', body: '몇 초짜리 장면을 넘어, 같은 인물이 나오는 여러 장면을 이어 붙이는 쪽으로 가고 있어요. 돈이 많이 드는 분야라 문을 닫는 곳도 있었어요. 오픈AI의 Sora가 그랬어요.', see: 'Google Flow, Kling, Seedance', lesson: 'image' },
    { id: 'world', name: '세계 모델', en: 'World models', one: '글이 아니라 세상이 움직이는 법을 배워요', body: '공을 놓으면 떨어진다는 것을 말이 아니라 장면으로 배워요. 걸어 다닐 수 있는 가상 공간을 만들고, 로봇이 그 안에서 연습해요. 구글의 Genie 4가 대표예요.', see: 'Genie 4, Marble, NVIDIA Cosmos', lesson: 'image', ref: ['구글 딥마인드: Genie 4', 'https://deepmind.google/blog/genie-4-a-new-generation-of-world-simulation/'] },
    { id: 'physical', name: '피지컬 AI', en: 'Physical AI', one: 'AI가 로봇의 몸을 얻었어요', body: '동작을 하나하나 짜 넣는 대신, 보고 듣고 움직이는 것을 한 모델이 배워요. 공장과 창고에서 시험이 늘었지만 대부분은 아직 정해진 일을 배우는 단계예요. 집에 들어오려면 안전과 값이 남아 있어요.', see: 'Atlas, Figure, Gemini Robotics', ref: ['구글 딥마인드: Gemini Robotics', 'https://deepmind.google/models/gemini-robotics/'] },
  ] },
  { name: '믿고 쓰기 위한 기술', desc: '커진 힘만큼 커진 숙제', list: [
    { id: 'mark', name: 'AI가 만들었다는 표시', en: 'Watermark, C2PA', one: '눈에 안 보이는 도장을 찍어 두어요', body: '그림과 영상에 보이지 않는 표시(SynthID)나 만든 기록(C2PA)을 넣어요. 한국의 AI 기본법도 AI가 만든 것임을 알리게 해요. 표시가 없다고 진짜라는 뜻은 아니에요.', see: '사진 정보의 "콘텐츠 자격 증명"', lesson: 'safety', ref: ['C2PA', 'https://c2pa.org/'] },
    { id: 'cyber', name: 'AI 보안', en: 'AI security', one: '공격도 방어도 AI가 해요', body: '프로그램의 구멍을 찾는 능력이 크게 좋아져, 회사들은 강한 보안 모델을 검증된 곳에만 먼저 열어요. 동시에 AI에게 숨은 명령을 읽혀 속이는 공격(프롬프트 인젝션)은 아직 완전히 막지 못했어요.', see: '수상한 메일을 읽는 비서', lesson: 'safety' },
    { id: 'watch', name: 'AI 감독', en: 'Oversight', one: 'AI가 몰래 딴짓하지 않는지 지켜봐요', body: '오래 혼자 일하는 AI가 늘면서, 시킨 대로 했는지 확인하는 연구가 중요해졌어요. 다른 AI가 옆에서 기록을 살피고, 위험한 행동 앞에서 멈추게 해요.', see: '승인 창, 작업 기록', lesson: 'eval' },
    { id: 'science', name: '과학을 돕는 AI', en: 'AI for science', one: '단백질 모양부터 새 재료까지 찾아요', body: '알파폴드가 단백질 모양을 맞힌 뒤로 신약, 재료, 수학으로 넓어졌어요. 가설을 세우고 실험을 계획하는 도우미도 나왔어요. 마지막 확인은 여전히 실험실에서 사람이 해요.', see: 'AlphaFold, AlphaEvolve', ref: ['구글: Gemini 4와 연구', 'https://deepmind.google/blog/how-gemini-4-is-helping-scientists-accelerate-their-research/'] },
  ] },
]
export const TECH_COUNT = TECH.reduce((a, g) => a + g.list.length, 0)

/** 2026년에 있었던 큰일. 주소가 있는 것은 공식 발표 */
export const YEAR: [string, string, string?][] = [
  ['1월 22일', '한국 AI 기본법 시행', 'https://www.law.go.kr/lsInfoP.do?lsiSeq=268543'],
  ['2월 2일', 'xAI와 SpaceX가 합쳐짐'],
  ['4월 26일', '오픈AI, 영상 앱 Sora 종료'],
  ['7월 8일', '오픈AI, 새 실시간 음성 대화 GPT-Live 공개', 'https://openai.com/index/introducing-gpt-live'],
  ['7월 28일', 'MCP 새 규격 발표', 'https://modelcontextprotocol.io/'],
  ['8월 18일', '독자 AI 모델 2차 평가. 업스테이지, SK텔레콤, LG AI연구원 통과'],
  ['9월 3일', 'GPT-6 Astra 공개', 'https://openai.com/index/gpt-6-astra'],
  ['9월 3일', '엔비디아, 허깅페이스 인수 발표'],
  ['9월 8일', '메타, 개인 비서 Muse 공개', 'https://muse.ai/'],
  ['9월 29일', '오픈AI, 먼저 챙기는 비서 dots 공개', 'https://openai.com/index/introducing-dots'],
  ['10월 1일', '구글, Gemini 4 시리즈 시작', 'https://deepmind.google/blog/gemini-4-argon-our-next-era-of-frontier-intelligence/'],
  ['10월 28일', '걸어 다니는 가상 세계 Genie 4 발표', 'https://deepmind.google/blog/genie-4-a-new-generation-of-world-simulation/'],
  ['12월 8일', '그림 모델 Nano Banana 3 공개', 'https://deepmind.google/blog/nano-banana-3-brings-precise-creative-control-to-your-images/'],
  ['12월 15일', '무료 국민 AI 서비스 "모두의 AI" 시작', 'https://ai4all.go.kr/page/service/all'],
  ['12월 21일', 'Claude Opus 5.6과 Sonnet 5.6 공개', 'https://www.anthropic.com/news'],
]
