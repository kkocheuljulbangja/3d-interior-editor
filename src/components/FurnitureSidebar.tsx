import React, { useState } from 'react';
import { Armchair, ChevronLeft, ChevronRight, Save, Search } from 'lucide-react';
import { FURNITURE_CATALOG } from '../data/furnitureCatalog';
import { useFloorPlanStore } from '../store/useFloorPlanStore';
import type { LayoutSlotKey } from '../types/floorplan';

const GROUPS: Array<
  | '디자이너 명품'
  | '거실·침실'
  | '주방·다이닝'
  | '커튼·블라인드'
  | '조명 디자인'
  | '화장실·욕실'
  | '수납·서재·기타'
> = [
  '디자이너 명품',
  '거실·침실',
  '주방·다이닝',
  '커튼·블라인드',
  '조명 디자인',
  '화장실·욕실',
  '수납·서재·기타',
];

const SLOTS: LayoutSlotKey[] = ['A', 'B', 'C'];

export const FurnitureSidebar: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  // 기본은 '디자이너 명품'만 열리고 나머지는 접혀 있어 7개 카테고리가 한눈에 보임
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    '디자이너 명품': true,
  });

  const toggleGroup = (group: string) => {
    setOpenGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const allExpanded = GROUPS.every((g) => Boolean(openGroups[g]));
  const toggleAllGroups = () => {
    const nextState = !allExpanded;
    const nextMap: Record<string, boolean> = {};
    for (const g of GROUPS) nextMap[g] = nextState;
    setOpenGroups(nextMap);
  };
  const {
    project,
    layoutSlots,
    activeSlot,
    leftSidebarOpen,
    setLeftSidebarOpen,
    addFurniture,
    saveLayoutSlot,
    loadLayoutSlot,
  } = useFloorPlanStore();

  if (!leftSidebarOpen) {
    return (
      <aside className="w-9 bg-slate-900 border-r border-slate-800 flex flex-col items-center py-2.5 gap-3 shrink-0 select-none">
        <button
          type="button"
          onClick={() => setLeftSidebarOpen(true)}
          title="가구 라이브러리 펼치기"
          className="p-1.5 rounded-md bg-slate-800 hover:bg-violet-600 text-slate-200"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <Armchair className="w-4 h-4 text-violet-400" />
        <span className="text-[10px] text-slate-400 [writing-mode:vertical-rl]">
          가구 ({project.furniture.length})
        </span>
      </aside>
    );
  }

  return (
    <aside className="w-48 2xl:w-52 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 select-none overflow-hidden">
      {/* 헤더 */}
      <div className="p-2.5 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Armchair className="w-4 h-4 text-violet-400" />
          <span className="text-xs font-bold text-slate-100">
            가구·욕실 ({project.furniture.length})
          </span>
        </div>
        <button
          type="button"
          onClick={() => setLeftSidebarOpen(false)}
          title="가구 패널 접기"
          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* 배치 안 A / B / C 비교 슬롯 */}
      <div className="p-2.5 border-b border-slate-800 bg-slate-950/60 space-y-1.5">
        <div className="text-[11px] font-semibold text-amber-300 flex items-center justify-between">
          <span>배치 안 비교 (A/B/C)</span>
          <span className="text-[10px] text-slate-400">원클릭 전환</span>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {SLOTS.map((slot) => {
            const saved = layoutSlots[slot];
            const isActive = activeSlot === slot;
            return (
              <div key={slot} className="flex flex-col gap-1">
                <button
                  type="button"
                  disabled={!saved}
                  onClick={() => loadLayoutSlot(slot)}
                  title={saved ? `안 ${slot} 불러오기 (${saved.length}개)` : `먼저 안 ${slot}에 저장해 줘`}
                  className={`py-1 rounded text-[11px] font-bold border transition ${
                    isActive
                      ? 'bg-violet-600 border-violet-400 text-white'
                      : saved
                        ? 'bg-slate-800 border-slate-600 text-slate-100 hover:bg-slate-700'
                        : 'bg-slate-900/60 border-slate-800 text-slate-600 cursor-not-allowed'
                  }`}
                >
                  안 {slot}
                  {saved ? ` (${saved.length})` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => saveLayoutSlot(slot)}
                  title={`현재 가구 배치를 안 ${slot}에 저장`}
                  className="flex items-center justify-center gap-0.5 py-0.5 rounded bg-slate-800/80 hover:bg-emerald-700/60 text-[10px] text-slate-300 hover:text-white"
                >
                  <Save className="w-2.5 h-2.5" /> 저장
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 검색창 + 전체 펼치기/접기 */}
      <div className="px-2 pt-2 space-y-1.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="가구 검색 (예: 화분, 다운라이트)"
            className="w-full bg-slate-950 border border-slate-800 rounded-md pl-7 pr-2 py-1 text-[11px] text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={toggleAllGroups}
            className="text-[10px] text-slate-400 hover:text-violet-300 transition px-1"
          >
            {allExpanded ? '▲ 전체 접기' : '▼ 전체 펼치기'}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {GROUPS.map((group) => {
          const isSearching = searchQuery.trim().length > 0;
          const items = FURNITURE_CATALOG.filter(
            (item) =>
              item.group === group &&
              (!isSearching ||
                item.name.toLowerCase().includes(searchQuery.trim().toLowerCase()))
          );
          if (items.length === 0) return null;
          const isOpen = isSearching || Boolean(openGroups[group]);
          return (
            <div key={group} className="space-y-1">
              <button
                type="button"
                onClick={() => toggleGroup(group)}
                className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-[11px] font-bold transition border ${
                  isOpen
                    ? 'bg-violet-950/60 border-violet-500/40 text-violet-200'
                    : 'bg-slate-950/70 border-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span>
                  {group}{' '}
                  <span className="text-[10px] font-normal text-slate-400">({items.length})</span>
                </span>
                <span className="text-[10px] leading-none text-violet-300">
                  {isOpen ? '▲' : '▼'}
                </span>
              </button>
              {isOpen && (
                <div className="grid grid-cols-1 gap-1 pt-0.5">
                  {items.map((item) => (
                    <button
                      key={item.category}
                      type="button"
                      onClick={() => addFurniture(item.category)}
                      title={
                        item.koDesc
                          ? `${item.name} (${item.dimensionsMm.width}×${item.dimensionsMm.depth}×${item.dimensionsMm.height}mm)\n${item.koDesc}`
                          : `${item.name} (${item.dimensionsMm.width}×${item.dimensionsMm.depth}×${item.dimensionsMm.height}mm)\n클릭하면 현재 방에 바로 배치해`
                      }
                      className="flex items-center justify-between px-2 py-1.5 rounded-md bg-slate-950/70 hover:bg-violet-600/25 border border-slate-800 hover:border-violet-500/50 text-left transition group"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm leading-none">{item.shortIcon}</span>
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-slate-200 group-hover:text-white truncate">
                            {item.name}
                          </div>
                          <div className="text-[9px] font-mono text-slate-500">
                            {item.dimensionsMm.width}×{item.dimensionsMm.depth}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] text-violet-400 opacity-0 group-hover:opacity-100 font-bold">
                        +추가
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};
