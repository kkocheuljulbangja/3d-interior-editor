import 'dotenv/config';
import express from 'express';

const app = express();
const PORT = Number(process.env.PORT || 3001);
const DEFAULT_MODEL = (process.env.GEMINI_MODEL || 'gemini-3.5-flash').trim();
const FALLBACK_MODELS = ['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest'];

app.use(express.json({ limit: '25mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    hasApiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
    model: DEFAULT_MODEL,
  });
});

function buildSystemPrompt(ceilingHeightMm, userNote, answers, previousProject) {
  const answersText =
    Array.isArray(answers) && answers.length > 0
      ? `\n\n[사용자가 추가로 알려준 실제 치수/보정 정보]\n${answers
          .map((a) => `- ${a.question} => 사용자 답변: ${a.answer}`)
          .join('\n')}\n위 사용자 답변을 최우선으로 반영해 전체 벽 좌표와 방 다각형을 정확히 재조정하세요.`
      : '';

  const prevText = previousProject
    ? `\n\n[이전 초안 JSON 참고]\n${JSON.stringify(previousProject).slice(0, 8000)}`
    : '';

  return `당신은 한국 아파트 및 주거 공간 평면도를 정밀하게 해독해 3D 인테리어 에디터용 표준 JSON으로 변환하는 건축 도면 AI 전문가입니다.

[목표]
사용자가 업로드한 평면도 이미지에서 외벽(돌출부·사선 외벽 포함), 내벽, 모든 방 구획(거실, 안방, 침실, 주방, 복도, 욕실, 발코니, 드레스룸, 현관 등), 문(door), 창문(window), 미닫이문(sliding_door)을 빠짐없이 추출해 mm 단위 좌표계로 변환하세요.

[좌표 및 치수 규칙]
1. 단위는 반드시 밀리미터(mm) 정수입니다.
2. 도면의 좌상단 벽 모서리 근처를 (0, 0) 기준으로 두고 오른쪽이 +x, 아래쪽이 +y입니다.
3. 도면에 적힌 실제 치수(예: 4800x5470, 3300x4300 등)가 보이면 그 숫자를 절대 기준으로 축척을 맞추세요.
4. 가구 그림에 가려지거나 해상도가 낮아 정확히 안 보이는 공간은 전체 도면 비율과 한국 아파트 표준 치수로 합리적으로 추정해 좌표로 완성하고, 방 이름 뒤에 "(추정)"을 붙이세요.
5. 사선 외벽이나 기둥이 있으면 직사각형으로 억지 단순화하지 말고 실제 기울어진 시작점/끝점 좌표와 다각형 꼭짓점으로 표현하세요.
6. 서로 만나는 벽의 끝점 좌표는 정확히 일치시켜 3D에서 틈이 생기지 않게 하세요.
7. 천장고(ceilingHeightMm)는 ${ceilingHeightMm || 2300}mm로 설정하세요.
8. 개구부(openings)의 offsetMm는 해당 벽의 start에서 개구부 중심까지의 거리(mm)이며, 벽 길이 안쪽에 위치해야 합니다.
   - door: widthMm 800~1000, heightMm 2050~2150, sillHeightMm 0
   - window: widthMm 1200~3800, heightMm 1200~2100, sillHeightMm 100~950
   - sliding_door: widthMm 1200~2400, heightMm 2100, sillHeightMm 0
9. wall materialId는 'warm-white' | 'light-gray' | 'beige' | 'point-sage' 중 하나, room floorMaterialId는 'beige-porcelain' | 'natural-wood' | 'walnut-wood' | 'herringbone' 중 하나를 선택하세요.
10. 추정했거나 확인이 필요한 치수는 최대 4개 이내의 친근하고 쉬운 한국어 질문(questions)으로 정리해 주세요.

[출력 JSON 형식 - 반드시 아래 스키마 그대로 순수 JSON만 반환]
{
  "summary": "인식 결과를 쉬운 한국어 1~2문장으로 요약",
  "underlayBox": {
    "minXRatio": 0.06,
    "maxXRatio": 0.88,
    "minYRatio": 0.25,
    "maxYRatio": 0.91
  },
  "questions": [
    {
      "id": "q1",
      "targetRoomName": "방2 (추정)",
      "question": "방2 세로 길이가 가려져 있어서 5470mm로 추정했어. 실제 길이를 알면 알려줄래?",
      "estimatedText": "약 2700 x 5470mm"
    }
  ],
  "project": {
    "version": "1.0",
    "meta": {
      "name": "AI 자동 변환 도면",
      "unit": "mm",
      "ceilingHeightMm": ${ceilingHeightMm || 2300},
      "scalePixelPerMm": null,
      "underlayOpacity": 0.4
    },
    "walls": [
      {
        "id": "w_1",
        "start": { "x": 0, "y": 0 },
        "end": { "x": 4800, "y": 0 },
        "thicknessMm": 200,
        "materialId": "warm-white",
        "openings": [
          {
            "id": "op_1",
            "type": "window",
            "offsetMm": 2400,
            "widthMm": 3200,
            "heightMm": 2000,
            "sillHeightMm": 150
          }
        ]
      }
    ],
    "rooms": [
      {
        "id": "r_1",
        "name": "거실",
        "polygon": [
          { "x": 0, "y": 0 },
          { "x": 4800, "y": 0 },
          { "x": 4800, "y": 5470 },
          { "x": 0, "y": 5470 }
        ],
        "floorMaterialId": "beige-porcelain"
      }
    ],
    "furniture": []
  }
}${userNote ? `\n\n[사용자 추가 메모]\n${userNote}` : ''}${answersText}${prevText}`;
}

