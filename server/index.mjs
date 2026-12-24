import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '../dist');

const app = express();
const PORT = Number(process.env.PORT || 3001);
const DEFAULT_MODEL = (process.env.GEMINI_MODEL || 'gemini-3.1-pro-preview').trim();
const THINKING_LEVEL = (process.env.GEMINI_THINKING_LEVEL || 'HIGH').trim().toUpperCase();
const IMAGE_MODEL = (process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image').trim();
const IMAGE_PRO_MODEL = (process.env.GEMINI_IMAGE_PRO_MODEL || 'gemini-3-pro-image').trim();
const DAILY_RENDER_LIMIT = Math.max(1, Number(process.env.DAILY_RENDER_LIMIT || 30));
const DAILY_ANALYZE_LIMIT = Math.max(1, Number(process.env.DAILY_ANALYZE_LIMIT || 20));
const DAILY_EDIT_LIMIT = Math.max(1, Number(process.env.DAILY_EDIT_LIMIT || 50));
const ACCESS_PIN = (process.env.ACCESS_PIN || '').trim();
const RETRYABLE_FALLBACK_STATUSES = new Set([400, 404, 429, 503]);

const ALLOWED_WALL_MATERIALS = [
  'warm-white',
  'light-gray',
  'beige',
  'point-sage',
  'point-navy',
  'point-terracotta',
];
const ALLOWED_FLOOR_MATERIALS = [
  'beige-porcelain',
  'natural-wood',
  'walnut-wood',
  'herringbone',
  'light-marble',
  'gray-tile',
  'black-porcelain',
  'terrazzo-tile',
  'wood-tile',
  'hexa-tile',
];

const FALLBACK_MODELS = [
  'gemini-3.1-pro-preview',
  'gemini-pro-latest',
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
];
const IMAGE_FALLBACK_MODELS = [
  'gemini-3-pro-image',
  'gemini-3-pro-image-preview',
  'gemini-3.1-flash-image',
  'gemini-3.1-flash-image-preview',
];

/** 한국 표준시(KST, UTC+9) 기준 YYYY-MM-DD 날짜 키 반환 (매일 한국 자정 초기화) */
function getKstDateKey() {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// 일일 실사 렌더링 및 AI 도면 분석 횟수 추적 (한국 자정마다 자동 리셋)
let renderQuotaState = {
  dateKey: getKstDateKey(),
  used: 0,
};
let analyzeQuotaState = {
  dateKey: getKstDateKey(),
  used: 0,
};
let editQuotaState = {
  dateKey: getKstDateKey(),
  used: 0,
};

function getRenderQuota() {
  const today = getKstDateKey();
  if (renderQuotaState.dateKey !== today) {
    renderQuotaState = { dateKey: today, used: 0 };
  }
  return {
    limit: DAILY_RENDER_LIMIT,
    used: renderQuotaState.used,
    remaining: Math.max(0, DAILY_RENDER_LIMIT - renderQuotaState.used),
  };
}

function getAnalyzeQuota() {
  const today = getKstDateKey();
  if (analyzeQuotaState.dateKey !== today) {
    analyzeQuotaState = { dateKey: today, used: 0 };
  }
  return {
    limit: DAILY_ANALYZE_LIMIT,
    used: analyzeQuotaState.used,
    remaining: Math.max(0, DAILY_ANALYZE_LIMIT - analyzeQuotaState.used),
  };
}

function getEditQuota() {
  const today = getKstDateKey();
  if (editQuotaState.dateKey !== today) {
    editQuotaState = { dateKey: today, used: 0 };
  }
  return {
    limit: DAILY_EDIT_LIMIT,
    used: editQuotaState.used,
    remaining: Math.max(0, DAILY_EDIT_LIMIT - editQuotaState.used),
  };
}

app.use(express.json({ limit: '25mb' }));

app.get('/api/health', (_req, res) => {
  const renderQuota = getRenderQuota();
  const analyzeQuota = getAnalyzeQuota();
  res.json({
    ok: true,
    hasApiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
    model: DEFAULT_MODEL,
    imageModel: IMAGE_MODEL,
    imageProModel: IMAGE_PRO_MODEL,
    thinkingLevel: THINKING_LEVEL,
    dailyRenderLimit: renderQuota.limit,
    dailyRenderRemaining: renderQuota.remaining,
    dailyAnalyzeLimit: analyzeQuota.limit,
    dailyAnalyzeRemaining: analyzeQuota.remaining,
    pinRequired: Boolean(ACCESS_PIN),
  });
});

function buildSystemPrompt(ceilingHeightMm, userNote, answers, previousProject) {
  const answersText =
    Array.isArray(answers) && answers.length > 0
      ? `\n\n[사용자가 추가로 알려준 실제 치수/보정 정보]\n${answers
          .map((a) => `- ${a.question} => 사용자 답변: ${a.answer}`)
          .join('\n')}\n위 사용자 답변을 최우선으로 반영해 치수와 축척(calibration)을 정확히 재조정하세요.`
      : '';

  const prevText = previousProject
    ? `\n\n[이전 초안 요약 참고]\n방 ${previousProject.rooms?.length || 0}개, 벽 ${previousProject.walls?.length || 0}개`
    : '';

  return `당신은 아파트 및 주택 평면도 이미지를 픽셀 수준으로 정밀하게 해독하는 건축 CAD 전문 AI입니다.

[가장 중요한 좌표 규칙: 이미지 정규화 좌표 0~1000 사용]
- 절대 머릿속으로 mm 좌표를 대충 추정하지 마세요!
- 모든 벽의 시작점/끝점과 방의 꼭짓점은 **업로드된 이미지 자체의 정규화 좌표 (nx, ny)**로 출력하세요.
  - nx: 이미지 왼쪽 끝 = 0, 오른쪽 끝 = 1000
  - ny: 이미지 위쪽 끝 = 0, 아래쪽 끝 = 1000
- 도면에서 가장 선명하게 읽히는 대표 치수 1개(예: 거실 가로 4800mm)의 양 끝점을 calibration.p1, calibration.p2 (nx, ny)와 realLengthMm으로 정확히 표시하세요. 서버가 이 기준선으로 모든 좌표를 오차 없이 mm로 자동 환산합니다.

[누락 방지 필수 규칙]
1. **외벽 완전 폐합**: 집 전체를 감싸는 외벽(좌측, 우측, 상단, 하단, 돌출된 욕실/발코니, 우측/좌측 사선 외벽)을 **단 한 면도 빠뜨리지 말고** 모두 벽으로 연결해 완전히 닫힌 외곽을 만드세요. (공용 계단실·엘리베이터는 제외하고 전용 세대 내부만 추적)
2. **모든 내부 구획 벽**: 거실, 안방, 안방 확장, 침실(방2, 방3, 방4 등), 주방, 복도, 욕실(부부욕실/공용욕실), 드레스룸, 발코니, 다용도실, 현관을 나누는 내부 벽을 빠짐없이 추적하세요. (일반 아파트 기준 최소 20~35개의 벽이 나와야 정상입니다.)
3. **사선 외벽 정확히 추적**: 기울어진 사선 외벽이 있으면 시작점(nx, ny)과 끝점(nx, ny)의 실제 기울기를 그대로 따르세요.
4. **벽 끝점 일치**: 교차하거나 만나는 벽의 끝점 (nx, ny) 좌표를 정확히 같은 값으로 맞추세요.
5. **개구부(문·창문·미닫이문)**:
   - 벽의 start→end 방향 비율 offsetRatio (0.15 ~ 0.85)로 위치를 지정하세요.
   - type: "door" | "window" | "sliding_door"
   - widthMm, heightMm, sillHeightMm을 건축 표준(문: 폭900/높이2100/하단0, 거실창: 폭3200~3800/높이2100/하단100, 방창: 폭1400~2000/높이1300~1600/하단600~900)에 맞게 넣으세요.
6. **방 다각형(rooms)**: 세대 내 모든 방·거실·주방/복도·욕실·발코니·현관을 다각형(polygon)으로 빠짐없이 포함하고, 치수가 가려져 추정된 방 이름 뒤에는 "(추정)"을 붙이세요.
7. **질문(questions)**: 도면에서 가구에 가려졌거나 흐려서 확실치 않은 치수만 최대 4개의 쉬운 한국어 질문으로 정리하세요.
8. materialId는 ${ALLOWED_WALL_MATERIALS.map((m) => `'${m}'`).join(' | ')} 중 하나, floorMaterialId는 ${ALLOWED_FLOOR_MATERIALS.map((m) => `'${m}'`).join(' | ')} 중 하나를 쓰세요. (예: 욕실·현관·발코니는 'gray-tile'·'terrazzo-tile'·'hexa-tile'·'wood-tile' 등 공간에 어울리는 타일 추천)

[출력 JSON 형식 - 순수 JSON만 반환]
{
  "summary": "인식된 방 개수와 주요 특징을 쉬운 한국어 1~2문장으로 요약",
  "calibration": {
    "label": "거실 가로",
    "p1": { "nx": 322, "ny": 612 },
    "p2": { "nx": 550, "ny": 612 },
    "realLengthMm": 4800
  },
  "questions": [
    {
      "id": "q1",
      "targetRoomName": "방2 (추정)",
      "question": "방2 세로 길이가 가구에 가려져 있어 도면 비율로 추정했어. 실제 치수를 알면 알려줄래?",
      "estimatedText": "약 2700 x 5470mm"
    }
  ],
  "walls": [
    {
      "id": "w_1",
      "start": { "nx": 64, "ny": 278 },
      "end": { "nx": 64, "ny": 774 },
      "thicknessMm": 200,
      "materialId": "warm-white",
      "openings": [
        {
          "id": "op_1",
          "type": "window",
          "offsetRatio": 0.5,
          "widthMm": 1600,
          "heightMm": 1400,
          "sillHeightMm": 750
        }
      ]
    }
  ],
  "rooms": [
    {
      "id": "r_1",
      "name": "거실",
      "polygon": [
        { "nx": 322, "ny": 612 },
        { "nx": 550, "ny": 612 },
        { "nx": 550, "ny": 910 },
        { "nx": 322, "ny": 910 }
      ],
      "floorMaterialId": "beige-porcelain"
    }
  ]
}${userNote ? `\n\n[사용자 추가 메모]\n${userNote}` : ''}${answersText}${prevText}`;
}

/**
 * 0~1000 정규화 이미지 좌표를 calibration 기준선으로 정확한 mm 좌표로 변환하고
 * 가까운 벽 끝점을 자동 자석 스냅해 3D 틈을 제거합니다.
 */
function convertNormalizedToProject(parsed, imageWidth, imageHeight, fallbackCeiling = 2300) {
  const imgW = Math.max(100, Number(imageWidth) || 1000);
  const imgH = Math.max(100, Number(imageHeight) || 1000);

  const rawWalls = Array.isArray(parsed?.walls) ? parsed.walls : [];
  const rawRooms = Array.isArray(parsed?.rooms) ? parsed.rooms : [];

  // 1. 픽셀 -> mm 축척(mmPerPixel) 계산
  let mmPerPixel = 14000 / imgW; // fallback: 전체 폭 약 14m
  const cal = parsed?.calibration;
  if (cal?.p1 && cal?.p2 && Number(cal.realLengthMm) >= 500) {
    const px1 = ((Number(cal.p1.nx) || 0) / 1000) * imgW;
    const py1 = ((Number(cal.p1.ny) || 0) / 1000) * imgH;
    const px2 = ((Number(cal.p2.nx) || 0) / 1000) * imgW;
    const py2 = ((Number(cal.p2.ny) || 0) / 1000) * imgH;
    const pixDist = Math.hypot(px2 - px1, py2 - py1);
    if (pixDist >= 15) {
      mmPerPixel = Number(cal.realLengthMm) / pixDist;
    }
  }

  // 2. 전체 벽/방의 최소 픽셀 좌표를 원점 (0, 0)으로 설정
  let minPxX = Infinity;
  let minPxY = Infinity;
  const collectPt = (pt) => {
    if (!pt) return;
    const px = ((Number(pt.nx) || 0) / 1000) * imgW;
    const py = ((Number(pt.ny) || 0) / 1000) * imgH;
    if (px < minPxX) minPxX = px;
    if (py < minPxY) minPxY = py;
  };
  for (const w of rawWalls) {
    collectPt(w?.start);
    collectPt(w?.end);
  }
  for (const r of rawRooms) {
    if (Array.isArray(r?.polygon)) {
      for (const p of r.polygon) collectPt(p);
    }
  }
  if (!Number.isFinite(minPxX)) minPxX = 0;
  if (!Number.isFinite(minPxY)) minPxY = 0;

  const toMm = (pt) => {
    const px = ((Number(pt?.nx) || 0) / 1000) * imgW;
    const py = ((Number(pt?.ny) || 0) / 1000) * imgH;
    return {
      x: Math.round((px - minPxX) * mmPerPixel),
      y: Math.round((py - minPxY) * mmPerPixel),
    };
  };

  // 3. 벽체 변환
  const walls = rawWalls
    .filter((w) => w?.start && w?.end)
    .map((w, idx) => {
      const start = toMm(w.start);
      const end = toMm(w.end);
      const wallLen = Math.hypot(end.x - start.x, end.y - start.y);

      const openings = Array.isArray(w.openings)
        ? w.openings
            .map((op, oIdx) => {
              const type = ['door', 'window', 'sliding_door'].includes(op?.type)
                ? op.type
                : 'door';
              const ratio =
                typeof op.offsetRatio === 'number'
                  ? Math.max(0.08, Math.min(0.92, op.offsetRatio))
                  : 0.5;
              const defaultW = type === 'door' ? 900 : type === 'sliding_door' ? 1600 : 1500;
              const widthMm = Math.max(
                450,
                Math.min(wallLen - 120, Math.round(Number(op.widthMm) || defaultW))
              );
              const rawOffset =
                typeof op.offsetRatio === 'number'
                  ? ratio * wallLen
                  : Number(op.offsetMm) || wallLen / 2;
              const offsetMm = Math.max(
                widthMm / 2 + 60,
                Math.min(wallLen - widthMm / 2 - 60, Math.round(rawOffset))
              );
              const defaultH = type === 'window' ? 1400 : 2100;
              const defaultSill = type === 'window' ? 800 : 0;

              return {
                id: String(op.id || `op_${idx}_${oIdx}`),
                type,
                offsetMm: Math.round(offsetMm),
                widthMm: Math.round(widthMm),
                heightMm: Math.max(600, Math.min(2400, Math.round(Number(op.heightMm) || defaultH))),
                sillHeightMm: Math.max(
                  0,
                  Math.min(1600, Math.round(Number(op.sillHeightMm ?? defaultSill)))
                ),
              };
            })
            .filter(() => wallLen >= 600)
        : [];

      return {
        id: String(w.id || `w_${idx + 1}`),
        start,
        end,
        thicknessMm: Math.max(100, Math.min(300, Math.round(Number(w.thicknessMm) || 150))),
        materialId: ALLOWED_WALL_MATERIALS.includes(w.materialId)
          ? w.materialId
          : 'warm-white',
        openings,
      };
    })
    .filter((w) => Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y) >= 180);

  // 4. 가까운 벽 끝점 자동 클러스터 스냅 (130mm 이내 끝점을 정확히 일치시킴)
  const SNAP_MM = 130;
  const anchors = [];
  const snapPt = (p) => {
    for (const a of anchors) {
      if (Math.hypot(p.x - a.x, p.y - a.y) <= SNAP_MM) {
        return { x: a.x, y: a.y };
      }
    }
    anchors.push({ x: p.x, y: p.y });
    return p;
  };
  for (const w of walls) {
    w.start = snapPt(w.start);
    w.end = snapPt(w.end);
  }

  // 4-B. T자 교차점 자동 벽 분할: 긴 외벽이 여러 방에 걸쳐 하나로 합쳐지지 않도록 방 경계마다 분할
  const allEndpoints = [];
  for (const w of walls) {
    allEndpoints.push(w.start, w.end);
  }
  const splitWalls = [];
  for (const w of walls) {
    const dx = w.end.x - w.start.x;
    const dy = w.end.y - w.start.y;
    const len = Math.hypot(dx, dy);
    if (len < 600) {
      splitWalls.push(w);
      continue;
    }
    const ux = dx / len;
    const uy = dy / len;
    const cuts = [];
    for (const pt of allEndpoints) {
      const t = (pt.x - w.start.x) * ux + (pt.y - w.start.y) * uy;
      if (t <= 220 || t >= len - 220) continue;
      const px = w.start.x + ux * t;
      const py = w.start.y + uy * t;
      if (Math.hypot(pt.x - px, pt.y - py) <= 120) {
        if (!cuts.some((c) => Math.abs(c - t) < 200)) {
          cuts.push(Math.round(t));
        }
      }
    }
    if (cuts.length === 0) {
      splitWalls.push(w);
      continue;
    }
    cuts.sort((a, b) => a - b);
    const stops = [0, ...cuts, Math.round(len)];
    for (let i = 0; i < stops.length - 1; i++) {
      const sOff = stops[i];
      const eOff = stops[i + 1];
      const segLen = eOff - sOff;
      if (segLen < 180) continue;
      const segStart = {
        x: Math.round(w.start.x + ux * sOff),
        y: Math.round(w.start.y + uy * sOff),
      };
      const segEnd = {
        x: Math.round(w.start.x + ux * eOff),
        y: Math.round(w.start.y + uy * eOff),
      };
      const segOpenings = (w.openings || [])
        .filter((op) => op.offsetMm >= sOff && op.offsetMm <= eOff)
        .map((op) => {
          const localOff = Math.round(op.offsetMm - sOff);
          const safeW = Math.min(op.widthMm, segLen - 100);
          return {
            ...op,
            widthMm: Math.max(400, safeW),
            offsetMm: Math.max(
              safeW / 2 + 40,
              Math.min(segLen - safeW / 2 - 40, localOff)
            ),
          };
        })
        .filter(() => segLen >= 550);

      splitWalls.push({
        ...w,
        id: `${w.id}_s${i + 1}`,
        start: segStart,
        end: segEnd,
        openings: segOpenings,
      });
    }
  }
  walls.length = 0;
  walls.push(...splitWalls);

  // 5. 방 다각형 변환
  const rooms = rawRooms
    .filter((r) => Array.isArray(r?.polygon) && r.polygon.length >= 3)
    .map((r, idx) => ({
      id: String(r.id || `r_${idx + 1}`),
      name: String(r.name || `방 ${idx + 1}`),
      polygon: r.polygon.map((p) => snapPt(toMm(p))),
      floorMaterialId: ALLOWED_FLOOR_MATERIALS.includes(
        r.floorMaterialId
      )
        ? r.floorMaterialId
        : 'natural-wood',
    }));

  const pixelsPerMm = 1 / mmPerPixel;
  const underlayAlignment = {
    offsetXMm: Math.round(-minPxX * mmPerPixel),
    offsetYMm: Math.round(-minPxY * mmPerPixel),
    pixelsPerMm,
  };

  return {
    underlayAlignment,
    project: {
      version: '1.0',
      meta: {
        name: 'AI 자동 변환 3D 도면',
        unit: 'mm',
        ceilingHeightMm: Math.max(1800, Math.min(5000, Math.round(Number(fallbackCeiling) || 2300))),
        scalePixelPerMm: Number(pixelsPerMm.toFixed(6)),
        underlayOpacity: 0.4,
      },
      walls,
      rooms,
      furniture: [],
    },
  };
}

app.post('/api/analyze-floorplan', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(400).json({
        error: 'MISSING_API_KEY',
        message:
          '아직 Gemini API 키가 설정되지 않았어. 프로젝트 폴더의 .env 파일에 GEMINI_API_KEY를 입력한 뒤 서버를 다시 시작해 줘!',
      });
    }

    if (ACCESS_PIN) {
      const providedPin = String(req.headers['x-access-pin'] || req.body?.pin || '').trim();
      if (providedPin !== ACCESS_PIN) {
        return res.status(401).json({
          error: 'INVALID_PIN',
          message: '접속 PIN 번호가 올바르지 않아. PIN을 확인해 줘.',
        });
      }
    }

    const analyzeQuota = getAnalyzeQuota();
    if (analyzeQuota.remaining <= 0) {
      return res.status(429).json({
        error: 'DAILY_ANALYZE_LIMIT_EXCEEDED',
        message: `오늘의 AI 도면 자동 분석 횟수(${analyzeQuota.limit}회)를 모두 사용했어. 한국 시간 자정에 다시 초기화돼!`,
      });
    }

    const {
      imageBase64,
      mimeType,
      imageWidth,
      imageHeight,
      ceilingHeightMm,
      userNote,
      answers,
      previousProject,
    } = req.body || {};

    if (!imageBase64 || !mimeType) {
      return res.status(400).json({
        error: 'INVALID_IMAGE',
        message: '도면 이미지 데이터가 비어 있어. 이미지를 다시 올려줘.',
      });
    }

    const cleanBase64 = imageBase64.includes(',')
      ? imageBase64.split(',')[1]
      : imageBase64;

    const prompt = buildSystemPrompt(
      ceilingHeightMm || 2300,
      userNote,
      answers,
      previousProject
    );

    const modelsToTry = [
      DEFAULT_MODEL,
      ...FALLBACK_MODELS.filter((m) => m !== DEFAULT_MODEL),
    ];

    let response = null;
    let usedModel = DEFAULT_MODEL;
    let lastErrText = '';

    for (const modelName of modelsToTry) {
      usedModel = modelName;
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        modelName
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const generationConfig = {
        temperature: 0.15,
        responseMimeType: 'application/json',
      };
      if (modelName.includes('gemini-3.1-pro')) {
        generationConfig.thinkingConfig = { thinkingLevel: THINKING_LEVEL };
      }

      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType,
                    data: cleanBase64,
                  },
                },
              ],
            },
          ],
          generationConfig,
        }),
      });

      if (response.ok) break;
      lastErrText = await response.text();
      console.warn(
        `[analyze-floorplan] 모델 ${modelName} 실패 (HTTP ${response.status}), 예비 모델 확인`
      );
      if (!RETRYABLE_FALLBACK_STATUSES.has(response.status)) break;
    }

    if (!response || !response.ok) {
      return res.status(502).json({
        error: 'GEMINI_API_ERROR',
        message: `AI 도면 분석 호출에 실패했어 (HTTP ${response?.status ?? 500}, 모델: ${usedModel}).`,
        details: lastErrText.slice(0, 500),
      });
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return res.status(502).json({
        error: 'EMPTY_AI_RESPONSE',
        message: 'AI가 도면 분석 결과를 돌려주지 않았어. 다시 시도해 줘.',
      });
    }

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const match = rawText.match(/\{[\s\S]*\}/);
      if (!match) {
        return res.status(502).json({
          error: 'INVALID_JSON',
          message: 'AI 응답 형식을 읽지 못했어. 한 번 더 시도해 줘.',
        });
      }
      parsed = JSON.parse(match[0]);
    }

    const { project, underlayAlignment } = convertNormalizedToProject(
      parsed,
      imageWidth,
      imageHeight,
      ceilingHeightMm || 2300
    );

    if (project.walls.length === 0) {
      return res.status(422).json({
        error: 'NO_WALLS_FOUND',
        message: '도면에서 벽 구조를 찾지 못했어. 조금 더 선명한 평면도 이미지로 시도해 줘.',
      });
    }

    const questions = Array.isArray(parsed.questions)
      ? parsed.questions.slice(0, 5).map((q, i) => ({
          id: String(q.id || `q_${i + 1}`),
          targetRoomName: String(q.targetRoomName || '공간'),
          question: String(q.question || ''),
          estimatedText: String(q.estimatedText || ''),
        }))
      : [];

    analyzeQuotaState.used += 1;
    const updatedAnalyzeQuota = getAnalyzeQuota();

    return res.json({
      usedModel,
      summary:
        parsed.summary ||
        `벽 ${project.walls.length}개와 방 ${project.rooms.length}개를 자동으로 3D 변환했어!`,
      underlayAlignment,
      questions,
      project,
      dailyAnalyzeLimit: updatedAnalyzeQuota.limit,
      dailyAnalyzeRemaining: updatedAnalyzeQuota.remaining,
    });
  } catch (err) {
    console.error('[analyze-floorplan error]', err);
    return res.status(500).json({
      error: 'SERVER_ERROR',
      message: '도면 분석 중 서버 오류가 발생했어.',
    });
  }
});

