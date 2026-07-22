/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Sparkles, 
  ArrowRight, 
  Trash2, 
  CheckCircle, 
  FileText, 
  AlertTriangle, 
  Bookmark, 
  Plus, 
  Calendar, 
  User, 
  Briefcase,
  History,
  Check,
  RefreshCw,
  Clock,
  UserCheck
} from 'lucide-react';
import { ExtractionResult, AIVTask, AIVBlocker, AIVDecision, AIVDependency } from '../types';

interface AIExtractorProps {
  onStateUpdate: (newState: any) => void;
  state: any;
}

// Vietnamese Realistic Templates for easy testing
const TEMPLATES = [
  {
    title: "Bản cập nhật tuần - Team Content - 16/07/2026",
    author: "Hà (Lead Content)",
    team: "Content",
    type: "weekly_update" as const,
    content: `Báo cáo tuần Team Content (Biên soạn tài liệu & giáo trình):
- Đã cơ bản hoàn thành dự thảo khung chương trình đào tạo cho Workshop tháng 8. Hà đang viết slide chi tiết cho Module 1 & 2.
- Sự cố nghiêm trọng: Tiến độ viết slide chi tiết đang bị trì hoãn do chờ đợi bộ template slides chuẩn từ Team Marketing (bạn Vy Designer phụ trách thiết kế). Deadline cũ là 14/07 nhưng Vy báo chưa được hướng dẫn quy trình, dẫn đến Team Content bị đứng hình.
- Quyết định đột xuất: Cả team thống nhất chuyển sang viết trước nội dung text thô trên Google Docs để kịp tiến độ, không chờ đợi slide template nữa. Dự kiến bàn giao toàn bộ nội dung text thô cho Ban điều hành trước ngày 19/07/2026.
- Đề xuất Ban điều hành bổ sung thêm 1 bạn volunteer hỗ trợ rà soát chính tả và biên tập nội dung, do khối lượng tài liệu lần này quá dày.`
  },
  {
    title: "Biên bản họp chuẩn bị Venue - Ban Vận Hành - 12/07/2026",
    author: "Chị Lan (Vận hành)",
    team: "Executive",
    type: "meeting_note" as const,
    content: `BIÊN BẢN HỌP BÀN VỀ ĐỊA ĐIỂM WORKSHOP THÁNG 8
Thời gian: 09h00 ngày 12/07/2026
Thành phần: Chị Lan, NamLT, Hoàng Nam.

Nội dung và quyết định:
1. Đã khảo sát 3 địa điểm co-working space tại Quận 1 và Quận 3. Quyết định chính thức chọn chi nhánh 'Dreamplex Điện Biên Phủ' tại Quận Bình Thạnh làm nơi tổ chức vì có sảnh lớn sức chứa 80 người và trang bị máy chiếu cấu hình cao.
2. Hoàng Nam (Marketing) chịu trách nhiệm liên hệ đặt cọc trước ngày 18/07/2026. Chi phí đặt cọc là 5 triệu VNĐ, Chị Lan duyệt chi.
3. Vấn đề cản trở (Blocker): Hiện tại, thủ tục ký hợp đồng tài trợ phòng họp đang bị treo vì Ban điều hành chưa có con dấu pháp lý mới. NamLT đang hỗ trợ mượn tư cách pháp nhân từ đối tác liên minh để ký kết.`
  }
];