function normalizeProject(rawProject, fallbackCeiling = 2300) {
  const walls = Array.isArray(rawProject?.walls)
    ? rawProject.walls
        .filter((w) => w?.start && w?.end)
        .map((w, idx) => {
          const sx = Math.round(Number(w.start.x) || 0);
          const sy = Math.round(Number(w.start.y) || 0);
          const ex = Math.round(Number(w.end.x) || 0);
          const ey = Math.round(Number(w.end.y) || 0);
          const wallLen = Math.hypot(ex - sx, ey - sy);
          const openings = Array.isArray(w.openings)
            ? w.openings
                .map((op, oIdx) => {
                  const type = ['door', 'window', 'sliding_door'].includes(op?.type)
                    ? op.type
                    : 'door';
                  const widthMm = Math.max(
                    400,
                    Math.min(wallLen - 100, Math.round(Number(op.widthMm) || 900))
                  );
                  const offsetMm = Math.max(
                    widthMm / 2 + 50,
                    Math.min(
                      wallLen - widthMm / 2 - 50,
                      Math.round(Number(op.offsetMm) || wallLen / 2)
                    )
                  );
                  return {
                    id: String(op.id || `op_${idx}_${oIdx}`),
                    type,
                    offsetMm: Math.round(offsetMm),
                    widthMm: Math.round(widthMm),
                    heightMm: Math.max(600, Math.min(2400, Math.round(Number(op.heightMm) || 2100))),
                    sillHeightMm: Math.max(0, Math.min(1800, Math.round(Number(op.sillHeightMm) || 0))),
                  };
                })
                .filter(() => wallLen > 500)
            : [];

          return {
            id: String(w.id || `w_${idx + 1}`),
            start: { x: sx, y: sy },
            end: { x: ex, y: ey },
            thicknessMm: Math.max(80, Math.min(400, Math.round(Number(w.thicknessMm) || 150))),
            materialId: w.materialId || 'warm-white',
            openings,
          };
        })
        .filter((w) => Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y) >= 150)
    : [];

  const rooms = Array.isArray(rawProject?.rooms)
    ? rawProject.rooms
        .filter((r) => Array.isArray(r?.polygon) && r.polygon.length >= 3)
        .map((r, idx) => ({
          id: String(r.id || `r_${idx + 1}`),
          name: String(r.name || `방 ${idx + 1}`),
          polygon: r.polygon.map((p) => ({
            x: Math.round(Number(p.x) || 0),
            y: Math.round(Number(p.y) || 0),
          })),
          floorMaterialId: r.floorMaterialId || 'natural-wood',
        }))
    : [];

  return {
    version: '1.0',
    meta: {
      name: String(rawProject?.meta?.name || 'AI 자동 변환 3D 도면'),
      unit: 'mm',
      ceilingHeightMm: Math.max(
        1800,
        Math.min(5000, Math.round(Number(rawProject?.meta?.ceilingHeightMm) || fallbackCeiling))
      ),
      scalePixelPerMm: null,
      underlayOpacity: 0.4,
    },
    walls,
    rooms,
    furniture: [],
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

    const { imageBase64, mimeType, ceilingHeightMm, userNote, answers, previousProject } =
      req.body || {};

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
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (response.ok) break;
      lastErrText = await response.text();
      if (response.status !== 404) break;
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

    const project = normalizeProject(parsed.project, ceilingHeightMm || 2300);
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

    return res.json({
      summary:
        parsed.summary ||
        `벽 ${project.walls.length}개와 방 ${project.rooms.length}개를 자동으로 3D 변환했어!`,
      underlayBox: parsed.underlayBox || null,
      questions,
      project,
    });
  } catch (err) {
    console.error('[analyze-floorplan error]', err);
    return res.status(500).json({
      error: 'SERVER_ERROR',
      message: '도면 분석 중 서버 오류가 발생했어.',
    });
  }
});

app.listen(PORT, () => {
  console.log(`[3D 인테리어 에디터 AI 서버] http://localhost:${PORT} 실행 중`);
  console.log(
    `[API 키 상태] ${process.env.GEMINI_API_KEY ? '연결됨 (' + DEFAULT_MODEL + ')' : '미설정 (.env 파일에 GEMINI_API_KEY 필요)'}`
  );
});
