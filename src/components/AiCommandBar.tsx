import React, { useState } from 'react';
import { Loader2, MessageSquareText, Send, Sparkles, Undo2, X } from 'lucide-react';
import { useFloorPlanStore } from '../store/useFloorPlanStore';

const QUICK_PROMPTS = [
  '거실 바닥 헤링본 마루로 바꾸고 L자 소파 놔줘',
  '거실 천장에 다운라이트 4개 일렬로 달아줘',
  '야간 무드 모드 켜고 거실 16mm 눈높이로 보여줘',
  '집 전체 벽지 웜화이트로 통일해줘',
];

export const AiCommandBar: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const aiCommandBusy = useFloorPlanStore((s) => s.aiCommandBusy);
  const aiCommandReply = useFloorPlanStore((s) => s.aiCommandReply);
  const aiCommandError = useFloorPlanStore((s) => s.aiCommandError);
  const runAiEditCommand = useFloorPlanStore((s) => s.runAiEditCommand);
  const clearAiCommandStatus = useFloorPlanStore((s) => s.clearAiCommandStatus);
  const undo = useFloorPlanStore((s) => s.undo);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || aiCommandBusy) return;
    const text = input;
    setInput('');
    await runAiEditCommand(text);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="AI에게 말로 인테리어 수정을 시키는 텍스트 명령창 열기 (예: 거실에 다운라이트 4개 달아줘)"
        className="fixed bottom-4 right-[316px] z-30 flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-xs font-bold text-white shadow-2xl border border-violet-300/50 transition hover:scale-105"
      >
        <Sparkles className="w-4 h-4" />
        <span>AI 말로 수정</span>
      </button>
    );
  }

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[min(640px,calc(100vw-24px))] bg-slate-900/95 backdrop-blur-md border border-violet-400/60 rounded-2xl shadow-2xl overflow-hidden"
      title="원하는 수정 사항을 한글로 입력하면 AI가 도면·마감재·가구·조명·카메라를 자동으로 바꿔 줘"
    >
      {/* 상단 헤더 */}
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800 bg-slate-950/70">
        <div className="flex items-center gap-1.5 text-xs font-bold text-violet-200">
          <MessageSquareText className="w-3.5 h-3.5 text-fuchsia-400" />
          <span>AI 텍스트 명령창 (말로 바로 수정하기)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => undo()}
            title="방금 AI가 수정한 내용을 이전 상태로 바로 되돌리기 (Ctrl+Z)"
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 transition"
          >
            <Undo2 className="w-3 h-3" /> 되돌리기
          </button>
          <button
            type="button"
            onClick={() => {
              clearAiCommandStatus();
              setOpen(false);
            }}
            title="AI 명령창 닫기 (작업 내용은 그대로 유지돼)"
            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 추천 예시 칩 */}
      <div className="px-3.5 pt-2 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((sample) => (
          <button
            key={sample}
            type="button"
            disabled={aiCommandBusy}
            onClick={() => {
              setInput(sample);
            }}
            title="클릭하면 예시 명령어가 입력창에 자동으로 들어가"
            className="px-2 py-1 rounded-md bg-slate-950/80 hover:bg-violet-950/70 border border-slate-800 hover:border-violet-500/50 text-[10px] text-slate-300 hover:text-violet-200 transition disabled:opacity-40"
          >
            “{sample}”
          </button>
        ))}
      </div>

      {/* 실행 결과 또는 오류 배너 */}
      {aiCommandReply && (
        <div className="mx-3.5 mt-2 px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-[11px] text-emerald-200 flex items-center justify-between gap-2">
          <span>✅ {aiCommandReply}</span>
        </div>
      )}
      {aiCommandError && (
        <div className="mx-3.5 mt-2 px-3 py-1.5 rounded-lg bg-rose-950/60 border border-rose-500/40 text-[11px] text-rose-200">
          ⚠️ {aiCommandError}
        </div>
      )}

      {/* 입력 폼 */}
      <form onSubmit={handleSubmit} className="p-3 flex items-center gap-2">
        <input
          type="text"
          value={input}
          disabled={aiCommandBusy}
          onChange={(e) => setInput(e.target.value)}
          placeholder="예: 거실 바닥 헤링본으로 바꾸고 다운라이트 4개 일렬로 달아줘..."
          title="수정할 내용을 편하게 한글로 적은 뒤 Enter 키나 실행 버튼을 눌러"
          className="flex-1 bg-slate-950 border border-slate-700 focus:border-violet-400 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={aiCommandBusy || !input.trim()}
          title="입력한 한글 명령을 AI에게 보내 도면에 즉시 적용"
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-xs font-bold text-white shadow disabled:opacity-40 transition shrink-0"
        >
          {aiCommandBusy ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> 수정 중...
            </>
          ) : (
            <>
              <Send className="w-3.5 h-3.5" /> 실행
            </>
          )}
        </button>
      </form>
    </div>
  );
};