app.post('/api/render-photoreal', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(400).json({
        error: 'MISSING_API_KEY',
        message: 'Gemini API 키가 설정되지 않았어. .env 파일에 GEMINI_API_KEY를 입력해 줘.',
      });
    }

    if (ACCESS_PIN) {
      const providedPin = String(req.headers['x-access-pin'] || req.body?.pin || '').trim();
      if (providedPin !== ACCESS_PIN) {
        return res.status(401).json({
          error: 'INVALID_PIN',
          message: '접속 PIN 번호가 올바르지 않아. PIN을 확인해 줘.',
        });
      }
    }

    const quota = getRenderQuota();
    if (quota.remaining <= 0) {
      return res.status(429).json({
        error: 'DAILY_LIMIT_EXCEEDED',
        message: `오늘의 AI 실사 렌더링 횟수(${quota.limit}회)를 모두 사용했어. 내일 다시 초기화돼!`,
      });
    }

    const {
      snapshotBase64,
      snapshotMimeType,
      quality,
      styleMemo,
      wallSummary,
      floorSummary,
      lightingLabel,
      ceilingHeightMm,
      roomName,
      furnitureSummary,
      cameraMode,
    } = req.body || {};

    if (!snapshotBase64) {
      return res.status(400).json({
        error: 'MISSING_SNAPSHOT',
        message: '3D 화면 스냅샷이 비어 있어. 다시 시도해 줘.',
      });
    }

    const renderQuality = quality === 'final' ? 'final' : 'draft';
    const imageSize = renderQuality === 'final' ? '2K' : '512px';
    const inputMime =
      snapshotMimeType === 'image/jpeg' || snapshotBase64.startsWith('data:image/jpeg')
        ? 'image/jpeg'
        : 'image/png';

    const cleanBase64 = snapshotBase64.includes(',')
      ? snapshotBase64.split(',')[1]
      : snapshotBase64;

    const isEyeLevel = cameraMode === 'eye_level';

    const renderPrompt = isEyeLevel
      ? `You are a world-class Korean architectural interior photographer.
Transform the attached eye-level 3D viewport screenshot into a genuine, ultra-photorealistic real-life apartment interior photograph.

[CRITICAL RULES FOR REAL INTERIOR PHOTOGRAPH]
1. STRICTLY preserve the EXACT camera angle, room proportions, wall positions (including slanted walls), window/door placements, and furniture layout shown in the 3D screenshot.
2. Render as a REAL full-scale lived-in Korean luxury apartment interior — NOT a miniature model, NOT a dollhouse.
3. Add realistic ceiling finish with recessed LED downlights, crisp baseboard molding, natural daylight streaming through windows with realistic city/sky view outside, realistic wood grain / porcelain tile / silk wallpaper / fabric textures, and natural soft shadows.
4. Faithfully render each placed furniture item's exact designer silhouette, upholstery, wood grain, and lighting style listed in [FINISHES & CONDITIONS] below.
5. Remove all 3D grid lines and dark viewport background.

[FINISHES & CONDITIONS]
- Space: ${roomName || '한국 아파트 실내'}
- Ceiling height: ${ceilingHeightMm || 2300}mm
- Wall finish: ${wallSummary || '웜화이트 실크벽지'}
- Floor finish: ${floorSummary || '내추럴 강마루 / 베이지 포세린 타일'}
- Lighting: ${lightingLabel || '주백색 (4200K 자연광)'}
- Furniture: ${furnitureSummary || '3D 화면에 배치된 가구 유지'}
- Style memo: ${styleMemo || '화이트 우드 모던 미니멀, 따뜻한 자연채광과 매립 LED 조명'}

Output a single high-resolution photorealistic interior photograph.`
      : `You are a world-class architectural 3D cutaway visualization artist.
Transform the attached top-down/isometric 3D apartment floorplan screenshot into a clean, ultra-photorealistic 3D architectural cutaway floorplan render (like a luxury Korean apartment brochure 3D floorplan).

[CRITICAL RULES FOR 3D CUTAWAY FLOORPLAN]
1. NEVER place the floorplan inside another room! NEVER add outer background walls, background windows, ceiling, or a room surrounding the floorplan!
2. Keep the entire surrounding background outside the apartment exterior walls as a clean, uniform, seamless soft neutral studio backdrop (soft light gray or matte studio backdrop) with only a subtle soft drop shadow under the apartment exterior walls.
3. STRICTLY preserve the EXACT camera angle, exterior wall footprint (including slanted walls), interior partitions, window/door positions, and furniture layout from the 3D screenshot.
4. Make all interior rooms look ultra-photorealistic inside the cutaway: real wood planks, porcelain tiles, realistic sofas/beds/tables/kitchen cabinets, crisp white cut wall top edges, and warm natural interior lighting.
5. Remove all 3D grid lines completely.

[FINISHES & CONDITIONS]
- Space: ${roomName || '한국 아파트 전체 평면도'}
- Ceiling height: ${ceilingHeightMm || 2300}mm
- Wall finish: ${wallSummary || '웜화이트 실크벽지'}
- Floor finish: ${floorSummary || '내추럴 강마루 / 베이지 포세린 타일'}
- Lighting: ${lightingLabel || '주백색 (4200K 자연광)'}
- Furniture: ${furnitureSummary || '3D 화면에 배치된 가구 유지'}
- Style memo: ${styleMemo || '고급 한국 신축 아파트 3D 분양 카탈로그 스타일, 깔끔한 모던 우드 인테리어'}

Output a single crisp, clean, high-resolution 3D architectural cutaway floorplan render on a clean seamless studio backdrop.`;

    const targetImageModel =
      renderQuality === 'final' ? IMAGE_PRO_MODEL : IMAGE_MODEL;
    const orderedFallbacks =
      renderQuality === 'final'
        ? [
            'gemini-3-pro-image',
            'gemini-3-pro-image-preview',
            IMAGE_MODEL,
            ...IMAGE_FALLBACK_MODELS,
          ]
        : [IMAGE_MODEL, ...IMAGE_FALLBACK_MODELS];
    const modelsToTry = Array.from(
      new Set([targetImageModel, ...orderedFallbacks])
    );

    const proQualityBoost =
      renderQuality === 'final'
        ? '\n\n[PRO ARCHITECTURAL VISUALIZATION QUALITY]\n- Shot on full-frame architectural tilt-shift camera, ultra-crisp vertical lines, physically accurate global illumination (GI), soft contact ambient occlusion shadows under furniture legs and baseboards, subtle specular highlights on porcelain tile/wood grain/metal fixtures, realistic fabric weave, and natural warm light bounce from recessed downlights and T5 cove lighting.'
        : '';

    let response = null;
    let usedModel = targetImageModel;
    let lastErrText = '';

    for (const modelName of modelsToTry) {
      usedModel = modelName;
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        modelName
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                { text: `${renderPrompt}${proQualityBoost}` },
                {
                  inlineData: {
                    mimeType: inputMime,
                    data: cleanBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ['IMAGE', 'TEXT'],
            imageConfig: {
              aspectRatio: '16:9',
              imageSize,
            },
          },
        }),
      });

      if (response.ok) break;
      lastErrText = await response.text();
      console.warn(
        `[render-photoreal] 모델 ${modelName} 실패 (HTTP ${response.status}), 예비 모델 확인`
      );
      if (!RETRYABLE_FALLBACK_STATUSES.has(response.status)) break;
    }

    if (!response || !response.ok) {
      return res.status(502).json({
        error: 'IMAGE_API_ERROR',
        message: `AI 실사 렌더링 호출에 실패했어 (HTTP ${response?.status ?? 500}, 모델: ${usedModel}).`,
        details: lastErrText.slice(0, 400),
      });
    }

    const data = await response.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find((p) => p?.inlineData?.data);
    if (!imagePart) {
      return res.status(502).json({
        error: 'NO_IMAGE_RETURNED',
        message: 'AI가 이미지를 생성하지 못했어. 스타일 메모를 살짝 바꿔서 다시 시도해 줘.',
      });
    }

    renderQuotaState.used += 1;
    const updatedQuota = getRenderQuota();
    const outMime = imagePart.inlineData.mimeType || 'image/png';
    const renderedDataUrl = `data:${outMime};base64,${imagePart.inlineData.data}`;

    return res.json({
      renderedDataUrl,
      usedModel,
      quality: renderQuality,
      imageSize,
      dailyRenderLimit: updatedQuota.limit,
      dailyRenderRemaining: updatedQuota.remaining,
    });
  } catch (err) {
    console.error('[render-photoreal error]', err);
    return res.status(500).json({
      error: 'SERVER_ERROR',
      message: 'AI 실사 렌더링 중 서버 오류가 발생했어.',
    });
  }
});

