/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  HelpCircle, 
  TrendingUp, 
  Users, 
  Activity, 
  ShieldAlert, 
  ArrowRight, 
  Sparkles, 
  ChevronRight, 
  UserCheck 
} from 'lucide-react';
import { AIVDataState, AIVRisk, AIVTask, AIVBlocker } from '../types';

interface OperationalDashboardProps {
  state: AIVDataState;
  onUpdateTask: (taskId: string, progress: number, status?: string) => Promise<void>;
  onResolveBlocker: (blockerId: string) => Promise<void>;
  currentPersona: string;
}

export default function OperationalDashboard({ 
  state, 
  onUpdateTask, 
  onResolveBlocker,
  currentPersona 
}: OperationalDashboardProps) {
  const [loadingAssessment, setLoadingAssessment] = useState(false);
  const [aiReport, setAiReport] = useState<string | null>(null);

  const activeRisks = state.risks || [];
  const activeBlockers = state.blockers.filter(b => b.status === 'active');
  const tasks = state.tasks || [];
  const completedTasks = tasks.filter(t => t.status === 'completed');
  const overdueTasks = tasks.filter(t => t.status === 'overdue');
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress');

  // Trigger Gemini Strategic Assessment
  const handleAssessRisks = async () => {
    setLoadingAssessment(true);
    setAiReport(null);
    try {
      const res = await fetch('/api/assess-risks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (data.error) {
        alert(data.error);
      } else {
        setAiReport(data.report);
      }
    } catch (err) {
      console.error(err);
      alert('Có lỗi xảy ra khi phân tích rủi ro bằng AI.');
    } finally {
      setLoadingAssessment(false);
    }
  };

  // Render Risk Type Badge
  const renderRiskType = (type: string) => {
    switch (type) {
      case 'overdue_task':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-rose-500/10 text-rose-300 border border-rose-500/20">
            <Clock className="w-3.5 h-3.5" /> Quá hạn
          </span>
        );
      case 'high_impact_dependency':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20">
            <AlertTriangle className="w-3.5 h-3.5" /> Phụ thuộc nghiêm trọng
          </span>
        );
      case 'repeated_blocker':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-purple-500/10 text-purple-300 border border-purple-500/20">
            <ShieldAlert className="w-3.5 h-3.5" /> Điểm nghẽn lặp lại
          </span>
        );
      case 'stale_task':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-sky-500/10 text-sky-300 border border-sky-200/20">
            <Clock className="w-3.5 h-3.5" /> Chậm tiến độ / Stale
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-white/5 text-slate-300 border border-white/10">
            Rủi ro vận hành
          </span>
        );
    }
  };

  return (
    <div className="space-y-6" id="ops-dashboard-view">
      
      {/* Welcome banner depending on Persona */}
      <div className="bg-white/5 backdrop-blur-md p-6 rounded-2xl border border-white/10 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <span>Chào mừng quay trở lại,</span> 
            <span className="text-indigo-300">
              {currentPersona === 'team_lead' && 'Team Lead / Program Manager'}
              {currentPersona === 'core' && 'Thành viên Core Team'}
              {currentPersona === 'executive' && 'Ban điều hành AIV'}
              {currentPersona === 'new_volunteer' && 'Volunteer'}
            </span>
          </h2>
          <p className="text-slate-300 text-sm mt-1 max-w-2xl">
            AIV Nexus đã quét hệ thống lúc 10:31 sáng. Chúng tôi phát hiện <span className="font-semibold text-rose-400">{activeRisks.length} tín hiệu rủi ro chủ động</span> cần xử lý ngay để giữ tiến độ Workshop tháng 8 diễn ra đúng lộ trình.
          </p>
        </div>
        
        {currentPersona === 'executive' || currentPersona === 'team_lead' ? (
          <button
            onClick={handleAssessRisks}
            disabled={loadingAssessment}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600/80 hover:bg-indigo-600 disabled:bg-indigo-800/50 text-white font-semibold rounded-xl text-sm border border-indigo-500/30 transition-all duration-200 shadow-md hover:shadow-indigo-500/15 cursor-pointer self-start md:self-auto"
            id="assess-risks-btn"
          >
            <Sparkles className="w-4 h-4 text-indigo-200" />
            {loadingAssessment ? 'AI Đang Đánh Giá...' : 'Phân Tích Chiến Lược AI'}
          </button>
        ) : null}
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="kpi-grid">
        <div className="bg-white/5 backdrop-blur-md p-5 rounded-2xl border border-white/10 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold font-mono">Tài liệu đã cấu trúc</span>
            <h3 className="text-2xl font-bold text-white mt-1">{state.documents.length}</h3>
            <span className="text-xs text-emerald-400 font-medium mt-1 inline-flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> Toàn diện
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center border border-white/10 text-slate-300">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white/5 backdrop-blur-md p-5 rounded-2xl border border-white/10 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold font-mono">Tiến độ công việc</span>
            <h3 className="text-2xl font-bold text-white mt-1">
              {completedTasks.length} / {tasks.length}
            </h3>
            <span className="text-xs text-indigo-300 font-medium mt-1 block">
              Đạt {tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0}% hoàn thành
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 text-indigo-300">
            <CheckCircle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white/5 backdrop-blur-md p-5 rounded-2xl border border-white/10 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold font-mono">Điểm nghẽn (Blockers)</span>
            <h3 className="text-2xl font-bold text-white mt-1">{activeBlockers.length}</h3>
            <span className="text-xs text-rose-400 font-medium mt-1 inline-flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> Đang bị cản trở
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 flex items-center justify-center border border-rose-500/20 text-rose-300">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white/5 backdrop-blur-md p-5 rounded-2xl border border-white/10 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold font-mono">Rủi ro chủ động</span>
            <h3 className="text-2xl font-bold text-white mt-1">{activeRisks.length}</h3>
            <span className="text-xs text-amber-300 font-medium mt-1 block">
              Cần can thiệp khẩn cấp
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20 text-amber-300">
            <ShieldAlert className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Dynamic AI Report Section */}
      <AnimatePresence>
        {aiReport && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            className="bg-[#0f172a]/95 text-slate-100 p-6 rounded-2xl border border-white/10 shadow-2xl space-y-4 backdrop-blur-md"
            id="ai-strategic-report"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
                <h3 className="font-bold text-base text-white tracking-wide">
                  BÁO CÁO ĐÁNH GIÁ RỦI RO CHIẾN LƯỢC - NEXUS CRO
                </h3>
              </div>
              <button 
                onClick={() => setAiReport(null)}
                className="text-slate-300 hover:text-white text-xs px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 cursor-pointer transition-colors"
              >
                Đóng báo cáo
              </button>
            </div>
            
            <div className="prose prose-invert prose-sm max-w-none font-sans leading-relaxed text-slate-300 space-y-4 max-h-[450px] overflow-y-auto pr-2">
              {aiReport.split('\n').map((line, i) => {
                if (line.startsWith('# ')) {
                  return <h1 key={i} className="text-lg font-bold text-white mt-4 first:mt-0">{line.replace('# ', '')}</h1>;
                }
                if (line.startsWith('## ')) {
                  return <h2 key={i} className="text-base font-semibold text-indigo-300 mt-3">{line.replace('## ', '')}</h2>;
                }
                if (line.startsWith('### ')) {
                  return <h3 key={i} className="text-sm font-semibold text-slate-200 mt-2">{line.replace('### ', '')}</h3>;
                }
                if (line.startsWith('- ') || line.startsWith('* ')) {
                  return <li key={i} className="ml-4 list-disc pl-1 text-slate-300">{line.substring(2)}</li>;
                }
                if (line.trim() === '') return <div key={i} className="h-2" />;
                return <p key={i} className="text-sm text-slate-300">{line}</p>;
              })}
            </div>

            <div className="bg-white/5 p-3.5 rounded-xl border border-white/10 flex items-center justify-between text-xs text-slate-400">
              <span>Được biên soạn tự động dựa trên updates & meeting notes thời gian thực của AIV.</span>
              <span className="font-mono text-indigo-400">Model: gemini-3.5-flash</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Grid: Active Risks (Left) & Active Blockers/Overdue Tasks (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Active Risks column (Takes 2/3 of space on desktop) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 className="font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-400" />
              Tín Hiệu Rủi Ro Chủ Động ({activeRisks.length})
            </h3>
            <span className="text-xs text-slate-400 font-medium font-mono">Bởi Rule Engine & AI</span>
          </div>

          {activeRisks.length === 0 ? (
            <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-8 text-center space-y-3">
              <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-400 mx-auto">
                <CheckCircle className="w-6 h-6" />
              </div>
              <p className="text-slate-200 font-medium text-sm">Tuyệt vời! Không phát hiện rủi ro vận hành nào.</p>
              <p className="text-slate-400 text-xs">Mọi công việc, điểm nghẽn và thời hạn đang hoạt động trơn tru.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeRisks.map((risk, index) => (
                <motion.div
                  key={risk.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-white/20 transition-all duration-200 shadow-xs"
                >
                  {/* Risk header */}
                  <div className="p-4 bg-white/5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      {renderRiskType(risk.type)}
                      <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider font-mono">
                        Team {risk.team}
                      </span>
                    </div>
                    <span className="text-[11px] text-rose-300 bg-rose-500/15 border border-rose-500/10 px-2 py-0.5 rounded font-mono font-medium">
                      Critical Risk
                    </span>
                  </div>

                  {/* Risk Content */}
                  <div className="p-5 space-y-4">
                    <div>
                      <h4 className="font-bold text-white text-sm">{risk.title}</h4>
                      <p className="text-slate-300 text-xs mt-1 leading-relaxed">
                        {risk.description}
                      </p>
                    </div>

                    {/* Impact Box */}
                    {risk.impact && (
                      <div className="bg-rose-500/5 p-3.5 rounded-xl border border-rose-500/10 text-xs text-rose-200 flex gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        <div>
                          <strong className="font-semibold block text-rose-300">Hệ quả / Tác động:</strong>
                          <span className="text-slate-300">{risk.impact}</span>
                        </div>
                      </div>
                    )}

                    {/* Proposed Action Box */}
                    {risk.proposedAction && (
                      <div className="bg-emerald-500/10 p-4 rounded-xl border border-emerald-500/20 text-xs text-slate-200 space-y-2">
                        <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                          <UserCheck className="w-4 h-4 text-emerald-400" />
                          <span>Hành Động Khuyên Nghị:</span>
                        </div>
                        <p className="text-slate-300 leading-relaxed pl-5 list-item">
                          {risk.proposedAction}
                        </p>
                      </div>
                    )}

                    {/* Related items references */}
                    {((risk.relatedIds?.tasks && risk.relatedIds.tasks.length > 0) || 
                      (risk.relatedIds?.blockers && risk.relatedIds.blockers.length > 0)) && (
                      <div className="flex items-center gap-2 pt-2 border-t border-white/10 text-[11px]">
                        <span className="text-slate-400 font-medium">Đầu việc liên quan:</span>
                        <div className="flex flex-wrap gap-1.5">
                          {risk.relatedIds.tasks?.map(tId => (
                            <span key={tId} className="bg-white/5 hover:bg-white/10 text-slate-300 px-2 py-0.5 rounded font-mono border border-white/5 transition-colors">
                              {tId}
                            </span>
                          ))}
                          {risk.relatedIds.blockers?.map(bId => (
                            <span key={bId} className="bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-mono border border-amber-500/20 transition-colors">
                              {bId}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Task Control & Blocker Actions Column (Takes 1/3 of space) */}
        <div className="space-y-6">
          
          {/* Quick task progress update */}
          <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-400" />
                Đầu Việc Gần Hạn
              </h3>
              <span className="text-xs text-slate-400 font-medium font-mono">Core team</span>
            </div>

            {inProgressTasks.length === 0 && overdueTasks.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">Không có đầu việc nào cần xử lý gấp.</p>
            ) : (
              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                {[...overdueTasks, ...inProgressTasks].slice(0, 4).map(task => (
                  <div key={task.id} className="space-y-1.5 p-3 rounded-xl bg-white/3 border border-white/5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200 truncate max-w-[150px]">{task.title}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-medium font-mono ${task.status === 'overdue' ? 'bg-rose-500/15 text-rose-300 border border-rose-500/10' : 'bg-white/5 text-slate-300 border border-white/5'}`}>
                        {task.status === 'overdue' ? 'Quá hạn' : 'Đang làm'}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Phụ trách: <strong>{task.owner}</strong></span>
                      <span className="font-mono text-[10px]">DL: {task.deadline}</span>
                    </div>

                    {/* Progress Slider (Human-in-the-loop) */}
                    <div className="pt-2">
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                        <span>Tiến độ:</span>
                        <span className="font-bold font-mono text-white">{task.progress}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={task.progress}
                        onChange={(e) => onUpdateTask(task.id, Number(e.target.value))}
                        className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Blockers resolution */}
          <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Điểm Nghẽn Cần Gỡ ({activeBlockers.length})
              </h3>
              <span className="text-xs text-slate-400 font-medium font-mono">Hành động</span>
            </div>

            {activeBlockers.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">Hiện không có điểm nghẽn hoạt động.</p>
            ) : (
              <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                {activeBlockers.map(blocker => (
                  <div key={blocker.id} className="p-3.5 rounded-xl border border-amber-500/20 bg-amber-500/5 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white truncate max-w-[150px]">{blocker.taskName}</span>
                      <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-amber-500/10 border border-amber-500/20 text-amber-300">
                        Active
                      </span>
                    </div>
                    
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      {blocker.description}
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-white/5 pt-2 mt-1">
                      <span>Cần gỡ: <strong>{blocker.owner}</strong></span>
                      <button
                        onClick={() => onResolveBlocker(blocker.id)}
                        className="px-2.5 py-1 bg-indigo-600/80 hover:bg-indigo-600 text-white font-semibold rounded-md border border-indigo-500/20 transition-all cursor-pointer"
                      >
                        Đã Gỡ Xong
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
