import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Camera,
  Keyboard,
  Layers,
  PencilRuler,
  Rocket,
  Sofa,
  X,
} from 'lucide-react';

type GuideTab = 'quick' | 'plan2d' | 'furniture' | 'view3d' | 'render' | 'shortcuts';

const TABS: Array<{
  id: GuideTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'quick', label: '1분 빠른 시작', icon: Rocket },
  { id: 'plan2d', label: '2D 도면 · 치수', icon: PencilRuler },
  { id: 'furniture', label: '가구 · 조명 · 정렬', icon: Sofa },
  { id: 'view3d', label: '3D 카메라 · 마감재', icon: Layers },
  { id: 'render', label: 'AI 실사 렌더링', icon: Camera },
  { id: 'shortcuts', label: '단축키 모음', icon: Keyboard },
];

export const HelpGuideModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const [tab, setTab] = useState<GuideTab>('quick');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] bg-slate-900 border border-violet-500/40 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 헤더 */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center shadow">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                범용 3D 인테리어 에디터 사용 설명서
              </h2>
              <p className="text-[11px] text-slate-400">
                도면 자동 3D 변환부터 가구·조명 정렬, AI 실사 촬영까지 한눈에 보기
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
            title="닫기 (ESC)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 탭 바 */}
        <div className="flex items-center gap-1 px-4 py-2.5 border-b border-slate-800 bg-slate-950/40 overflow-x-auto">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                  active
                    ? 'bg-violet-600 text-white shadow'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* 본문 내용 */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs text-slate-200 leading-relaxed">
          {tab === 'quick' && (
            <div className="space-y-4">
              <div className="bg-violet-950/40 border border-violet-500/30 rounded-xl p-4">
                <div className="text-sm font-bold text-violet-200 mb-1.5">
                  처음 쓰시나요? 딱 4단계만 따라 하시면 바로 실사 사진까지 완성됩니다!
                </div>
                <p className="text-slate-300">
                  왼쪽은 <b>2D 평면도 편집기</b>, 오른쪽은 <b>실시간 3D 모델하우스</b>입니다.
                  가운데 회색 경계선을 좌우로 드래그하면 원하는 화면을 크게 넓혀서 작업할 수 있어요.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                  <div className="text-violet-300 font-bold">1단계 · 평면도 올리기 (AI 자동 3D)</div>
                  <p className="text-slate-300">
                    평면도 이미지를 화면 아무 곳에나 끌어다 놓거나 상단{' '}
                    <b className="text-fuchsia-300">AI 도면 자동 3D</b> 버튼을 누르세요. AI가
                    벽·사선 외벽·방·문·창문을 자동으로 읽어 3D로 세워줍니다.
                  </p>
                </div>

                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                  <div className="text-amber-300 font-bold">2단계 · 실제 1:1 치수 맞추기</div>
                  <p className="text-slate-300">
                    치수가 실제와 조금 다르다면, 알고 있는 벽 하나만 클릭한 뒤 우측 패널의{' '}
                    <b className="text-amber-200">📏 이 벽 기준으로 전체 도면 치수 맞추기</b>를
                    누르고 실제 길이(mm)를 입력하면 집 전체 비율이 1:1로 자동 보정됩니다.
                  </p>
                </div>

                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                  <div className="text-sky-300 font-bold">3단계 · 마감재·가구·조명 배치</div>
                  <p className="text-slate-300">
                    우측 패널에서 <b>벽면별 벽지·공간별 바닥 타일</b>을 바꾸고, 좌측 목록에서{' '}
                    <b>46종 가구·욕실·조명·커튼·거울</b>을 배치하세요. 조명은{' '}
                    <code className="px-1 py-0.5 bg-slate-800 rounded text-sky-300">Ctrl+C / V</code>
                    로 연속 복붙하고 <b>정렬(Align)</b>로 칼각을 맞출 수 있습니다.
                  </p>
                </div>

                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                  <div className="text-emerald-300 font-bold">4단계 · 구도 잡기 & AI 실사 촬영</div>
                  <p className="text-slate-300">
                    3D 상단 <b>눈높이(1600mm)</b> + <b>12mm/16mm 광각 렌즈</b> +{' '}
                    <b>16:9 틀</b>을 켜서 사진 구도를 잡은 뒤,{' '}
                    <b className="text-fuchsia-300">AI 실사 렌더링</b>을 누르면 실제 인테리어
                    사진처럼 변환됩니다.
                  </p>
                </div>
              </div>

              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 flex flex-wrap gap-4 text-[11px] text-slate-300">
                <span>💾 작업 중간중간 상단 <b>JSON 저장</b>으로 내 PC에 백업할 수 있어요.</span>
                <span>↩ 실수했을 땐 언제든 <b>Ctrl + Z</b> (최대 50단계 되돌리기)!</span>
                <span>🧹 새 도면을 시작할 땐 상단 <b>비우기</b> 버튼으로 한 번에 초기화!</span>
              </div>
            </div>
          )}

          {tab === 'plan2d' && (
            <div className="space-y-3">
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="text-sm font-bold text-violet-300">벽 그리기 · 수정 · 삭제</div>
                <ul className="list-disc pl-5 space-y-1 text-slate-300">
                  <li>
                    <b>벽 그리기</b>: 시작점과 끝점을 클릭해 벽을 세웁니다. 상단{' '}
                    <b>직각 스냅</b>을 끄거나 <b>Shift</b>를 누르면 사선 외벽도 자유롭게 그립니다.
                    그리기를 끊으려면 <b>ESC</b>.
                  </li>
                  <li>
                    <b>벽 삭제</b>: <b>선택</b> 모드에서 벽 클릭 후 <b>Delete</b> 키, 또는{' '}
                    <b>지우개</b> 도구로 클릭 한 번에 즉시 삭제.
                  </li>
                  <li>
                    <b>선택 벽 기준 1:1 전체 보정</b>: 아무 벽이나 클릭 → 우측{' '}
                    <b>📏 이 벽 기준으로 전체 도면 치수 맞추기</b> 클릭 → 실제 치수(mm) 입력.
                  </li>
                </ul>
              </div>

              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="text-sm font-bold text-emerald-300">문 5종 · 창문 4종 드래그 배치 & 크기 조절</div>
                <ul className="list-disc pl-5 space-y-1 text-slate-300">
                  <li>
                    <b>드래그 생성</b>: <b>문 배치</b> 또는 <b>창문 배치</b> 선택 → 종류(여닫이·문틀만·현관문·슬라이딩·포켓 / 이중창·통창·환기창·분합창) 고른 뒤, 벽 위에서 원하는 폭만큼 쭉 드래그해서 놓으면 그 크기대로 생성됩니다.
                  </li>
                  <li>
                    <b>3핸들 조절</b>: 문·창문을 선택하면 <b>양쪽 끝 흰 점(폭 늘리기/줄이기)</b>과{' '}
                    <b>가운데 분홍 점(위치 이동)</b>이 나타납니다.
                  </li>
                </ul>
              </div>

              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="text-sm font-bold text-sky-300">화면 조작 & 분할 비율</div>
                <ul className="list-disc pl-5 space-y-1 text-slate-300">
                  <li>2D 확대/축소: 마우스 휠 · 화면 이동: 빈 공간 드래그 또는 우클릭 드래그.</li>
                  <li>2D/3D 가운데 경계선을 좌우로 드래그해 비율 조절(더블클릭 또는 상단 <b>화면 원복</b>으로 50:50 복귀).</li>
                  <li>태블릿·터치펜(애플펜슬 등)에서도 드래그·배치·크기 조절이 그대로 작동합니다.</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'furniture' && (
            <div className="space-y-3">
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="text-sm font-bold text-sky-300">46종 가구 · 주방 · 욕실 · 커튼 · 거울 · 조명</div>
                <ul className="list-disc pl-5 space-y-1 text-slate-300">
                  <li>
                    좌측 사이드바에서 클릭하면 현재 방(또는 거실)에 즉시 배치되며, <b>2D와 3D 화면 모두에서 드래그 이동</b>이 가능합니다.
                  </li>
                  <li>
                    <b>크기·회전·반전</b>: 선택 시 2D 4방향 핸들로 가로/세로 크기 조절, 상단 ↻ 손잡이 또는 <b>R 키</b>로 회전. <b>L자 소파·싱크대·L자 책상</b>은 좌우 반전 지원.
                  </li>
                  <li>
                    <b>특수 가구</b>: <b>주방 상부장</b>은 최소 높이 1350mm 이상 상단 전용으로 배치되며, <b>전신 거울·욕실 거울·화장대</b>는 반대편 공간이 각도에 맞춰 실시간 광학 반사됩니다.
                  </li>
                  <li>
                    <b>방문 간섭 경고</b>: 여닫이문 열리는 90° 방향과 높이(Z)를 자동 계산해 진짜 부딪히는 가구만 빨간 경고 표시(천장 조명·바닥 러그는 자동 제외).
                  </li>
                </ul>
              </div>

              <div className="bg-slate-950/70 border border-amber-500/30 rounded-xl p-4 space-y-2">
                <div className="text-sm font-bold text-amber-300">조명·가구 연속 복붙 & 칼각 줄 맞추기(정렬/Align)</div>
                <ul className="list-disc pl-5 space-y-1 text-slate-300">
                  <li>
                    <b>연속 복붙</b>: 다운라이트·T5 간접등 하나를 색온도/밝기까지 맞춘 뒤{' '}
                    <b className="text-white">Ctrl+C → Ctrl+V, V, V</b>를 누르면 일정 간격으로 일렬 배치됩니다. (<b className="text-white">Ctrl+D</b>는 즉시 복제)
                  </li>
                  <li>
                    <b>자석 가이드선</b>: 2D에서 드래그할 때 다른 가구·조명과 가로/세로 중심선이 맞으면 <b>노란 점선</b>이 뜨며 자석처럼 착 붙습니다. (잠깐 끄려면 <b>Alt</b> 키 누른 채 이동)
                  </li>
                  <li>
                    <b>여러 개 한 번에 정렬(Align)</b>: <b>Shift+클릭</b>으로 여러 개를 고르거나, 상단{' '}
                    <b>같은 종류 모두 선택</b> 버튼을 누르면 <b>가로/세로 일렬 · 좌/우/상/하 맞춤 · 가로/세로 등간격 배치</b> 바가 나타납니다.
                  </li>
                  <li>
                    <b>안 A / B / C 비교</b>: 좌측 상단 슬롯에 배치안을 최대 3개 저장해 원클릭으로 비교할 수 있습니다.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'view3d' && (
            <div className="space-y-3">
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="text-sm font-bold text-violet-300">벽면별 벽지(6종) · 공간별 바닥재(10종)</div>
                <ul className="list-disc pl-5 space-y-1 text-slate-300">
                  <li>
                    <b>벽 먼저 선택 → 벽지 클릭</b>하면 실시간으로 여러 색을 눌러보며 비교할 수 있고, 벽의 <b>앞면만 / 뒷면만 / 양면</b> 개별 시공도 가능합니다.
                  </li>
                  <li>
                    <b>방 바닥 클릭 → 바닥재 클릭</b>으로 거실은 강마루, 주방은 포세린, 욕실/베란다는 그레이·블랙·테라조·우드·육각 타일로 공간마다 다르게 적용하세요.
                  </li>
                </ul>
              </div>

              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="text-sm font-bold text-emerald-300">전문가 카메라 · 렌즈 · 야간 무드 조명</div>
                <ul className="list-disc pl-5 space-y-1 text-slate-300">
                  <li>
                    <b>광각 렌즈</b>: 3D 상단 <b>12mm / 16mm / 24mm / 35mm / 50mm</b> 원클릭 전환(좁은 방·욕실은 12~16mm 추천).
                  </li>
                  <li>
                    <b>카메라 위치·타겟 자유 조절</b>: 2D 평면도의 <b>📷 카메라</b>와{' '}
                    <b>🎯 타겟</b> 아이콘을 마우스로 끌어 원하는 각도를 정밀하게 맞출 수 있습니다.
                  </li>
                  <li>
                    <b>시선 높이 & 타겟 높이 슬라이더</b>: 3D 좌측 세로 슬라이더를 위아래로 드래그해 눈높이(0.1~2.0m)와 바라보는 높이(0.0~2.3m)를 실시간 조절합니다.
                  </li>
                  <li>
                    <b>WASD / 방향키 이동</b>: 현재 카메라 각도를 그대로 유지한 채 전후좌우 평행 이동(좌하단 키패드 클릭도 가능).
                  </li>
                  <li>
                    <b>16:9 틀</b>: 3D 상단 <b>16:9 틀</b>을 켜면 실제 AI 실사 렌더링에 찍힐 영역과 3분할 구도선을 미리 확인할 수 있습니다.
                  </li>
                  <li>
                    <b>야간 무드 모드</b>: 우측 패널에서 야간 무드 모드를 켜면 실내 기본 조명이 어두워지고 설치한 <b>다운라이트·T5 간접등·펜던트·벽부등</b>의 실시간 빛 분위기를 확인할 수 있습니다.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'render' && (
            <div className="space-y-3">
              <div className="bg-fuchsia-950/35 border border-fuchsia-500/40 rounded-xl p-4 space-y-2">
                <div className="text-sm font-bold text-fuchsia-200">AI 사진급 실사 렌더링 & 크레딧 절약 꿀팁</div>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
                  <li>
                    <b>1단계 테스트(저화질 512px)</b>: 기본 선택되어 있는 저화질 모드로 구도·스타일·조명 분위기를 가볍게 먼저 확인하세요. 크레딧 소모를 최소화합니다.
                  </li>
                  <li>
                    <b>2단계 최종 출력(Full HD 2K)</b>: 구도와 스타일이 마음에 들면 <b>최종 Full HD 2K</b>로 전환해 고해상도 16:9 실사 이미지를 뽑고 <b>실사 PNG 저장</b>으로 내려받으세요.
                  </li>
                  <li>
                    <b>구도 자동 인식</b>: <b>눈높이 모드</b>에서 찍으면 실제 아파트 실내 사진으로,{' '}
                    <b>전체 조감도</b>에서 찍으면 깔끔한 스튜디오 배경의 분양 카탈로그 3D 단면도로 자동 렌더링됩니다.
                  </li>
                  <li>
                    <b>전후 비교 & 전체화면 감상</b>: 결과 화면에서 가운데 바를 좌우로 밀어 3D 원본과 비교하고, <b>전체화면 감상</b>에서 최대 400% 확대해 디테일을 확인할 수 있습니다.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'shortcuts' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-2">
                <div className="text-xs font-bold text-violet-300 mb-1">편집 · 복붙 · 실행 취소</div>
                {[
                  ['Ctrl + Z', '실행 취소 (최대 50단계 되돌리기)'],
                  ['Ctrl + Y / Ctrl + Shift + Z', '다시 실행'],
                  ['Ctrl + C', '선택한 가구 · 조명 복사'],
                  ['Ctrl + V', '연속 붙여넣기 (일정 간격 자동 정렬)'],
                  ['Ctrl + D', '선택한 가구 · 조명 즉시 복제'],
                  ['Delete / Backspace', '선택한 벽 · 문 · 창문 · 가구 삭제'],
                  ['R', '선택한 가구 90° 회전'],
                  ['ESC', '그리기 취소 · 선택 해제 · 팝업 닫기'],
                ].map(([k, desc]) => (
                  <div key={k} className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/70 last:border-0">
                    <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[11px] text-sky-300 shrink-0">
                      {k}
                    </kbd>
                    <span className="text-slate-300 text-right">{desc}</span>
                  </div>
                ))}
              </div>

              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-2">
                <div className="text-xs font-bold text-emerald-300 mb-1">정렬 · 스냅 · 3D 이동</div>
                {[
                  ['Shift + 클릭 (2D 가구)', '여러 가구 · 조명 다중 선택 (정렬 바 표시)'],
                  ['Alt + 드래그 (2D 가구)', '자석 가이드선 스냅 임시 해제'],
                  ['Shift + 벽 그리기', '직각 / 사선 자유 모드 임시 전환'],
                  ['W / A / S / D 또는 방향키', '3D 화면 현재 각도 그대로 전후좌우 이동'],
                  ['3D 좌클릭 드래그', '3D 화면 360° 회전'],
                  ['3D 우클릭 드래그', '3D 화면 평행 이동'],
                  ['마우스 휠', '2D / 3D 확대 · 축소'],
                  ['경계선 더블클릭', '2D / 3D 분할 비율 50:50 초기화'],
                ].map(([k, desc]) => (
                  <div key={k} className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/70 last:border-0">
                    <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[11px] text-emerald-300 shrink-0">
                      {k}
                    </kbd>
                    <span className="text-slate-300 text-right">{desc}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 하단 푸터 */}
        <div className="flex items-center justify-between px-5 py-2.5 border-t border-slate-800 bg-slate-950/60 text-[11px] text-slate-400">
          <span>팁: 작업 중 언제든 상단 [? 설명서] 버튼으로 다시 열어볼 수 있어!</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white transition"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
};