app.post('/api/ai-edit-command', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(400).json({
        error: 'MISSING_API_KEY',
        message: 'Gemini API 키가 설정되지 않았어. .env 파일에 GEMINI_API_KEY를 입력해 줘.',
      });
    }

    if (ACCESS_PIN) {
      const providedPin = String(req.headers['x-access-pin'] || req.body?.pin || '').trim();
      if (providedPin !== ACCESS_PIN) {
        return res.status(401).json({
          error: 'INVALID_PIN',
          message: '접속 PIN 번호가 올바르지 않아. PIN을 확인해 줘.',
        });
      }
    }

    const editQuota = getEditQuota();
    if (editQuota.remaining <= 0) {
      return res.status(429).json({
        error: 'DAILY_EDIT_LIMIT_EXCEEDED',
        message: `오늘의 AI 말로 수정 횟수(${editQuota.limit}회)를 모두 사용했어. 한국 시간 자정에 초기화돼!`,
      });
    }

    const { instruction, sceneSummary } = req.body || {};
    const cleanInstruction = String(instruction || '').trim();
    if (!cleanInstruction) {
      return res.status(400).json({
        error: 'EMPTY_INSTRUCTION',
        message: '수정하고 싶은 내용을 한글로 입력해 줘!',
      });
    }

    const systemPrompt = `당신은 '범용 3D 인테리어 에디터'의 AI 편집 어시스턴트입니다.
사용자의 자연어 요청을 해석해 현재 3D 인테리어 도면을 안전하게 수정할 수 있는 **구조화된 액션 배열(JSON)**만 반환하세요.

[허용 벽지 ID]
${ALLOWED_WALL_MATERIALS.join(', ')}

[허용 바닥재 ID]
${ALLOWED_FLOOR_MATERIALS.join(', ')}

[허용 가구·조명·커튼·거울 category ID]
bed(퀸침대), bed_single(싱글침대), sofa_straight(일자소파), sofa_l(L자소파), recliner(리클라이너), tv_stand(거실장), coffee_table(소파테이블), side_table(사이드테이블), rug(러그), potted_plant(화분), air_conditioner(에어컨), dining_table(식탁세트), kitchen_island(주방아일랜드), kitchen_sink(싱크대), kitchen_upper_cabinet(주방상부장), kitchen_tall_cabinet(키큰장), bar_stool_table(홈바테이블), refrigerator(냉장고), kimchi_fridge(김치냉장고), wardrobe(붙박이장), dresser(서랍장), desk_set(책상세트), desk_l(L자책상), bookshelf(책장), display_cabinet(유리장식장), shoe_cabinet(신발장), system_hanger(시스템행거), console_table(콘솔테이블), floor_lamp(플로어스탠드), vanity(화장대), washer_tower(세탁기건조기), partition(가벽파티션), toilet(양변기), vanity_sink(세면대), bathtub(욕조), shower_glass(샤워부스유리), bath_mirror(욕실거울장), wall_cabinet(벽돌출장), downlight(매립다운라이트), t5_indirect(T5간접조명바), pendant_light(식탁펜던트조명), wall_sconce(벽부등), curtain_sheer(쉬폰커튼), curtain_blackout(암막커튼), blind_venetian(우드블라인드), full_mirror(전신거울), sofa_modular_low(모듈형로우소파/카멜레온다·토고), sofa_curved_boucle(부클레곡선소파), sofa_swing_fabric(스윙형모듈소파/에싸·자코모), lounge_chair_ottoman(임스라운지체어), accent_chair_boucle(부클레1인체어), bed_hotel_wide(호텔식와이드침대), bed_platform_wood(저상형원목평상침대), bed_bunk(원목2층침대), daybed_minimal(미니멀데이베드), dining_oval_ceramic(타원형세라믹식탁), dining_round_marble(원형대리석테이블), coffee_table_round_wood(원형원목소파테이블), sideboard_midcentury(미드센추리사이드보드), pendant_ph5(PH5다중갓펜던트), floor_lamp_arco(아르코아치스탠드), table_lamp_mushroom(버섯테이블램프), arch_full_mirror(아치형전신거울), fireplace_electric(모던벽난로콘솔)

[지원 액션 형식 (actions 배열 요소)]
1. { "type": "set_wall_material_all", "materialId": "warm-white" }
2. { "type": "set_room_floor", "roomNameKeyword": "거실" 또는 "ALL", "floorMaterialId": "herringbone" }
3. { "type": "add_furniture", "category": "downlight", "roomNameKeyword": "거실", "count": 4, "layout": "row" | "column" | "single", "spacingMm": 900, "rotationDeg": 0, "color": "#ffdfaa", "lightIntensity": 1.6, "widthMm": 1200, "depthMm": 600, "heightMm": 800, "zMm": 2250 }
   - count, layout, spacingMm, color, lightIntensity, widthMm, depthMm, heightMm, zMm, rotationDeg는 사용자가 언급한 항목만 선택적으로 넣으세요.
   - 조명 색온도 팁: 전구색(3000K)="#ffd296", 주백색(4000K)="#fff0d4", 주광색(6000K)="#eef6ff"
4. { "type": "update_furniture", "targetCategory": "downlight" (또는 "targetNameKeyword": "소파", 또는 "targetId": "f_..."), "color": "#ffd296", "lightIntensity": 1.8, "rotationDeg": 90, "flippedX": true, "widthMm": 3000, "depthMm": 1000, "heightMm": 850, "zMm": 0 }
5. { "type": "delete_furniture", "targetCategory": "downlight" (또는 "targetNameKeyword": "침대", 또는 "targetId": "f_...", 또는 "deleteAll": true) }
6. { "type": "align_furniture", "targetCategory": "downlight", "mode": "centerY" | "centerX" | "distributeX" | "distributeY" }
7. { "type": "set_ceiling_height", "ceilingHeightMm": 2500 }
8. { "type": "set_lighting", "lightingPreset": "daylight" | "neutral" | "warm", "lightingIntensity": 1.0, "nightMoodMode": true, "showCeiling": true }
9. { "type": "set_camera", "roomNameKeyword": "거실", "cameraMode": "eye_level" | "orbit", "focalLengthMm": 16, "viewportAspect16x9": true }

[현재 3D 도면 상태 요약]
${JSON.stringify(sceneSummary || {}, null, 2)}

[사용자 요청]
${cleanInstruction}

[출력 JSON 형식 - 순수 JSON만 반환]
{
  "reply": "사용자에게 친근한 한글로 무엇을 어떻게 수정했는지 1~2문장 요약",
  "actions": [ ... ]
}`;

    const modelsToTry = [
      DEFAULT_MODEL,
      ...FALLBACK_MODELS.filter((m) => m !== DEFAULT_MODEL),
    ];

    let response = null;
    let usedModel = DEFAULT_MODEL;
    let lastErrText = '';

    for (const modelName of modelsToTry) {
      usedModel = modelName;
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        modelName
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const generationConfig = {
        temperature: 0.2,
        responseMimeType: 'application/json',
      };
      if (modelName.includes('gemini-3.1-pro')) {
        generationConfig.thinkingConfig = { thinkingLevel: 'LOW' };
      }

      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: systemPrompt }] }],
          generationConfig,
        }),
      });

      if (response.ok) break;
      lastErrText = await response.text();
      console.warn(
        `[ai-edit-command] 모델 ${modelName} 실패 (HTTP ${response.status}), 예비 모델 확인`
      );
      if (!RETRYABLE_FALLBACK_STATUSES.has(response.status)) break;
    }

    if (!response || !response.ok) {
      return res.status(502).json({
        error: 'GEMINI_API_ERROR',
        message: `AI 명령 해석에 실패했어 (HTTP ${response?.status ?? 500}, 모델: ${usedModel}).`,
        details: lastErrText.slice(0, 400),
      });
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return res.status(502).json({
        error: 'EMPTY_AI_RESPONSE',
        message: 'AI가 응답을 돌려주지 않았어. 다시 한 번 말해 줄래?',
      });
    }

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const match = rawText.match(/\{[\s\S]*\}/);
      if (!match) {
        return res.status(502).json({
          error: 'INVALID_JSON',
          message: 'AI 명령 형식을 읽지 못했어. 조금 더 간단하게 말해 줘!',
        });
      }
      parsed = JSON.parse(match[0]);
    }

    editQuotaState.used += 1;
    const updatedQuota = getEditQuota();

    return res.json({
      usedModel,
      reply: String(parsed.reply || '요청한 대로 도면을 수정했어!'),
      actions: Array.isArray(parsed.actions) ? parsed.actions : [],
      dailyEditLimit: updatedQuota.limit,
      dailyEditRemaining: updatedQuota.remaining,
    });
  } catch (err) {
    console.error('[ai-edit-command error]', err);
    return res.status(500).json({
      error: 'SERVER_ERROR',
      message: 'AI 명령 처리 중 서버 오류가 발생했어.',
    });
  }
});

// 프로덕션 배포(Render 등): 빌드된 dist 정적 파일 서빙
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[3D 인테리어 에디터 AI 서버] http://localhost:${PORT} 실행 중`);
  console.log(
    `[API 키 상태] ${process.env.GEMINI_API_KEY ? '연결됨 (' + DEFAULT_MODEL + ', thinking=' + THINKING_LEVEL + ')' : '미설정 (.env 파일에 GEMINI_API_KEY 필요)'}`
  );
});
