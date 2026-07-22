/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  AlertTriangle, 
  Bookmark, 
  Layers, 
  Trash2, 
  Eye, 
  CheckSquare, 
  Search,
  ChevronRight,
  Database,
  User,
  Users
} from 'lucide-react';
import { AIVDataState, AIVDocument } from '../types';

interface DataRepositoriesProps {
  state: AIVDataState;
  onDeleteDocument: (docId: string) => Promise<void>;
  onUpdateTask: (taskId: string, progress: number, status?: string) => Promise<void>;
  onResolveBlocker: (blockerId: string) => Promise<void>;
}

export default function DataRepositories({ 
  state, 
  onDeleteDocument, 
  onUpdateTask, 
  onResolveBlocker 
}: DataRepositoriesProps) {
  const [activeSubTab, setActiveSubTab] = useState<'documents' | 'tasks' | 'blockers' | 'decisions' | 'dependencies' | 'persons' | 'teams'>('documents');
  const [selectedDoc, setSelectedDoc] = useState<AIVDocument | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Filtering based on search term
  const filterBySearch = (text: string) => {
    return text.toLowerCase().includes(searchTerm.toLowerCase());
  };

  const filteredDocs = state.documents.filter(d => filterBySearch(d.title) || filterBySearch(d.content) || filterBySearch(d.team));
  const filteredTasks = state.tasks.filter(t => filterBySearch(t.title) || filterBySearch(t.owner) || filterBySearch(t.team));
  const filteredBlockers = state.blockers.filter(b => filterBySearch(b.taskName) || filterBySearch(b.description) || filterBySearch(b.owner));
  const filteredDecisions = state.decisions.filter(d => filterBySearch(d.title) || filterBySearch(d.context) || filterBySearch(d.team));
  const filteredDeps = state.dependencies.filter(dep => filterBySearch(dep.task) || filterBySearch(dep.blockedBy) || filterBySearch(dep.owner));
  const filteredPersons = (state.persons || []).filter(p => filterBySearch(p.name) || filterBySearch(p.team));
  const filteredTeams = (state.teams || []).filter(t => filterBySearch(t.name));

  return (
    <div className="space-y-6" id="data-repos-view">
      
      {/* Search and Navigation Headers */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Database className="w-5.5 h-5.5 text-indigo-400" />
            Kho Dữ Liệu Vận Hành Tổ Chức
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            Tra cứu, kiểm tra và dọn dẹp các thông tin, tài liệu thô hoặc đầu việc đã trích xuất trong hệ thống.
          </p>
        </div>

        {/* Global Search box within repo */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm kiếm nhanh trong kho..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-900/60 border border-white/10 focus:outline-none focus:border-indigo-500 rounded-xl text-white placeholder-slate-500"
          />
        </div>
      </div>

      {/* Tab Selectors */}
      <div className="flex flex-wrap gap-2" id="repo-tabs-selectors">
        {[
          { id: 'documents', label: 'Báo Cáo Gốc (Documents)', count: state.documents.length, icon: FileText },
          { id: 'tasks', label: 'Đầu Việc Trích Xuất (Tasks)', count: state.tasks.length, icon: CheckSquare },
          { id: 'blockers', label: 'Điểm Nghẽn (Blockers)', count: state.blockers.length, icon: AlertTriangle },
          { id: 'decisions', label: 'Quyết Định (Decisions)', count: state.decisions.length, icon: Bookmark },
          { id: 'dependencies', label: 'Mối Phụ Thuộc (Dependencies)', count: state.dependencies.length, icon: Layers },
          { id: 'persons', label: 'Nhân Sự (Persons)', count: (state.persons || []).length, icon: User },
          { id: 'teams', label: 'Nhóm (Teams)', count: (state.teams || []).length, icon: Users }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveSubTab(tab.id as any);
                setSelectedDoc(null);
              }}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                isActive 
                  ? 'bg-indigo-600/80 border-indigo-500/30 text-white shadow-xs' 
                  : 'bg-white/5 border-white/10 hover:border-white/20 hover:bg-white/10 text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${isActive ? 'bg-indigo-500 text-white' : 'bg-white/10 text-slate-400'}`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Content Area split based on active Tab */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main List Column (Takes 2/3 space on desktop) */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* 1. DOCUMENTS TAB */}
          {activeSubTab === 'documents' && (
            <div className="space-y-3">
              {filteredDocs.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md">Không tìm thấy tài liệu gốc nào.</p>
              ) : (
                filteredDocs.map((doc) => (
                  <div 
                    key={doc.id}
                    className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all flex items-start justify-between gap-4 backdrop-blur-md"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-white/10 text-slate-300 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border border-white/5">
                          {doc.type === 'weekly_update' ? 'Cập nhật tuần' : doc.type === 'meeting_note' ? 'Biên bản họp' : 'Thảo luận'}
                        </span>
                        <span className="text-[10px] text-indigo-400 font-semibold bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded-lg">
                          Team {doc.team}
                        </span>
                      </div>
                      <h4 className="font-bold text-white text-sm">{doc.title}</h4>
                      <p className="text-slate-400 text-[11px]">
                        Đăng bởi: <strong className="text-slate-300">{doc.author}</strong> ngày {doc.date}
                      </p>
                      <p className="text-slate-300 text-xs line-clamp-2 max-w-xl leading-relaxed font-sans">
                        {doc.content}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => setSelectedDoc(doc)}
                        className="p-2 bg-white/5 hover:bg-white/10 border border-white/5 text-slate-300 rounded-lg transition-colors cursor-pointer"
                        title="Xem chi tiết báo cáo gốc"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm('Xóa tài liệu này sẽ xóa TOÀN BỘ các đầu việc, khó khăn và quyết định đi kèm tài liệu đó trong hệ thống. Bạn có chắc chắn?')) {
                            onDeleteDocument(doc.id);
                          }
                        }}
                        className="p-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-400 rounded-lg transition-colors cursor-pointer"
                        title="Xóa tài liệu và các trích xuất liên quan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 2. TASKS TAB */}
          {activeSubTab === 'tasks' && (
            <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-md">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-white/3 border-b border-white/10 text-slate-400 font-bold font-mono">
                      <th className="p-4">Tên Công Việc</th>
                      <th className="p-4">Người Phụ Trách</th>
                      <th className="p-4">Hạn Chót</th>
                      <th className="p-4">Tiến Độ</th>
                      <th className="p-4">Trạng Thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTasks.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-400">Không tìm thấy đầu việc nào.</td>
                      </tr>
                    ) : (
                      filteredTasks.map((task) => (
                        <tr key={task.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                          <td className="p-4 text-xs font-sans">
                            <div>
                              <span className="font-bold text-white block">{task.title}</span>
                              <span className="text-[10px] text-slate-400 font-semibold uppercase mt-0.5 inline-block font-mono">Team {task.team}</span>
                            </div>
                          </td>
                          <td className="p-4 font-semibold text-slate-200">{task.owner}</td>
                          <td className="p-4 font-mono font-medium text-slate-400">{task.deadline}</td>
                          <td className="p-4">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                                <span className="font-bold">{task.progress}%</span>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="100"
                                value={task.progress}
                                onChange={(e) => onUpdateTask(task.id, Number(e.target.value))}
                                className="w-24 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                              />
                            </div>
                          </td>
                          <td className="p-4">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              task.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                              task.status === 'overdue' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                              task.status === 'in_progress' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                              'bg-white/5 text-slate-400 border border-white/10'
                            }`}>
                              {task.status === 'completed' && 'Đã xong'}
                              {task.status === 'overdue' && 'Quá hạn'}
                              {task.status === 'in_progress' && 'Đang làm'}
                              {task.status === 'pending' && 'Chưa bắt đầu'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. BLOCKERS TAB */}
          {activeSubTab === 'blockers' && (
            <div className="space-y-3">
              {filteredBlockers.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md">Không tìm thấy điểm nghẽn nào.</p>
              ) : (
                filteredBlockers.map((blocker) => (
                  <div key={blocker.id} className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all space-y-3 backdrop-blur-md">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">Đầu việc ảnh hưởng: "{blocker.taskName}"</span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                        blocker.status === 'active' 
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' 
                          : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      }`}>
                        {blocker.status === 'active' ? 'Active' : 'Resolved'}
                      </span>
                    </div>

                    <p className="text-slate-200 text-xs font-semibold leading-relaxed font-sans">
                      {blocker.description}
                    </p>

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-400 border-t border-white/10 pt-3">
                      <span>Người chịu trách nhiệm tháo gỡ: <strong className="text-slate-300">{blocker.owner}</strong> (Team {blocker.team})</span>
                      {blocker.status === 'active' && (
                        <button
                          onClick={() => onResolveBlocker(blocker.id)}
                          className="px-3 py-1 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/20 font-bold rounded-xl cursor-pointer text-xs transition-colors"
                        >
                          Đánh Dấu Đã Giải Quyết Xong
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 4. DECISIONS TAB */}
          {activeSubTab === 'decisions' && (
            <div className="space-y-3">
              {filteredDecisions.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md">Không tìm thấy quyết định nào.</p>
              ) : (
                filteredDecisions.map((dec) => (
                  <div key={dec.id} className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all space-y-3 backdrop-blur-md">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-indigo-400 font-semibold bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded uppercase font-mono">Team {dec.team}</span>
                      <span className="text-xs text-slate-400 font-mono font-semibold">{dec.date}</span>
                    </div>

                    <div>
                      <h4 className="font-bold text-white text-sm leading-snug">{dec.title}</h4>
                      <p className="text-slate-300 text-xs mt-1.5 leading-relaxed bg-white/3 p-3 rounded-xl border border-white/5 font-sans">
                        <strong>Bối cảnh & Nguyên nhân:</strong> {dec.context}
                      </p>
                    </div>

                    {dec.sourceQuote && (
                      <div className="bg-indigo-500/5 p-2.5 rounded border border-indigo-500/20 text-[11px] text-indigo-200 font-mono flex gap-1.5">
                        <Bookmark className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-indigo-300 block text-[9px] uppercase tracking-wider">Trích dẫn nguồn chứng minh từ biên bản:</span>
                          <span className="italic">"{dec.sourceQuote}"</span>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* 5. DEPENDENCIES TAB */}
          {activeSubTab === 'dependencies' && (
            <div className="space-y-3">
              {filteredDeps.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md">Không tìm thấy mối phụ thuộc nào.</p>
              ) : (
                filteredDeps.map((dep) => (
                  <div key={dep.id} className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all space-y-3 backdrop-blur-md">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-sky-400 font-semibold bg-sky-500/10 px-1.5 py-0.5 rounded uppercase font-mono">Liên kết phụ thuộc</span>
                      <span className="text-xs text-slate-400">Team giải quyết: <strong className="text-slate-300">{dep.team}</strong></span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-3 py-1 text-xs">
                      <div className="bg-rose-500/5 p-3 rounded-xl border border-rose-500/10">
                        <span className="text-[9px] uppercase font-bold text-slate-500 block mb-1">Công việc bị chậm</span>
                        <span className="font-bold text-white">{dep.task}</span>
                      </div>
                      <div className="text-center font-bold text-slate-500">
                        <ChevronRight className="w-6 h-6 mx-auto text-slate-500 hidden sm:block" />
                        <span className="sm:hidden block py-1">đang chờ ➔</span>
                      </div>
                      <div className="bg-emerald-500/5 p-3 rounded-xl border border-emerald-500/10">
                        <span className="text-[9px] uppercase font-bold text-slate-500 block mb-1">Đầu ra kỹ thuật đang chờ</span>
                        <span className="font-bold text-white">{dep.blockedBy}</span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-[11px] text-slate-400 border-t border-white/10 pt-2.5 font-mono">
                      <span>Người tháo gỡ: <strong className="text-slate-300">{dep.owner}</strong></span>
                      <span className="italic truncate max-w-[170px]">Nguồn: "{dep.sourceQuote}"</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 6. PERSONS TAB */}
          {activeSubTab === 'persons' && (
            <div className="space-y-3">
              {filteredPersons.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md">Không tìm thấy thành viên/nhân sự nào.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredPersons.map((p: any) => (
                    <div key={p.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2 backdrop-blur-md flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-white text-xs">{p.name}</h4>
                          {p.auto_created && (
                            <span className="bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-[8px] font-bold px-1 py-0.2 rounded uppercase font-mono tracking-wider">
                              Tự động tạo
                            </span>
                          )}
                        </div>
                        <p className="text-slate-400 text-[11px] mt-1">Thuộc Team: <strong className="text-slate-200">{p.team}</strong></p>
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono border-t border-white/5 pt-2 mt-2 flex justify-between items-center">
                        <span>Lần nhắc: {p.mention_source_ids?.length || 1} báo cáo</span>
                        <span className="text-indigo-400 truncate max-w-[120px]" title={`ID: ${p.id}`}>ID: {p.id.substring(0, 10)}...</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 7. TEAMS TAB */}
          {activeSubTab === 'teams' && (
            <div className="space-y-3">
              {filteredTeams.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md">Không tìm thấy nhóm/team nào.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredTeams.map((t: any) => (
                    <div key={t.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2 backdrop-blur-md flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-white text-xs">Team {t.name}</h4>
                          {t.auto_created && (
                            <span className="bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-[8px] font-bold px-1 py-0.2 rounded uppercase font-mono tracking-wider">
                              Tự động tạo
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono border-t border-white/5 pt-2 mt-2 flex justify-between items-center">
                        <span>Lần nhắc: {t.mention_source_ids?.length || 1} báo cáo</span>
                        <span className="text-indigo-400 truncate max-w-[120px]" title={`ID: ${t.id}`}>ID: {t.id.substring(0, 10)}...</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Side panel: Document details (Takes 1/3 space on desktop) */}
        <div className="space-y-4">
          <AnimatePresence>
            {selectedDoc ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-[#0f172a]/95 backdrop-blur-md text-slate-100 p-5 rounded-2xl border border-white/10 shadow-lg space-y-4 h-fit"
                id="viewing-doc-detail-panel"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3 font-mono">
                  <span className="text-[10px] text-indigo-400 font-bold uppercase">Chi tiết báo cáo</span>
                  <button 
                    onClick={() => setSelectedDoc(null)} 
                    className="text-slate-300 hover:text-white text-xs px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg cursor-pointer transition-colors"
                  >
                    Đóng panel
                  </button>
                </div>

                <div className="space-y-2">
                  <h4 className="font-bold text-white text-sm leading-snug">{selectedDoc.title}</h4>
                  <p className="text-slate-400 text-xs font-mono">
                    Người báo cáo: <strong className="text-slate-200">{selectedDoc.author}</strong> ({selectedDoc.team}) <br />
                    Ngày gửi: {selectedDoc.date}
                  </p>
                </div>

                <div className="border-t border-white/10 pt-3 text-slate-300 text-xs whitespace-pre-wrap leading-relaxed max-h-[300px] overflow-y-auto pr-1 font-sans">
                  {selectedDoc.content}
                </div>

                <div className="border-t border-white/10 pt-3 flex gap-2">
                  <button
                    onClick={() => {
                      if (confirm('Xóa báo cáo này?')) {
                        onDeleteDocument(selectedDoc.id);
                        setSelectedDoc(null);
                      }
                    }}
                    className="w-full py-2 bg-rose-600/80 hover:bg-rose-600 text-white border border-rose-500/20 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Xóa Tài Liệu Này
                  </button>
                </div>
              </motion.div>
            ) : (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-5 text-center text-xs text-slate-400 py-12 space-y-3 backdrop-blur-md">
                <FileText className="w-10 h-10 text-slate-500 mx-auto" />
                <p className="font-semibold text-slate-300">Mẹo quản lý</p>
                <p className="leading-relaxed font-sans">
                  Nhấp vào biểu tượng kính lúp (<Eye className="w-3.5 h-3.5 inline text-slate-400" />) ở tab Báo cáo gốc để xem toàn văn cập nhật tuần đối chiếu trực tiếp bên cạnh.
                </p>
              </div>
            )}
          </AnimatePresence>
        </div>

      </div>

    </div>
  );
}
