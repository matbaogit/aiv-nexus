/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, 
  Bot, 
  User, 
  HelpCircle, 
  Search, 
  Bookmark, 
  FileText, 
  Sparkles, 
  X, 
  ArrowRight,
  Database
} from 'lucide-react';
import { AIVDataState } from '../types';

interface InstitutionalQAProps {
  state: AIVDataState;
}

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  citedDocs?: string[];
  timestamp: string;
}

const SUGGESTED_QUERIES = [
  "Điều gì đang chặn tiến độ viết bài PR workshop tháng 8?",
  "Tại sao team quyết định tổ chức offline mà không làm online?",
  "Phương án dự phòng cho chatbot là gì và tại sao?",
  "Ai đang chịu trách nhiệm thiết kế bộ nhận diện cho workshop?",
  "Có quyết định nào về mặt tài chính hoặc ngân sách không?",
  "Tại sao Vy Designer chưa làm được slide thuyết trình?"
];

export default function InstitutionalQA({ state }: InstitutionalQAProps) {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: "Xin chào! Tôi là **AIV Nexus Institutional Memory**. Tôi có thể giúp bạn tra cứu nhanh mọi quyết định, bối cảnh, trách nhiệm phụ trách hoặc điểm nghẽn của tổ chức.\n\n**Nguyên tắc vận hành của tôi:**\n- Tôi chỉ trả lời dựa trên thông tin có thực trong các báo cáo tuần, biên bản họp và biên bản quyết định đã lưu trữ.\n- Mọi câu trả lời của tôi luôn đi kèm nguồn đối chiếu cụ thể.\n- Nếu không tìm thấy chứng cứ trong hệ thống, tôi sẽ trả lời rõ: **\"Chưa tìm thấy dữ liệu phù hợp.\"** để tránh phỏng đoán.",
      timestamp: '10:31'
    }
  ]);
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendQuery = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    const userMessage: Message = {
      id: `msg-${Date.now()}-user`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setQuery('');
    setLoading(true);

    try {
      const response = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: textToSend })
      });
      const data = await response.json();

      if (data.error) {
        setMessages(prev => [...prev, {
          id: `msg-${Date.now()}-ai-err`,
          sender: 'ai',
          text: `Có lỗi xảy ra: ${data.error}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      } else {
        setMessages(prev => [...prev, {
          id: `msg-${Date.now()}-ai`,
          sender: 'ai',
          text: data.answer,
          citedDocs: data.citedDocs,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
        id: `msg-${Date.now()}-ai-err`,
        sender: 'ai',
        text: 'Có lỗi xảy ra khi kết nối tới máy chủ.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setLoading(false);
    }
  };

  // Render chatbot answers elegantly with highlight markers
  const renderMessageText = (text: string) => {
    // Basic Markdown formatting helper for bolding, quotes, lists
    return text.split('\n').map((line, idx) => {
      let formattedLine = line;
      
      // Parse Bold text **text**
      const boldRegex = /\*\*(.*?)\*\*/g;
      const parts = [];
      let lastIndex = 0;
      let match;
      
      while ((match = boldRegex.exec(formattedLine)) !== null) {
        if (match.index > lastIndex) {
          parts.push(formattedLine.substring(lastIndex, match.index));
        }
        parts.push(<strong key={match.index} className="font-bold text-white bg-white/10 px-1 py-0.5 rounded">{match[1]}</strong>);
        lastIndex = boldRegex.lastIndex;
      }
      if (lastIndex < formattedLine.length) {
        parts.push(formattedLine.substring(lastIndex));
      }

      const content = parts.length > 0 ? parts : formattedLine;

      // Unordered lists
      if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
        return (
          <li key={idx} className="ml-4 list-disc pl-1 text-xs text-slate-300 leading-relaxed my-1">
            {line.trim().substring(2)}
          </li>
        );
      }

      // Check for exact "Chưa tìm thấy dữ liệu phù hợp." to highlight in orange/red
      if (line.includes("Chưa tìm thấy dữ liệu phù hợp.")) {
        return (
          <div key={idx} className="bg-amber-500/10 border-l-4 border-amber-500 p-3 rounded-r-lg my-2 text-xs text-amber-200 font-semibold flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{line}</span>
          </div>
        );
      }

      // Plain paragraphs
      return <p key={idx} className="text-xs text-slate-200 leading-relaxed my-1">{content}</p>;
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-190px)]" id="qa-assistant-view">
      
      {/* Suggestions Column (Left 1/4) */}
      <div className="lg:col-span-1 bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between space-y-4 h-full overflow-y-auto backdrop-blur-md">
        <div className="space-y-4">
          <div className="border-b border-white/10 pb-2">
            <h3 className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <Database className="w-4 h-4 text-indigo-400" />
              Gợi ý câu hỏi tra cứu
            </h3>
            <p className="text-slate-400 text-[10px] mt-0.5">Thử nhấp vào các câu hỏi thực tế bên dưới:</p>
          </div>

          <div className="space-y-2">
            {SUGGESTED_QUERIES.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSendQuery(q)}
                disabled={loading}
                className="w-full text-left p-2.5 rounded-xl border border-white/10 bg-white/3 hover:border-indigo-500/50 hover:bg-white/5 disabled:opacity-50 transition-all duration-150 group text-xs text-slate-300 font-medium cursor-pointer flex gap-2 items-start"
              >
                <Search className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0 group-hover:text-indigo-400" />
                <span className="group-hover:text-indigo-300">{q}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-indigo-500/5 p-3.5 rounded-xl border border-indigo-500/20 text-[11px] text-indigo-200">
          <span className="font-bold text-indigo-300 block">Bộ lọc bằng chứng:</span>
          <p className="text-slate-400 leading-normal mt-1">
            Mỗi truy vấn sẽ quét toàn bộ {state.documents.length} bản ghi, {state.decisions.length} quyết định chính thức và các đầu việc để làm cơ sở trả lời.
          </p>
        </div>
      </div>

      {/* Main Chat Interface (Right 3/4) */}
      <div className="lg:col-span-3 bg-white/5 border border-white/10 rounded-2xl shadow-xs flex flex-col justify-between h-full overflow-hidden backdrop-blur-md">
        
        {/* Chat Header */}
        <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between bg-white/3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-xs">AIV Nexus Institutional Memory</h3>
              <span className="text-[10px] text-emerald-400 font-mono font-bold uppercase tracking-wider">● Grounded in Evidence</span>
            </div>
          </div>
          <span className="text-xs text-slate-400 font-mono text-right hidden sm:block">Model: gemini-3.5-flash</span>
        </div>

        {/* Messages List Area */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-3xl ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
            >
              {/* Avatar Icon */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                msg.sender === 'user' 
                  ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400' 
                  : 'bg-white/5 border-white/10 text-slate-300'
              }`}>
                {msg.sender === 'user' ? <User className="w-4.5 h-4.5" /> : <Bot className="w-4.5 h-4.5" />}
              </div>

              {/* Message Bubble */}
              <div className="space-y-1">
                <div className={`p-4 rounded-2xl text-xs space-y-2 ${
                  msg.sender === 'user'
                    ? 'bg-indigo-600/80 text-white rounded-tr-none border border-indigo-500/30'
                    : 'bg-white/5 text-slate-200 rounded-tl-none border border-white/10'
                }`}>
                  {msg.sender === 'user' ? (
                    <p className="font-sans font-medium whitespace-pre-wrap">{msg.text}</p>
                  ) : (
                    <div className="font-sans space-y-1.5">{renderMessageText(msg.text)}</div>
                  )}
                </div>

                {/* Cited Docs Citations */}
                {msg.citedDocs && msg.citedDocs.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5 px-1">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider flex items-center gap-1 font-mono">
                      <Bookmark className="w-3 h-3" /> Nguồn đối chiếu:
                    </span>
                    {msg.citedDocs.map((doc, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] bg-white/5 text-slate-300 border border-white/10 font-medium font-mono"
                      >
                        <FileText className="w-3 h-3 text-slate-400" />
                        {doc}
                      </span>
                    ))}
                  </div>
                )}

                <span className="text-[9px] text-slate-400 font-mono block px-1">
                  {msg.timestamp}
                </span>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 max-w-3xl">
              <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 animate-pulse">
                <Bot className="w-4.5 h-4.5" />
              </div>
              <div className="bg-white/5 border border-white/10 p-4 rounded-2xl rounded-tl-none flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span className="text-xs text-slate-400 italic">Đang tra cứu cơ sở dữ liệu và xác minh bằng chứng...</span>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input Bar Area */}
        <div className="p-4 border-t border-white/10 bg-white/3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendQuery(query);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              placeholder="Hỏi bất kỳ điều gì: 'Ai đang bị block?', 'Tại sao hoãn đăng bài PR?', 'Địa điểm tổ chức là gì?'..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={loading}
              className="flex-1 bg-slate-900/60 border border-white/10 focus:outline-none focus:border-indigo-500 rounded-xl px-4 py-3 text-xs font-sans text-white placeholder-slate-500 shadow-inner"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="bg-indigo-600/80 hover:bg-indigo-600 disabled:bg-white/5 disabled:text-slate-500 text-white font-semibold rounded-xl px-4 flex items-center justify-center transition-colors border border-indigo-500/20 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

      </div>

    </div>
  );
}