export default function AIExtractor({ onStateUpdate, state }: AIExtractorProps) {
  // Input fields state
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [team, setTeam] = useState('Marketing');
  const [date, setDate] = useState('2026-07-17');
  const [type, setType] = useState<'weekly_update' | 'meeting_note' | 'discussion'>('weekly_update');
  const [content, setContent] = useState('');

  // App UI state
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [extractedData, setExtractedData] = useState<ExtractionResult | null>(null);
  const [savingItemIds, setSavingItemIds] = useState<Record<string, boolean>>({});
  const [deletingItemIds, setDeletingItemIds] = useState<Record<string, boolean>>({});
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Fetch latest audit logs on mount or when state changes
  const fetchAuditLogs = async () => {
    try {
      const response = await fetch('/api/audit-logs');
      const data = await response.json();
      setAuditLogs(data);
    } catch (err) {
      console.error('Lỗi khi lấy audit logs:', err);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, [state]);

  // Load a template
  const handleLoadTemplate = (tpl: typeof TEMPLATES[0]) => {
    setTitle(tpl.title);
    setAuthor(tpl.author);
    setTeam(tpl.team);
    setType(tpl.type);
    setContent(tpl.content);
    setExtractedData(null);
  };

  // Trigger Gemini API Extraction & Instant Commit (CR-015)
  const handleExtractAndCommit = async () => {
    if (!content.trim()) {
      alert('Vui lòng nhập hoặc chọn nội dung báo cáo.');
      return;
    }

    setLoading(true);
    setExtractedData(null);
    setLoadingMessage('Gemini đang đọc kỹ tài liệu và auto-commit vào bộ nhớ tổ chức...');

    // Rotate loading messages for UX
    const messages = [
      'Gemini đang phân tích ngữ cảnh tài liệu...',
      'Đang tự động trích xuất và đối chiếu nguồn gốc (sourceQuote)...',
      'Đang tự động hóa tạo Person và Team được đề cập...',
      'Đang chạy Vector Search liên kết Blocker ↔ Task tương ứng...',
      'Đang rà quét rủi ro bằng quy tắc nghiệp vụ...',
      'Đã hoàn thành! Đang đồng bộ hóa bộ nhớ vận hành...'
    ];
    let msgIdx = 0;
    const interval = setInterval(() => {
      msgIdx = (msgIdx + 1) % messages.length;
      setLoadingMessage(messages[msgIdx]);
    }, 2000);

    try {
      const response = await fetch('/api/documents/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, title, date, author, team, type })
      });
      const data = await response.json();
      
      if (data.error) {
        alert(data.error);
      } else {
        setExtractedData({
          tasks: data.tasks || [],
          blockers: data.blockers || [],
          decisions: data.decisions || [],
          dependencies: data.dependencies || []
        });
        
        if (data.state) {
          onStateUpdate(data.state);
        }
        
        if (data.isDuplicate) {
          alert('Tài liệu này đã tồn tại trong hệ thống. Hệ thống đã hiển thị dữ liệu lịch sử tương ứng để bạn kiểm toán.');
        } else {
          alert('Đã trích xuất và auto-commit toàn bộ dữ liệu vào bộ nhớ tổ chức thành công! Xem kết quả phía dưới.');
        }
      }
    } catch (err) {
      console.error(err);
      alert('Có lỗi xảy ra trong quá trình trích xuất và lưu trữ dữ liệu.');
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  // Local state edit helper
  const handleLocalFieldChange = (category: keyof ExtractionResult, index: number, field: string, value: any) => {
    if (!extractedData) return;
    const copy = { ...extractedData };
    const items = [...copy[category]] as any[];
    items[index][field] = value;
    copy[category] = items as any;
    setExtractedData(copy);
  };

  // Update an individual item directly in DB (CR-015 Hậu Kiểm sửa tại chỗ)
  const handleSaveItemEdit = async (category: keyof ExtractionResult, index: number) => {
    if (!extractedData) return;
    const item = extractedData[category][index] as any;
    const itemId = item.id;

    setSavingItemIds(prev => ({ ...prev, [itemId]: true }));

    try {
      const response = await fetch('/api/items/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          itemId,
          updatedFields: item,
          actor: author || 'Reviewer'
        })
      });
      const data = await response.json();
      if (data.success) {
        onStateUpdate(data.state);
        // Show subtle checkmark temporarily
        setTimeout(() => {
          setSavingItemIds(prev => {
            const copy = { ...prev };
            delete copy[itemId];
            return copy;
          });
        }, 1000);
      } else {
        alert(data.error || 'Có lỗi xảy ra khi cập nhật.');
        setSavingItemIds(prev => {
          const copy = { ...prev };
          delete copy[itemId];
          return copy;
        });
      }
    } catch (err) {
      console.error(err);
      alert('Không thể kết nối đến máy chủ.');
      setSavingItemIds(prev => {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      });
    }
  };

  // Delete an individual item directly from DB (CR-015 Hậu Kiểm xóa tại chỗ)
  const handleDeleteItem = async (category: keyof ExtractionResult, index: number) => {
    if (!extractedData) return;
    const item = extractedData[category][index] as any;
    const itemId = item.id;

    if (!confirm('Bạn có chắc chắn muốn xóa vĩnh viễn thực thể này khỏi hệ thống cơ sở dữ liệu?')) {
      return;
    }

    setDeletingItemIds(prev => ({ ...prev, [itemId]: true }));

    try {
      const response = await fetch('/api/items/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          itemId,
          actor: author || 'Reviewer'
        })
      });
      const data = await response.json();
      if (data.success) {
        // Remove from local display state too
        const copy = { ...extractedData };
        copy[category] = copy[category].filter((_, i) => i !== index) as any;
        setExtractedData(copy);
        onStateUpdate(data.state);
      } else {
        alert(data.error || 'Có lỗi xảy ra khi xóa thực thể.');
      }
    } catch (err) {
      console.error(err);
      alert('Không thể kết nối đến máy chủ.');
    } finally {
      setDeletingItemIds(prev => {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      });
    }
  };

  return (
    <div className="space-y-8" id="ai-extractor-view">
      
      {/* Intro section */}
      <div className="border-b border-white/10 pb-4">
        <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
          <Sparkles className="w-5.5 h-5.5 text-indigo-400" />
          Inbox Trích Xuất & Tự Động Lưu Trữ (Auto-Commit)
        </h2>
        <p className="text-slate-300 text-xs mt-1">
          Hệ thống loại bỏ bước xác nhận thủ công rườm rà. Chỉ cần paste nội dung, AI sẽ trích xuất, đối chiếu độ tin cậy của nguồn dẫn (source_quote), tự động đăng ký Person/Team mới, liên kết rủi ro qua mô hình Vector Search và <strong>lưu trực tiếp vào bộ lưu trữ lịch sử</strong> của tổ chức AIV.
        </p>
      </div>

      {!extractedData ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Input Form */}
          <div className="lg:col-span-2 bg-white/5 border border-white/10 rounded-2xl p-5 shadow-xs space-y-4 backdrop-blur-md">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FileText className="w-4.5 h-4.5 text-indigo-400" />
              Soạn hoặc Dán Báo Cáo
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tiêu đề tài liệu</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Báo cáo tuần Team Dev - 15/07"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full mt-1 p-3 text-xs bg-slate-900 border border-white/10 hover:border-white/20 text-white rounded-xl focus:outline-none focus:border-indigo-500 font-sans"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Người viết báo cáo</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Tuấn Anh (Lead Dev)"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="w-full mt-1 p-3 text-xs bg-slate-900 border border-white/10 hover:border-white/20 text-white rounded-xl focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Thuộc Team</label>
                <select
                  value={team}
                  onChange={(e) => setTeam(e.target.value)}
                  className="w-full mt-1 p-3 text-xs bg-slate-900 border border-white/10 hover:border-white/20 text-white rounded-xl focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="Dev">Team Dev (Công nghệ)</option>
                  <option value="Marketing">Team Marketing (Truyền thông)</option>
                  <option value="Content">Team Content (Nội dung)</option>
                  <option value="Executive">Ban Điều Hành AIV</option>
                  <option value="General">Chung / Liên Team</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ngày báo cáo</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full mt-1 p-3 text-xs bg-slate-900 border border-white/10 hover:border-white/20 text-white rounded-xl focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Phân loại nguồn</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as any)}
                  className="w-full mt-1 p-3 text-xs bg-slate-900 border border-white/10 hover:border-white/20 text-white rounded-xl focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="weekly_update">Weekly Update (Cập nhật tuần)</option>
                  <option value="meeting_note">Meeting Note (Biên bản họp)</option>
                  <option value="discussion">Slack / Discord Thread (Thảo luận)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nội dung thô (Copy & Paste tự do)</label>
              <textarea
                rows={10}
                placeholder="Nhập ghi chép, tin nhắn thô, cập nhật của volunteer hoặc biên bản họp tại đây..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full mt-1 p-3 text-xs bg-slate-900 border border-white/10 hover:border-white/20 text-white rounded-xl focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>

            <button
              onClick={handleExtractAndCommit}
              disabled={loading}
              className={`w-full py-3.5 rounded-xl text-xs font-bold tracking-wider cursor-pointer border flex items-center justify-center gap-2 transition-all ${
                loading
                  ? 'bg-slate-800 border-white/5 text-slate-500'
                  : 'bg-indigo-600 border-indigo-500/30 text-white hover:bg-indigo-500 hover:shadow-lg hover:shadow-indigo-500/10'
              }`}
            >
              <Sparkles className="w-4 h-4 animate-pulse text-indigo-300" />
              {loading ? 'HỆ THỐNG ĐANG XỬ LÝ...' : 'PHÂN TÍCH VÀ TỰ ĐỘNG COMMIT LƯU TRỮ'}
            </button>
          </div>

          {/* Quick templates helper */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 shadow-xs space-y-4 backdrop-blur-md flex flex-col">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <History className="w-4.5 h-4.5 text-indigo-400" />
              Chọn Mẫu Test Nhanh
            </h3>
            <p className="text-slate-400 text-xs leading-relaxed">
              Dưới đây là các tài liệu mẫu chứa đủ blocker, quyết định, và dependency phức tạp để bạn kiểm thử luồng tự động hóa của AIV Nexus.
            </p>

            <div className="space-y-3 flex-1 overflow-y-auto max-h-[380px] pr-1">
              {TEMPLATES.map((tpl, idx) => (
                <button
                  key={idx}
                  onClick={() => handleLoadTemplate(tpl)}
                  className="w-full text-left p-3.5 bg-slate-900/60 border border-white/10 hover:border-indigo-500/40 hover:bg-indigo-500/5 rounded-xl transition-all group cursor-pointer flex flex-col gap-1.5"
                >
                  <span className="text-xs font-bold text-white group-hover:text-indigo-300 transition-colors">{tpl.title}</span>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400">
                    <span className="flex items-center gap-1"><User className="w-3 h-3" /> {tpl.author}</span>
                    <span className="bg-indigo-500/10 text-indigo-300 px-1 py-0.2 rounded text-[9px] uppercase font-mono">{tpl.team}</span>
                  </div>
                </button>
              ))}
            </div>

            <div className="bg-indigo-950/40 p-3 rounded-xl border border-indigo-500/10 text-[11px] text-indigo-300 leading-relaxed">
              <strong>💡 Lưu ý CR-015:</strong> Mọi cập nhật sẽ bypass hoàn toàn bước xác thực thủ công để tạo lập dữ liệu tức thì. Người điều phối sẽ hậu kiểm sửa sai trực tiếp tại bảng hiển thị kết quả.
            </div>
          </div>

        </div>
      ) : (
        /* Results Section (Human-in-the-loop Post-Audit & Edit) */
        <div className="space-y-6">
          <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle className="w-5.5 h-5.5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Lưu Trữ Tự Động Hoàn Tất (Auto-Committed)</h4>
                <p className="text-xs text-slate-300">Dữ liệu vận hành đã được lưu an toàn vào hệ cơ sở dữ liệu. Bạn có thể hậu kiểm sửa/xóa các dòng sai lệch trực tiếp tại đây.</p>
              </div>
            </div>
            <button
              onClick={() => {
                setExtractedData(null);
                setTitle('');
                setContent('');
              }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl border border-white/10 transition-colors shrink-0 cursor-pointer"
            >
              NHẬP BÁO CÁO MỚI
            </button>
          </div>

          <div className="space-y-8">
            
            {/* 1. TASKS LIST */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-400" />
                  Danh Sách Nhiệm Vụ ({extractedData.tasks.length})
                </h3>
              </div>

              {extractedData.tasks.length === 0 ? (
                <p className="text-xs text-slate-500 italic">Không tìm thấy nhiệm vụ nào được trích xuất.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {extractedData.tasks.map((task, idx) => {
                    const isSaving = savingItemIds[task.id];
                    const isDeleting = deletingItemIds[task.id];
                    const sourceMatch = content.toLowerCase().includes(task.sourceQuote.toLowerCase());

                    return (
                      <div key={task.id} className="bg-slate-900/60 border border-white/10 rounded-xl p-4 space-y-3.5 relative overflow-hidden">
                        
                        <div className="flex items-start justify-between gap-2">
                          <input
                            type="text"
                            value={task.title}
                            onChange={(e) => handleLocalFieldChange('tasks', idx, 'title', e.target.value)}
                            className="text-xs font-bold text-white bg-transparent border-b border-transparent hover:border-white/10 focus:border-indigo-500 focus:outline-none w-full"
                          />
                          <div className="flex gap-1 shrink-0">
                            <button
                              onClick={() => handleSaveItemEdit('tasks', idx)}
                              disabled={isSaving}
                              className="p-1.5 bg-indigo-600/30 hover:bg-indigo-600 text-indigo-300 hover:text-white rounded-lg transition-colors cursor-pointer"
                              title="Lưu chỉnh sửa hậu kiểm"
                            >
                              {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              onClick={() => handleDeleteItem('tasks', idx)}
                              disabled={isDeleting}
                              className="p-1.5 bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white rounded-lg transition-colors cursor-pointer"
                              title="Xóa khỏi hệ thống"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Badges for validation */}
                        <div className="flex flex-wrap gap-1.5">
                          <span className="bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">
                            Hệ thống tự động lưu
                          </span>
                          {!sourceMatch && (
                            <span className="bg-rose-500/10 text-rose-300 border border-rose-500/20 text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              Nguồn không khớp văn bản thô
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs text-slate-300">
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase">Người phụ trách</label>
                            <input
                              type="text"
                              value={task.owner}
                              onChange={(e) => handleLocalFieldChange('tasks', idx, 'owner', e.target.value)}
                              className="w-full mt-1 p-2 text-xs bg-slate-950 border border-white/5 rounded-lg focus:outline-none focus:border-indigo-500 text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase">Team</label>
                            <input
                              type="text"
                              value={task.team}
                              onChange={(e) => handleLocalFieldChange('tasks', idx, 'team', e.target.value)}
                              className="w-full mt-1 p-2 text-xs bg-slate-950 border border-white/5 rounded-lg focus:outline-none focus:border-indigo-500 text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase">Thời hạn (Deadline)</label>
                            <input
                              type="text"
                              value={task.deadline}
                              onChange={(e) => handleLocalFieldChange('tasks', idx, 'deadline', e.target.value)}
                              className="w-full mt-1 p-2 text-xs bg-slate-950 border border-white/5 rounded-lg focus:outline-none focus:border-indigo-500 text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase">Tiến độ ({task.progress}%)</label>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={task.progress}
                              onChange={(e) => handleLocalFieldChange('tasks', idx, 'progress', parseInt(e.target.value))}
                              className="w-full mt-2.5 accent-indigo-500 cursor-pointer"
                            />
                          </div>
                        </div>

                        <div className="bg-slate-950 p-2.5 rounded-lg border border-white/5 text-[10px] text-slate-400 font-mono flex gap-1.5">
                          <Bookmark className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-indigo-300 block text-[9px] uppercase tracking-wider">Trích dẫn nguồn báo cáo:</span>
                            <span className="italic">"{task.sourceQuote || 'Thêm thủ công'}"</span>
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. BLOCKERS LIST */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                  Danh Sách Điểm Nghẽn / Blocker ({extractedData.blockers.length})
                </h3>
              </div>

              {extractedData.blockers.length === 0 ? (
                <p className="text-xs text-slate-500 italic">Không tìm thấy điểm nghẽn nào được phát hiện.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {extractedData.blockers.map((blocker, idx) => {
                    const isSaving = savingItemIds[blocker.id];
                    const isDeleting = deletingItemIds[blocker.id];
                    const sourceMatch = content.toLowerCase().includes(blocker.sourceQuote.toLowerCase());

                    return (
                      <div key={blocker.id} className="bg-slate-900/60 border border-white/10 rounded-xl p-4 space-y-3.5 relative overflow-hidden">
                        
                        <div className="flex items-start justify-between gap-2">
                          <input
                            type="text"
                            value={blocker.description}
                            onChange={(e) => handleLocalFieldChange('blockers', idx, 'description', e.target.value)}
                            className="text-xs font-bold text-white bg-transparent border-b border-transparent hover:border-white/10 focus:border-rose-500 focus:outline-none w-full"
                          />
                          <div className="flex gap-1 shrink-0">
                            <button
                              onClick={() => handleSaveItemEdit('blockers', idx)}
                              disabled={isSaving}
                              className="p-1.5 bg-rose-600/30 hover:bg-rose-600 text-rose-300 hover:text-white rounded-lg transition-colors cursor-pointer"
                              title="Lưu chỉnh sửa hậu kiểm"
                            >
                              {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              onClick={() => handleDeleteItem('blockers', idx)}
                              disabled={isDeleting}
                              className="p-1.5 bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white rounded-lg transition-colors cursor-pointer"
                              title="Xóa khỏi hệ thống"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          <span className="bg-rose-500/10 text-rose-300 border border-rose-500/20 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">
                            Gắn cờ rủi ro tự động
                          </span>
                          {blocker.linkedTaskId && (
                            <span className="bg-sky-500/10 text-sky-300 border border-sky-500/20 text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
                              <UserCheck className="w-2.5 h-2.5" />
                              Đã Vector Search khớp Task ID: {blocker.linkedTaskId.substring(0, 10)}
                            </span>
                          )}
                          {!sourceMatch && (
                            <span className="bg-rose-500/10 text-rose-300 border border-rose-500/20 text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              Nguồn không khớp văn bản thô
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs text-slate-300">
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase">Đầu việc bị nghẽn</label>
                            <input
                              type="text"
                              value={blocker.taskName}
                              onChange={(e) => handleLocalFieldChange('blockers', idx, 'taskName', e.target.value)}
                              className="w-full mt-1 p-2 text-xs bg-slate-950 border border-white/5 rounded-lg focus:outline-none focus:border-indigo-500 text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase">Người liên đới</label>
                            <input
                              type="text"
                              value={blocker.owner}
                              onChange={(e) => handleLocalFieldChange('blockers', idx, 'owner', e.target.value)}
                              className="w-full mt-1 p-2 text-xs bg-slate-950 border border-white/5 rounded-lg focus:outline-none focus:border-indigo-500 text-white"
                            />
                          </div>
                        </div>

                        <div className="bg-slate-950 p-2.5 rounded-lg border border-white/5 text-[10px] text-slate-400 font-mono flex gap-1.5">
                          <Bookmark className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-rose-300 block text-[9px] uppercase tracking-wider">Trích dẫn nguồn báo cáo:</span>
                            <span className="italic">"{blocker.sourceQuote || 'Thêm thủ công'}"</span>
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 3. DECISIONS LIST */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  Danh Sách Quyết Định Đã Thống Nhất ({extractedData.decisions.length})
                </h3>
              </div>

              {extractedData.decisions.length === 0 ? (
                <p className="text-xs text-slate-500 italic">Không tìm thấy quyết định nào được trích xuất.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {extractedData.decisions.map((decision, idx) => {
                    const isSaving = savingItemIds[decision.id];
                    const isDeleting = deletingItemIds[decision.id];
                    const sourceMatch = content.toLowerCase().includes(decision.sourceQuote.toLowerCase());

                    return (
                      <div key={decision.id} className="bg-slate-900/60 border border-white/10 rounded-xl p-4 space-y-3.5 relative overflow-hidden">
                        
                        <div className="flex items-start justify-between gap-2">
                          <input
                            type="text"
                            value={decision.title}
                            onChange={(e) => handleLocalFieldChange('decisions', idx, 'title', e.target.value)}
                            className="text-xs font-bold text-white bg-transparent border-b border-transparent hover:border-white/10 focus:border-emerald-500 focus:outline-none w-full"
                          />
                          <div className="flex gap-1 shrink-0">
                            <button
                              onClick={() => handleSaveItemEdit('decisions', idx)}
                              disabled={isSaving}
                              className="p-1.5 bg-emerald-600/30 hover:bg-emerald-600 text-emerald-300 hover:text-white rounded-lg transition-colors cursor-pointer"
                              title="Lưu chỉnh sửa hậu kiểm"
                            >
                              {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              onClick={() => handleDeleteItem('decisions', idx)}
                              disabled={isDeleting}
                              className="p-1.5 bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white rounded-lg transition-colors cursor-pointer"
                              title="Xóa khỏi hệ thống"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          <span className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">
                            Đã thêm vào trí nhớ tổ chức
                          </span>
                          {!sourceMatch && (
                            <span className="bg-rose-500/10 text-rose-300 border border-rose-500/20 text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              Nguồn không khớp văn bản thô
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs text-slate-300">
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase">Team quyết định</label>
                            <input
                              type="text"
                              value={decision.team}
                              onChange={(e) => handleLocalFieldChange('decisions', idx, 'team', e.target.value)}
                              className="w-full mt-1 p-2 text-xs bg-slate-950 border border-white/5 rounded-lg focus:outline-none focus:border-indigo-500 text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase">Ngày</label>
                            <input
                              type="text"
                              value={decision.date}
                              onChange={(e) => handleLocalFieldChange('decisions', idx, 'date', e.target.value)}
                              className="w-full mt-1 p-2 text-xs bg-slate-950 border border-white/5 rounded-lg focus:outline-none focus:border-indigo-500 text-white"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[9px] font-bold text-slate-400 uppercase">Bối cảnh quyết định (Context)</label>
                          <textarea
                            rows={2}
                            value={decision.context}
                            onChange={(e) => handleLocalFieldChange('decisions', idx, 'context', e.target.value)}
                            className="w-full mt-1 p-2 text-xs bg-slate-950 border border-white/5 rounded-lg focus:outline-none focus:border-indigo-500 text-white font-sans resize-none"
                          />
                        </div>

                        <div className="bg-slate-950 p-2.5 rounded-lg border border-white/5 text-[10px] text-slate-400 font-mono flex gap-1.5">
                          <Bookmark className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-emerald-300 block text-[9px] uppercase tracking-wider">Trích dẫn nguồn báo cáo:</span>
                            <span className="italic">"{decision.sourceQuote || 'Thêm thủ công'}"</span>
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 4. DEPENDENCIES LIST */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  Danh Sách Sự Phụ Thuộc / Dependency ({extractedData.dependencies.length})
                </h3>
              </div>

              {extractedData.dependencies.length === 0 ? (
                <p className="text-xs text-slate-500 italic">Không tìm thấy sự phụ thuộc liên team nào được trích xuất.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {extractedData.dependencies.map((dep, idx) => {
                    const isSaving = savingItemIds[dep.id];
                    const isDeleting = deletingItemIds[dep.id];
                    const sourceMatch = content.toLowerCase().includes(dep.sourceQuote.toLowerCase());

                    return (
                      <div key={dep.id} className="bg-slate-900/60 border border-white/10 rounded-xl p-4 space-y-3.5 relative overflow-hidden">
                        
                        <div className="flex items-start justify-between gap-2">
                          <input
                            type="text"
                            value={dep.task}
                            onChange={(e) => handleLocalFieldChange('dependencies', idx, 'task', e.target.value)}
                            className="text-xs font-bold text-white bg-transparent border-b border-transparent hover:border-white/10 focus:border-amber-500 focus:outline-none w-full"
                          />
                          <div className="flex gap-1 shrink-0">
                            <button
                              onClick={() => handleSaveItemEdit('dependencies', idx)}
                              disabled={isSaving}
                              className="p-1.5 bg-amber-600/30 hover:bg-amber-600 text-amber-300 hover:text-white rounded-lg transition-colors cursor-pointer"
                              title="Lưu chỉnh sửa hậu kiểm"
                            >
                              {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              onClick={() => handleDeleteItem('dependencies', idx)}
                              disabled={isDeleting}
                              className="p-1.5 bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white rounded-lg transition-colors cursor-pointer"
                              title="Xóa khỏi hệ thống"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          <span className="bg-amber-500/10 text-amber-300 border border-amber-500/20 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase font-mono">
                            Liên kết quan hệ giữa các Team
                          </span>
                          {!sourceMatch && (
                            <span className="bg-rose-500/10 text-rose-300 border border-rose-500/20 text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              Nguồn không khớp văn bản thô
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs text-slate-300">
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase">Đầu việc bị chặn bởi</label>
                            <input
                              type="text"
                              value={dep.blockedBy}
                              onChange={(e) => handleLocalFieldChange('dependencies', idx, 'blockedBy', e.target.value)}
                              className="w-full mt-1 p-2 text-xs bg-slate-950 border border-white/5 rounded-lg focus:outline-none focus:border-indigo-500 text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase">Người chịu trách nhiệm tháo gỡ</label>
                            <input
                              type="text"
                              value={dep.owner}
                              onChange={(e) => handleLocalFieldChange('dependencies', idx, 'owner', e.target.value)}
                              className="w-full mt-1 p-2 text-xs bg-slate-950 border border-white/5 rounded-lg focus:outline-none focus:border-indigo-500 text-white"
                            />
                          </div>
                          <div className="col-span-2">
                            <label className="block text-[9px] font-bold text-slate-400 uppercase">Team tháo gỡ</label>
                            <input
                              type="text"
                              value={dep.team}
                              onChange={(e) => handleLocalFieldChange('dependencies', idx, 'team', e.target.value)}
                              className="w-full mt-1 p-2 text-xs bg-slate-950 border border-white/5 rounded-lg focus:outline-none focus:border-indigo-500 text-white"
                            />
                          </div>
                        </div>

                        <div className="bg-slate-950 p-2.5 rounded-lg border border-white/5 text-[10px] text-slate-400 font-mono flex gap-1.5">
                          <Bookmark className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-amber-300 block text-[9px] uppercase tracking-wider">Trích dẫn nguồn báo cáo:</span>
                            <span className="italic">"{dep.sourceQuote || 'Thêm thủ công'}"</span>
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>

        </div>
      )}

      {/* Nhật ký Hậu kiểm / Audit Logs view */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-5 shadow-xs space-y-4 backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-white/5 pb-2">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <History className="w-4.5 h-4.5 text-indigo-400" />
            Bảng Theo Dõi Nhật Ký Hậu Kiểm (Audit Logs đầy đủ)
          </h3>
          <span className="bg-indigo-500/10 text-indigo-300 px-2 py-0.5 rounded text-[10px] font-mono border border-indigo-500/20">
            {auditLogs.length} sự kiện
          </span>
        </div>
        
        <p className="text-slate-400 text-xs leading-relaxed">
          Được ghi lại hoàn toàn tự động khi có bất kỳ thay đổi nào từ phía Trích xuất AI (Auto-Commit) hoặc hành động Hậu kiểm (sửa, xóa) từ người vận hành.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/5 text-slate-400 font-bold">
                <th className="py-2.5 px-3">Thời gian</th>
                <th className="py-2.5 px-3">Người tác động</th>
                <th className="py-2.5 px-3">Hành động</th>
                <th className="py-2.5 px-3">Đối tượng</th>
                <th className="py-2.5 px-3">Chi tiết sự kiện</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500 italic">Chưa ghi nhận sự kiện hậu kiểm nào trong phiên làm việc này.</td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} className="border-b border-white/3 hover:bg-white/3 transition-colors">
                    <td className="py-2.5 px-3 text-slate-400 font-mono text-[10px]">
                      {new Date(log.timestamp).toLocaleTimeString('vi-VN')} {new Date(log.timestamp).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-200">
                      {log.actor}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider font-mono ${
                        log.action === 'create' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                        log.action === 'update' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                        log.action === 'delete' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                        'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                      }`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 font-mono text-[11px]">
                      {log.entityType}
                    </td>
                    <td className="py-2.5 px-3 text-slate-300 italic max-w-xs truncate" title={log.details}>
                      {log.details}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
