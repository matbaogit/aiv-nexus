/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  BookOpen, 
  ChevronRight, 
  Users, 
  CheckSquare, 
  Sparkles,
  Award
} from 'lucide-react';
import { AIVDataState } from '../types';

interface OnboardingVolunteerProps {
  state: AIVDataState;
  onSelectTab: (tab: string) => void;
}

export default function OnboardingVolunteer({ state, onSelectTab }: OnboardingVolunteerProps) {
  const [checklist, setChecklist] = useState([
    { id: 1, text: "Đăng ký kênh Slack chung của AIV và tham gia group chat Team", completed: true },
    { id: 2, text: "Đọc kỹ Quyết định Vận hành (Địa điểm, Ngân sách, Mô hình Bot dự phòng)", completed: false },
    { id: 3, text: "Tra cứu Ma trận Trách nhiệm (Who's Who) bên dưới để biết ai phụ trách phần nào", completed: false },
    { id: 4, text: "Học quy trình viết báo cáo tuần (Weekly Update) tự do để gửi AI trích xuất", completed: false },
    { id: 5, text: "Chào hỏi mọi người và tự giới thiệu ngắn về bản thân trên kênh #general", completed: false }
  ]);

  const toggleCheck = (id: number) => {
    setChecklist(prev => prev.map(item => item.id === id ? { ...item, completed: !item.completed } : item));
  };

  // Group tasks by owner to see Who's Who (Responsibility Matrix)
  const tasks = state.tasks || [];
  const ownersMap: Record<string, { team: string, tasks: string[], statusCount: { completed: number, active: number } }> = {};
  
  tasks.forEach(task => {
    if (!task.owner) return;
    const owner = task.owner;
    if (!ownersMap[owner]) {
      ownersMap[owner] = { 
        team: task.team, 
        tasks: [], 
        statusCount: { completed: 0, active: 0 } 
      };
    }
    ownersMap[owner].tasks.push(task.title);
    if (task.status === 'completed') {
      ownersMap[owner].statusCount.completed++;
    } else {
      ownersMap[owner].statusCount.active++;
    }
  });

  const decisions = state.decisions || [];

  return (
    <div className="space-y-6" id="volunteer-onboarding-view">
      
      {/* Warm Header greeting */}
      <div className="bg-gradient-to-r from-indigo-950/40 to-slate-950/60 border border-white/10 p-6 rounded-2xl text-white shadow-lg space-y-3 relative overflow-hidden backdrop-blur-md">
        <div className="absolute right-0 bottom-0 opacity-10 translate-x-10 translate-y-10">
          <Award className="w-64 h-64" />
        </div>

        <div className="flex items-center gap-2">
          <span className="bg-indigo-500/30 text-indigo-300 border border-indigo-500/20 px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider font-mono">
            Volunteer Workspace
          </span>
          <span className="text-xs text-indigo-200 inline-flex items-center gap-1 font-mono">
            <Sparkles className="w-3 h-3 text-amber-400" /> Onboarding tự động
          </span>
        </div>

        <h2 className="text-xl font-bold tracking-tight">Chào mừng Volunteer mới gia nhập đội ngũ AIV!</h2>
        <p className="text-slate-300 text-xs leading-relaxed max-w-2xl">
          Chào bạn! Để giúp bạn hòa nhập nhanh chóng mà không làm phiền hay phụ thuộc vào trí nhớ của Ban điều hành, không gian này tổng hợp toàn bộ các hướng dẫn, ma trận nhân sự phụ trách và dòng lịch sử quyết định quan trọng của dự án.
        </p>

        <div className="pt-2 flex flex-wrap gap-3 text-xs">
          <button 
            onClick={() => onSelectTab('qa')}
            className="px-4 py-2 bg-indigo-600/80 hover:bg-indigo-600 text-white font-bold rounded-xl hover:shadow-indigo-500/15 transition-all flex items-center gap-1 cursor-pointer border border-indigo-500/30"
          >
            Sử dụng AI Tra Cứu Ngay <ChevronRight className="w-4 h-4" />
          </button>
          <a 
            href="#responsibility-matrix"
            className="px-4 py-2 bg-white/5 border border-white/10 hover:bg-white/10 text-slate-200 font-semibold rounded-xl transition-all inline-block text-center"
          >
            Xem Ai Phụ Trách Việc Gì
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Onboarding Checklist (Takes 1/3) */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5 shadow-xs space-y-4 backdrop-blur-md">
          <h3 className="font-bold text-white text-sm flex items-center gap-2 border-b border-white/10 pb-3 font-mono">
            <CheckSquare className="w-4 h-4 text-indigo-400" />
            Lộ Trình Onboarding Của Bạn
          </h3>

          <div className="space-y-3">
            {checklist.map(item => (
              <div 
                key={item.id} 
                onClick={() => toggleCheck(item.id)}
                className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-white/5 transition-colors cursor-pointer text-xs"
              >
                <input
                  type="checkbox"
                  checked={item.completed}
                  onChange={() => {}} // Handled by div click
                  className="rounded text-indigo-500 focus:ring-indigo-500 mt-0.5 shrink-0"
                />
                <span className={`leading-relaxed ${item.completed ? 'line-through text-slate-500 font-sans' : 'text-slate-200 font-medium font-sans'}`}>
                  {item.text}
                </span>
              </div>
            ))}
          </div>

          <div className="bg-emerald-500/5 p-3.5 rounded-xl border border-emerald-500/20 text-[11px] text-slate-300 leading-relaxed font-sans">
            <strong className="font-bold text-emerald-400 block mb-1">Mẹo nhỏ onboarding:</strong>
            Nếu bạn băn khoăn "Tại sao dời bài PR?" hoặc "Họp offline ở đâu?", đừng ngần ngại chuyển sang tab **Trợ lý Tra Cứu (QA)** và hỏi trực tiếp. AI chỉ trả lời dựa trên dữ liệu thật.
          </div>
        </div>

        {/* Right: Responsibility Matrix - Who's Who (Takes 2/3) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Who is responsible for what */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 shadow-xs space-y-4 backdrop-blur-md" id="responsibility-matrix">
            <h3 className="font-bold text-white text-sm flex items-center gap-2 border-b border-white/10 pb-3 font-mono">
              <Users className="w-4 h-4 text-indigo-400" />
              Ma Trận Trách Nhiệm (Who's Who trong AIV)
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Object.entries(ownersMap).map(([owner, info]) => (
                <div key={owner} className="p-3.5 rounded-xl border border-white/5 bg-white/3 hover:bg-white/5 transition-colors space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-white text-xs">{owner}</h4>
                      <span className="text-[10px] text-indigo-400 font-semibold bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded-lg mt-1 inline-block">
                        Team {info.team}
                      </span>
                    </div>
                    <div className="text-right text-[10px] font-mono text-slate-400">
                      <span className="text-emerald-400 font-bold">{info.statusCount.completed} xong</span>
                      <span> · </span>
                      <span className="text-indigo-400 font-bold">{info.statusCount.active} active</span>
                    </div>
                  </div>

                  <div className="space-y-1 pt-1.5 border-t border-white/10 text-[11px]">
                    <span className="text-slate-400 font-medium">Đầu việc phụ trách:</span>
                    <ul className="space-y-1 pl-3 font-sans">
                      {info.tasks.map((t, idx) => (
                        <li key={idx} className="list-disc text-slate-300 truncate">
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Key Past Decisions */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 shadow-xs space-y-4 backdrop-blur-md">
            <h3 className="font-bold text-white text-sm flex items-center gap-2 border-b border-white/10 pb-3 font-mono">
              <BookOpen className="w-4 h-4 text-indigo-400" />
              Lịch Sử Quyết Định Vận Hành Cốt Lõi
            </h3>

            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {decisions.slice(0, 4).map((dec) => (
                <div key={dec.id} className="p-3.5 rounded-xl border border-white/10 bg-white/3 space-y-1.5 text-xs hover:border-white/20 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white leading-snug">{dec.title}</span>
                    <span className="text-[10px] text-slate-400 font-mono font-medium">{dec.date}</span>
                  </div>
                  <p className="text-slate-300 text-[11px] leading-relaxed font-sans">
                    <strong>Bối cảnh đưa ra:</strong> {dec.context}
                  </p>
                  <div className="flex items-center justify-between pt-1.5 text-[10px] text-slate-400 border-t border-white/5 font-mono">
                    <span>Quyết định bởi: <strong className="text-slate-200">Team {dec.team}</strong></span>
                    <span className="italic truncate max-w-[150px] text-slate-500">Nguồn: "{dec.sourceQuote}"</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
