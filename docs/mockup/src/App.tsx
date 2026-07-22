/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Bot, 
  Sparkles, 
  LayoutDashboard, 
  FileSpreadsheet, 
  HelpCircle, 
  Database, 
  UserCheck, 
  Users, 
  ChevronDown,
  ShieldAlert,
  CheckCircle,
  Activity,
  Award
} from 'lucide-react';
import { AIVDataState } from './types';
import OperationalDashboard from './components/OperationalDashboard';
import AIExtractor from './components/AIExtractor';
import InstitutionalQA from './components/InstitutionalQA';
import OnboardingVolunteer from './components/OnboardingVolunteer';
import DataRepositories from './components/DataRepositories';

export default function App() {
  const [state, setState] = useState<AIVDataState>({
    documents: [],
    tasks: [],
    blockers: [],
    decisions: [],
    dependencies: [],
    risks: []
  });
  const [loading, setLoading] = useState(true);
  
  // Tab Navigation State
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  
  // Role-play Persona Selection State
  const [persona, setPersona] = useState<string>('team_lead');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Fetch full state from server on mount
  const fetchState = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/state');
      const data = await response.json();
      setState(data);
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu từ máy chủ:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchState();
  }, []);

  // Handle Role/Persona switching
  const handlePersonaChange = (selectedPersona: string) => {
    setPersona(selectedPersona);
    setDropdownOpen(false);
    
    // Automatically route to appropriate tab for UX
    if (selectedPersona === 'new_volunteer') {
      setActiveTab('volunteer');
    } else if (selectedPersona === 'core') {
      setActiveTab('repos');
    } else {
      setActiveTab('dashboard');
    }
  };

  // API Callbacks passed down to child components

  // 1. Confirm and save newly extracted document
  const handleConfirmSave = async (payload: {
    document: {
      title: string;
      content: string;
      date: string;
      author: string;
      team: string;
      type: 'weekly_update' | 'meeting_note' | 'discussion';
    };
    tasks: any[];
    blockers: any[];
    decisions: any[];
    dependencies: any[];
  }) => {
    try {
      const response = await fetch('/api/documents/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (data.success) {
        setState(data.state);
        setActiveTab('dashboard');
      } else {
        alert(data.error || 'Có lỗi xảy ra khi lưu trữ báo cáo.');
      }
    } catch (err) {
      console.error('Lỗi kết nối khi lưu trữ:', err);
      alert('Không thể kết nối tới máy chủ để lưu báo cáo.');
    }
  };

  // 2. Delete a raw document and all its children
  const handleDeleteDocument = async (docId: string) => {
    try {
      const response = await fetch(`/api/documents/${docId}`, {
        method: 'DELETE'
      });
      const data = await response.json();
      if (data.success) {
        setState(data.state);
      } else {
        alert(data.error || 'Có lỗi xảy ra khi xóa báo cáo.');
      }
    } catch (err) {
      console.error('Lỗi kết nối khi xóa tài liệu:', err);
    }
  };

  // 3. Update task progress manually via slider (Human-in-the-loop)
  const handleUpdateTask = async (taskId: string, progress: number) => {
    try {
      const response = await fetch('/api/tasks/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId, progress })
      });
      const data = await response.json();
      if (data.success) {
        setState(data.state);
      }
    } catch (err) {
      console.error('Lỗi kết nối khi cập nhật tiến độ:', err);
    }
  };

  // 4. Resolve blocker manually (Human-in-the-loop)
  const handleResolveBlocker = async (blockerId: string) => {
    try {
      const response = await fetch('/api/blockers/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blockerId })
      });
      const data = await response.json();
      if (data.success) {
        setState(data.state);
      }
    } catch (err) {
      console.error('Lỗi kết nối khi tháo gỡ điểm nghẽn:', err);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#020617] via-[#0f172a] to-[#1e1b4b] flex flex-col font-sans text-slate-200" id="app-container">
      
      {/* Premium Top Navigation Bar */}
      <header className="bg-white/5 border-b border-white/10 sticky top-0 z-50 backdrop-blur-md px-6 py-4 flex items-center justify-between">
        
        {/* Brand identity & logo */}
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white border border-white/10 shadow-lg shadow-indigo-500/10">
            <Bot className="w-5.5 h-5.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-extrabold text-white tracking-tight font-sans">AIV Nexus</h1>
              <span className="bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase font-mono tracking-wider">
                CO-PILOT
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium">Hệ Thống Trợ Lý AI Điều Phối Vận Hành Liên Team</p>
          </div>
        </div>

        {/* Global Stats indicators */}
        <div className="hidden lg:flex items-center gap-6 text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>Kết nối: <strong className="text-slate-200 font-semibold">Tổ chức AIV Active</strong></span>
          </div>
          <div className="flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-rose-400" />
            <span>Phát hiện: <strong className="text-slate-200 font-semibold">{state.risks?.length || 0} rủi ro rà quét</strong></span>
          </div>
          <div className="flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-indigo-400" />
            <span>Công việc: <strong className="text-slate-200 font-semibold">{state.tasks?.length || 0} đầu việc</strong></span>
          </div>
        </div>

        {/* Persona Selector Dropdown (Role Switcher) */}
        <div className="relative" id="persona-selector-container">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 hover:border-white/20 hover:bg-white/10 text-slate-200 font-bold rounded-xl text-xs transition-all cursor-pointer"
          >
            <Users className="w-4 h-4 text-indigo-400" />
            <span>Xem Với Vai Trò: </span>
            <span className="text-indigo-300">
              {persona === 'team_lead' && 'Team Lead'}
              {persona === 'core' && 'Core Team'}
              {persona === 'executive' && 'Ban điều hành'}
              {persona === 'new_volunteer' && 'Volunteer mới'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-slate-900/95 border border-white/10 backdrop-blur-md rounded-xl shadow-2xl py-2 z-50 text-xs text-slate-200">
              <div className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Lựa chọn góc nhìn trải nghiệm:
              </div>
              
              <button
                onClick={() => handlePersonaChange('team_lead')}
                className={`w-full text-left px-4 py-2.5 hover:bg-white/5 transition-colors flex flex-col gap-0.5 cursor-pointer ${persona === 'team_lead' ? 'bg-indigo-500/10 border-r-4 border-indigo-500' : ''}`}
              >
                <strong className="text-slate-200 font-bold">Team Lead / Program Manager</strong>
                <span className="text-[10px] text-slate-400 font-sans">Kiểm soát tiến trình, phát hiện rủi ro, can thiệp blocker.</span>
              </button>

              <button
                onClick={() => handlePersonaChange('core')}
                className={`w-full text-left px-4 py-2.5 hover:bg-white/5 transition-colors flex flex-col gap-0.5 cursor-pointer ${persona === 'core' ? 'bg-indigo-500/10 border-r-4 border-indigo-500' : ''}`}
              >
                <strong className="text-slate-200 font-bold">Thành Viên Core Team</strong>
                <span className="text-[10px] text-slate-400 font-sans">Tra cứu các quyết định chung, quản lý và cập nhật tiến độ.</span>
              </button>

              <button
                onClick={() => handlePersonaChange('executive')}
                className={`w-full text-left px-4 py-2.5 hover:bg-white/5 transition-colors flex flex-col gap-0.5 cursor-pointer ${persona === 'executive' ? 'bg-indigo-500/10 border-r-4 border-indigo-500' : ''}`}
              >
                <strong className="text-slate-200 font-bold">Ban Điều Hành AIV</strong>
                <span className="text-[10px] text-slate-400 font-sans">Nhìn bức tranh toàn cảnh, xem biểu đồ, đánh giá rủi ro AI.</span>
              </button>

              <button
                onClick={() => handlePersonaChange('new_volunteer')}
                className={`w-full text-left px-4 py-2.5 hover:bg-white/5 transition-colors flex flex-col gap-0.5 cursor-pointer ${persona === 'new_volunteer' ? 'bg-indigo-500/10 border-r-4 border-indigo-500' : ''}`}
              >
                <strong className="text-slate-200 font-bold">Volunteer Mới (Onboarding)</strong>
                <span className="text-[10px] text-slate-400 font-sans">Onboard nhanh, xem ma trận trách nhiệm và quyết định trước đó.</span>
              </button>
            </div>
          )}
        </div>

      </header>

      {/* Main Body Layout */}
      <div className="flex-1 flex flex-col md:flex-row">
        
        {/* Left Sidebar Menu */}
        <aside className="w-full md:w-64 bg-white/3 border-r border-white/10 p-5 space-y-6 shrink-0 backdrop-blur-xs">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 font-mono">Menu Hệ Thống</span>
            
            {[
              { id: 'dashboard', label: 'Bảng Vận Hành', icon: LayoutDashboard },
              { id: 'extractor', label: 'Trích Xuất AI', icon: Sparkles },
              { id: 'qa', label: 'Trợ Lý Tra Cứu (QA)', icon: HelpCircle },
              { id: 'volunteer', label: 'Căn Cứ Volunteer mới', icon: Award },
              { id: 'repos', label: 'Kho Dữ Liệu', icon: Database }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-indigo-600/80 border border-indigo-500/30 text-white shadow-lg shadow-indigo-500/10 backdrop-blur-xs' 
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Môi trường</span>
            <div className="text-[11px] text-slate-400 font-mono space-y-1">
              <div>Hệ cơ sở: <span className="font-semibold text-slate-200">In-Memory/Local</span></div>
              <div>Rà quét rủi ro: <span className="font-semibold text-emerald-400">Thời gian thực</span></div>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full overflow-x-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 space-y-4">
              <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-400 font-medium">Đang tải trạng thái cơ sở dữ liệu tổ chức...</p>
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* Dynamic Sub-Tab View Rendering */}
              {activeTab === 'dashboard' && (
                <OperationalDashboard 
                  state={state} 
                  onUpdateTask={handleUpdateTask} 
                  onResolveBlocker={handleResolveBlocker}
                  currentPersona={persona}
                />
              )}

              {activeTab === 'extractor' && (
                <AIExtractor onStateUpdate={setState} state={state} />
              )}

              {activeTab === 'qa' && (
                <InstitutionalQA state={state} />
              )}

              {activeTab === 'volunteer' && (
                <OnboardingVolunteer state={state} onSelectTab={setActiveTab} />
              )}

              {activeTab === 'repos' && (
                <DataRepositories 
                  state={state} 
                  onDeleteDocument={handleDeleteDocument}
                  onUpdateTask={handleUpdateTask}
                  onResolveBlocker={handleResolveBlocker}
                />
              )}

            </div>
          )}
        </main>

      </div>

      {/* Humble footer */}
      <footer className="bg-white/5 border-t border-white/10 py-3 text-center text-[10px] text-slate-400/80 backdrop-blur-md">
        AIV Nexus © 2026 · Hệ thống rà quét tự động hóa rủi ro rảnh tay · Powered by Gemini-3.5-Flash
      </footer>

    </div>
  );
}
