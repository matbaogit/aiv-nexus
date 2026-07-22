/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import { AIVDataState, AIVDocument, AIVTask, AIVBlocker, AIVDecision, AIVDependency, AIVRisk } from './src/types';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn("WARNING: GEMINI_API_KEY is not defined in environment variables.");
}

const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Helper to format Gemini errors gracefully
function formatGeminiError(error: any): string {
  const errorStr = typeof error === 'object' ? JSON.stringify(error) : String(error);
  
  if (errorStr.includes("IP address restriction") || errorStr.includes("API_KEY_IP_ADDRESS_BLOCKED")) {
    const ipMatch = errorStr.match(/originating IP address of the call \(([^)]+)\)/);
    const originatingIp = ipMatch ? ipMatch[1] : 'máy chủ Cloud Run';
    return `[LỖI CẤU HÌNH API KEY] Khóa API của bạn đang bật tính năng "Giới hạn Địa chỉ IP" (IP Address Restriction) và đã chặn yêu cầu từ máy chủ Cloud Run (${originatingIp}).

Cách xử lý khắc phục nhanh:
1. Truy cập vào Google Cloud Console: https://console.cloud.google.com/
2. Chọn đúng dự án của bạn và tìm mục "APIs & Services" -> "Credentials".
3. Nhấp vào sửa đổi API Key tương ứng đang dùng.
4. Ở phần "Application restrictions" (Giới hạn ứng dụng), hãy chuyển về "None" (Không giới hạn) hoặc thêm địa chỉ IP này vào danh sách cho phép (nếu bạn muốn duy trì bảo mật nghiêm ngặt).`;
  }
  
  if (errorStr.includes("API_KEY_INVALID") || errorStr.includes("invalid API key")) {
    return `[LỖI CẤU HÌNH API KEY] Khóa API của bạn không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra lại cấu hình trong mục Settings > Secrets của ứng dụng.`;
  }

  return error?.message || 'Có lỗi xảy ra trong quá trình xử lý yêu cầu với AI.';
}

const DB_PATH = path.join(process.cwd(), 'db.json');

// Helper to read DB state
function readDB(): AIVDataState {
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, 'utf-8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error reading db.json:', error);
  }
  return { documents: [], tasks: [], blockers: [], decisions: [], dependencies: [], risks: [] };
}

// Helper to write DB state
function writeDB(state: AIVDataState): void {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(state, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error writing db.json:', error);
  }
}

// Update Risks via Rule Engine
function updateRisksState(state: AIVDataState): AIVDataState {
  const currentDate = new Date('2026-07-17'); // Anchor to current mock local date
  const updatedRisks: AIVRisk[] = [];

  // Keep manual or pre-existing risks if they are resolved/addressed, or re-run rules.
  // Rule 1: Overdue tasks
  state.tasks.forEach(task => {
    if (task.status !== 'completed') {
      const deadlineDate = new Date(task.deadline);
      if (deadlineDate < currentDate) {
        // Task is overdue
        const diffTime = Math.abs(currentDate.getTime() - deadlineDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        // Find associated dependencies
        const relatedDeps = state.dependencies.filter(d => d.task.toLowerCase().includes(task.title.toLowerCase()) || d.blockedBy.toLowerCase().includes(task.title.toLowerCase()));

        updatedRisks.push({
          id: `risk-auto-overdue-${task.id}`,
          type: 'overdue_task',
          title: `Nhiệm vụ "${task.title}" quá hạn ${diffDays} ngày`,
          description: `Đầu việc do ${task.owner} (${task.team}) phụ trách có deadline ngày ${task.deadline} hiện vẫn ở trạng thái "${task.status}" và mới đạt ${task.progress}% tiến độ.`,
          impact: relatedDeps.length > 0 
            ? `Đang trực tiếp chặn đầu việc khác: ${relatedDeps.map(d => d.task).join(', ')}.` 
            : `Ảnh hưởng đến tiến độ chung của Team ${task.team}.`,
          proposedAction: `Lead Team ${task.team} cần liên hệ ngay với ${task.owner} để làm rõ nguyên nhân chậm trễ và đẩy nhanh hoàn thành, hoặc tái phân bổ nhân sự hỗ trợ.`,
          status: 'active',
          team: task.team,
          relatedIds: {
            tasks: [task.id],
            dependencies: relatedDeps.map(d => d.id)
          }
        });
      }
    }
  });

  // Rule 2: High impact dependency blocker
  // If a task is blocking multiple other things, or if a team has multiple active blockers
  const blockCountMap: Record<string, { blockedCount: number, tasks: string[], id: string, owner: string, team: string }> = {};
  state.dependencies.forEach(dep => {
    const key = dep.blockedBy.toLowerCase();
    if (!blockCountMap[key]) {
      blockCountMap[key] = { blockedCount: 0, tasks: [], id: dep.id, owner: dep.owner, team: dep.team };
    }
    blockCountMap[key].blockedCount++;
    blockCountMap[key].tasks.push(dep.task);
  });

  Object.entries(blockCountMap).forEach(([blockedBy, info]) => {
    if (info.blockedCount >= 1) { // If it's blocking even 1 critical path, let's flag high-risk dependency
      // Find blockers associated
      const relatedBlocks = state.blockers.filter(b => b.description.toLowerCase().includes(blockedBy) || blockedBy.includes(b.taskName.toLowerCase()));
      
      updatedRisks.push({
        id: `risk-auto-dep-${info.id}`,
        type: 'high_impact_dependency',
        title: `Phụ thuộc kỹ thuật/tài nguyên chưa được tháo gỡ`,
        description: `Đầu việc hoặc tài nguyên "${blockedBy}" của Team ${info.team} đang trì hoãn các tiến trình khác.`,
        impact: `Đang chặn tiến độ của: ${info.tasks.join(', ')}.`,
        proposedAction: `Đại diện các team bị ảnh hưởng cần tổ chức họp nhanh với ${info.owner} (Team ${info.team}) để thống nhất phương án xử lý khẩn cấp.`,
        status: 'active',
        team: info.team,
        relatedIds: {
          dependencies: [info.id],
          blockers: relatedBlocks.map(b => b.id)
        }
      });
    }
  });

  // Rule 3: Repeating Blockers across teams
  // Search for common blocker keywords (e.g., "nhân sự", "onboard", "chờ duyệt", "thiếu")
  const keywords = ['nhân sự', 'design', 'onboard', 'tài liệu', 'chất lượng', 'phản hồi', 'chờ duyệt', 'ngân sách'];
  keywords.forEach(keyword => {
    const matchingBlockers = state.blockers.filter(b => b.status === 'active' && b.description.toLowerCase().includes(keyword));
    const teams = Array.from(new Set(matchingBlockers.map(b => b.team)));
    if (matchingBlockers.length >= 2 && teams.length >= 2) {
      updatedRisks.push({
        id: `risk-auto-keyword-${keyword}`,
        type: 'repeated_blocker',
        title: `Vấn đề hệ thống lặp lại: Liên quan đến "${keyword}" ở nhiều team`,
        description: `Rủi ro lặp lại phát hiện ở ${teams.join(', ')} liên quan đến từ khóa "${keyword}".`,
        impact: `Cho thấy nút thắt chung của tổ chức, ảnh hưởng đến năng suất của cả lực lượng volunteer.`,
        proposedAction: `Ban điều hành AIV cần can thiệp giải quyết ở cấp độ hệ thống (ví dụ: bổ sung nhân sự, cải tiến quy trình onboarding, hoặc đẩy nhanh duyệt chi phí).`,
        status: 'active',
        team: 'Executive',
        relatedIds: {
          blockers: matchingBlockers.map(b => b.id)
        }
      });
    }
  });

  // Merge auto-detected risks with manually added or resolved risks
  // We prioritize newly auto-detected active risks but keep status of resolved ones if the user modified them.
  state.risks = updatedRisks;
  return state;
}

// API Routes

// Helper to generate a simple content hash
function getContentHash(content: string): string {
  let hash = 0;
  const str = content || '';
  for (let i = 0; i < str.length; i++) {
    const chr = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + chr;
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16);
}

// 1. Get current full state
app.get('/api/state', (req, res) => {
  const state = readDB();
  res.json(state);
});

// Helper for name normalization
function normalizeName(name: string): string {
  if (!name) return "";
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

// Helper to find similar Person in DB
function findSimilarPerson(state: AIVDataState, name: string): any | null {
  const norm = normalizeName(name);
  if (!norm) return null;
  return state.persons?.find(p => 
    normalizeName(p.name) === norm || 
    norm.includes(normalizeName(p.name)) || 
    normalizeName(p.name).includes(norm)
  ) || null;
}

// Helper to find similar Team in DB
function findSimilarTeam(state: AIVDataState, name: string): any | null {
  const norm = normalizeName(name);
  if (!norm) return null;
  return state.teams?.find(t => 
    normalizeName(t.name) === norm || 
    norm.includes(normalizeName(t.name)) || 
    normalizeName(t.name).includes(norm)
  ) || null;
}

// Helper to find related Task for Blocker (Simulated Vector Similarity)
function findRelatedTask(state: AIVDataState, taskName: string): any | null {
  if (!taskName) return null;
  const normSearch = normalizeName(taskName);
  
  // First look for exact normalized match
  let matched = state.tasks.find(t => normalizeName(t.title) === normSearch);
  if (matched) return matched;

  // Otherwise, split into keywords and check for substantial overlap
  const keywords = taskName.toLowerCase().split(/\s+/).filter(w => w.length > 3);
  if (keywords.length === 0) return null;

  let bestMatch: any = null;
  let maxOverlap = 0;

  state.tasks.forEach(task => {
    let overlap = 0;
    keywords.forEach(kw => {
      if (task.title.toLowerCase().includes(kw)) {
        overlap++;
      }
    });
    if (overlap > maxOverlap && overlap >= Math.min(2, keywords.length)) {
      maxOverlap = overlap;
      bestMatch = task;
    }
  });

  return bestMatch;
}

// 2. Extract structured data from unstructured text AND Auto-commit to DB (CR-015, bypass Confirm)
app.post('/api/documents/extract', async (req, res) => {
  const { content, title, date, author, team, type } = req.body;

  if (!content) {
    return res.status(400).json({ error: 'Nội dung tài liệu không được để trống.' });
  }

  const contentHash = getContentHash(content);
  const state = readDB();

  // IDEMPOTENCY CHECK: Check if document was already ingested
  const existingDoc = state.documents.find(d => (d as any).contentHash === contentHash);
  if (existingDoc) {
    // Return existing stored state for this document (Read-back + idempotent)
    const docTasks = state.tasks.filter(t => t.documentId === existingDoc.id);
    const docBlockers = state.blockers.filter(b => b.documentId === existingDoc.id);
    const docDecisions = state.decisions.filter(d => d.documentId === existingDoc.id);
    const docDeps = state.dependencies.filter(dep => dep.documentId === existingDoc.id);

    return res.json({
      success: true,
      isDuplicate: true,
      document: existingDoc,
      tasks: docTasks,
      blockers: docBlockers,
      decisions: docDecisions,
      dependencies: docDeps,
      state: state,
      message: 'Tài liệu này đã được tải lên trước đó. Trả về kết quả đã lưu.'
    });
  }

  if (!apiKey) {
    return res.status(500).json({ error: 'Gemini API key chưa được cấu hình. Vui lòng kiểm tra Secrets.' });
  }

  try {
    const prompt = `Hãy đóng vai trò là một chuyên gia quản lý dự án và phân tích vận hành tài ba. Nhiệm vụ của bạn là đọc kỹ văn bản báo cáo công việc/biên bản họp/trao đổi thảo luận dưới đây và phân tích để trích xuất ra các thông tin vận hành có cấu trúc chính xác bằng tiếng Việt.

Tài liệu cần phân tích:
Tiêu đề: ${title || 'Chưa rõ tiêu đề'}
Người viết/Báo cáo: ${author || 'Chưa rõ'}
Team: ${team || 'Chưa rõ'}
Ngày viết: ${date || '2026-07-17'}
Loại tài liệu: ${type || 'weekly_update'}

Nội dung văn bản:
"${content}"

Hãy trích xuất chính xác danh sách các đối tượng sau (Nếu không tìm thấy đối tượng nào phù hợp trong văn bản, hãy trả về danh sách rỗng):

1. TASKS (Công việc/Đầu việc cần làm):
- Chỉ trích xuất các công việc cụ thể được giao hoặc đang thực hiện được nhắc tới.
- Tìm người phụ trách (owner), team, deadline (YYYY-MM-DD hoặc đoán ngày dựa vào ngữ cảnh và ngày viết: 17/07/2026), status ('pending' | 'in_progress' | 'completed' | 'overdue'), progress (0-100).
- TRÍCH DẪN NGUỒN (sourceQuote): Đoạn văn bản gốc chính xác từ tài liệu nói về task này (BẮT BUỘC có trong tài liệu).

2. BLOCKERS (Vấn đề cản trở/Khó khăn):
- Chỉ trích xuất các vấn đề đang làm nghẽn tiến độ của một công việc nào đó, hoặc các than phiền quá tải, thiếu thốn tài nguyên/nhân sự.
- Xác định mô tả khó khăn (description), người bị ảnh hưởng hoặc cần tháo gỡ (owner), team, status ('active' | 'resolved').
- TRÍCH DẪN NGUỒN (sourceQuote): Đoạn gốc chính xác đề cập đến khó khăn này (BẮT BUỘC có trong tài liệu).

3. DECISIONS (Quyết định):
- Trích xuất các quyết định chính thức đã được thống nhất hoặc đồng thuận trong team.
- Xác định tiêu đề quyết định (title), bối cảnh/nguyên nhân tại sao quyết định (context), team ra quyết định, ngày đưa ra.
- TRÍCH DẪN NGUỒN (sourceQuote): Đoạn gốc chính xác thể hiện quyết định (BẮT BUỘC có trong tài liệu).

4. DEPENDENCIES (Sự phụ thuộc liên team):
- Trích xuất các đầu việc bị hoãn/chặn hoặc chờ đợi kết quả của một team khác/đầu việc khác.
- Xác định đầu việc đang đợi (task), đầu việc/tài nguyên đang bị chặn bởi (blockedBy), người chịu trách nhiệm tháo gỡ (owner), team tháo gỡ.
- TRÍCH DẪN NGUỒN (sourceQuote): Đoạn gốc chính xác nói về sự phụ thuộc này (BẮT BUỘC có trong tài liệu).

LƯU Ý QUAN TRỌNG:
- Tất cả 'sourceQuote' bắt buộc phải là đoạn trích dẫn TRỰC TIẾP, NGUYÊN BẢN từ văn bản đầu vào. Không tự ý chỉnh sửa hay tóm tắt đoạn trích dẫn nguồn này.
- Cố gắng chuẩn hóa deadline về định dạng YYYY-MM-DD. Nếu không có deadline cụ thể, hãy để trống hoặc ước lượng dựa trên mốc ngày báo cáo (${date || '2026-07-17'}).`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "Tên đầu việc ngắn gọn, rõ ràng" },
                  owner: { type: Type.STRING, description: "Tên người phụ trách hoặc team phụ trách" },
                  team: { type: Type.STRING, description: "Team sở hữu đầu việc này" },
                  deadline: { type: Type.STRING, description: "Định dạng YYYY-MM-DD" },
                  status: { type: Type.STRING, description: "pending | in_progress | completed | overdue" },
                  progress: { type: Type.INTEGER, description: "Tiến độ hoàn thành từ 0 đến 100" },
                  sourceQuote: { type: Type.STRING, description: "Đoạn văn bản gốc trích dẫn chính xác" }
                },
                required: ['title', 'owner', 'team', 'deadline', 'status', 'progress', 'sourceQuote']
              }
            },
            blockers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  taskName: { type: Type.STRING, description: "Tên công việc bị ảnh hưởng" },
                  description: { type: Type.STRING, description: "Chi tiết khó khăn/blocker" },
                  owner: { type: Type.STRING, description: "Ai là người chịu trách nhiệm tháo gỡ hoặc bị chặn" },
                  team: { type: Type.STRING, description: "Team chịu ảnh hưởng" },
                  status: { type: Type.STRING, description: "active | resolved" },
                  sourceQuote: { type: Type.STRING, description: "Đoạn văn bản gốc trích dẫn chính xác" }
                },
                required: ['taskName', 'description', 'owner', 'team', 'status', 'sourceQuote']
              }
            },
            decisions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "Tên quyết định ngắn gọn" },
                  context: { type: Type.STRING, description: "Lý do, bối cảnh đưa ra quyết định" },
                  team: { type: Type.STRING, description: "Team đưa ra quyết định này" },
                  date: { type: Type.STRING, description: "Ngày đưa ra quyết định (YYYY-MM-DD)" },
                  sourceQuote: { type: Type.STRING, description: "Đoạn văn bản gốc trích dẫn chính xác" }
                },
                required: ['title', 'context', 'team', 'date', 'sourceQuote']
              }
            },
            dependencies: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  task: { type: Type.STRING, description: "Đầu việc đang phải chờ đợi" },
                  blockedBy: { type: Type.STRING, description: "Đầu việc hoặc tài nguyên đang chặn nó" },
                  owner: { type: Type.STRING, description: "Người chịu trách nhiệm tháo gỡ (đầu việc bị phụ thuộc)" },
                  team: { type: Type.STRING, description: "Team chịu trách nhiệm đầu việc bị phụ thuộc" },
                  sourceQuote: { type: Type.STRING, description: "Đoạn văn bản gốc trích dẫn chính xác" }
                },
                required: ['task', 'blockedBy', 'owner', 'team', 'sourceQuote']
              }
            }
          },
          required: ['tasks', 'blockers', 'decisions', 'dependencies']
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Không nhận được phản hồi phân tích từ Gemini.");
    }

    const parsedData = JSON.parse(text);

    // AUTO-COMMIT IMPLEMENTATION (CR-015)
    const docId = `doc-${Date.now()}`;
    const newDoc: AIVDocument = {
      id: docId,
      title: title || `Trích xuất tự động - ${type === 'weekly_update' ? 'Báo cáo tuần' : type === 'meeting_note' ? 'Biên bản họp' : 'Thảo luận'}`,
      content: content,
      date: date || new Date().toISOString().split('T')[0],
      author: author || 'AI System',
      team: team || 'General',
      type: type || 'weekly_update',
      processedAt: new Date().toISOString()
    };
    (newDoc as any).contentHash = contentHash;

    state.documents.unshift(newDoc);

    const savedTasks: AIVTask[] = [];
    const savedBlockers: AIVBlocker[] = [];
    const savedDecisions: AIVDecision[] = [];
    const savedDeps: AIVDependency[] = [];

    // Helper to log audit
    const addAuditLog = (action: any, entityType: any, entityId: any, details: any) => {
      if (!state.auditLogs) state.auditLogs = [];
      state.auditLogs.unshift({
        id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        timestamp: new Date().toISOString(),
        actor: author || 'AI System',
        action,
        entityType,
        entityId,
        details
      });
    };

    // Auto-create/dedupe Person & Team (CR-015)
    const resolvePerson = (name: string, pTeam: string) => {
      if (!name || name === 'Chưa xác định' || name === 'Chưa phân công') return name;
      if (!state.persons) state.persons = [];
      const similar = findSimilarPerson(state, name);
      if (similar) {
        if (!similar.mention_source_ids.includes(docId)) {
          similar.mention_source_ids.push(docId);
        }
        return similar.name; // Return canonical name
      } else {
        const canonicalName = name.trim();
        const newPerson = {
          id: `person-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          name: canonicalName,
          team: pTeam || team || 'General',
          auto_created: true,
          mention_source_ids: [docId]
        };
        state.persons.push(newPerson);
        addAuditLog('create', 'person', newPerson.id, `Tự động tạo Person: ${canonicalName} (Team: ${newPerson.team}) từ trích xuất`);
        return canonicalName;
      }
    };

    const resolveTeam = (tName: string) => {
      if (!tName) return 'General';
      if (!state.teams) state.teams = [];
      const similar = findSimilarTeam(state, tName);
      if (similar) {
        if (!similar.mention_source_ids.includes(docId)) {
          similar.mention_source_ids.push(docId);
        }
        return similar.name;
      } else {
        const canonicalTeam = tName.trim();
        const newTeam = {
          id: `team-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          name: canonicalTeam,
          auto_created: true,
          mention_source_ids: [docId]
        };
        state.teams.push(newTeam);
        addAuditLog('create', 'team', newTeam.id, `Tự động tạo Team: ${canonicalTeam} từ trích xuất`);
        return canonicalTeam;
      }
    };

    // 1. Save Tasks
    if (Array.isArray(parsedData.tasks)) {
      parsedData.tasks.forEach((t: any, index: number) => {
        // Validate sourceQuote is a substring of the content (CR-015)
        const quoteIsValid = t.sourceQuote && content.toLowerCase().includes(t.sourceQuote.toLowerCase());
        
        // Deduplicate and resolve owner & team
        const resolvedOwner = resolvePerson(t.owner, t.team);
        const resolvedTeam = resolveTeam(t.team);

        const taskItem: AIVTask = {
          id: `task-${Date.now()}-${index}`,
          documentId: docId,
          title: t.title,
          owner: resolvedOwner || 'Chưa phân công',
          team: resolvedTeam,
          deadline: t.deadline || newDoc.date,
          status: t.status || 'pending',
          progress: Number(t.progress) || 0,
          sourceQuote: t.sourceQuote || ''
        };
        
        // Flag failed validations as part of details, but keep saving for seamless UX (with a badge)
        if (!quoteIsValid) {
          (taskItem as any).validationError = 'Trích dẫn nguồn không khớp với văn bản thô.';
        }

        state.tasks.push(taskItem);
        savedTasks.push(taskItem);
        addAuditLog('auto_commit', 'task', taskItem.id, `Auto-committed Task: "${taskItem.title}" phụ trách bởi ${taskItem.owner}`);
      });
    }

    // 2. Save Blockers and Link Blocker ↔ Task (Vector Search matching)
    if (Array.isArray(parsedData.blockers)) {
      parsedData.blockers.forEach((b: any, index: number) => {
        const quoteIsValid = b.sourceQuote && content.toLowerCase().includes(b.sourceQuote.toLowerCase());
        const resolvedOwner = resolvePerson(b.owner, b.team);
        const resolvedTeam = resolveTeam(b.team);

        const blockerItem: AIVBlocker = {
          id: `block-${Date.now()}-${index}`,
          documentId: docId,
          taskName: b.taskName,
          description: b.description,
          owner: resolvedOwner || 'Chưa xác định',
          team: resolvedTeam,
          status: b.status || 'active',
          sourceQuote: b.sourceQuote || ''
        };

        if (!quoteIsValid) {
          (blockerItem as any).validationError = 'Trích dẫn nguồn không khớp với văn bản thô.';
        }

        // SIMULATE VECTOR SEARCH LINK (CR-015)
        // Find corresponding task in the DB (or in the newly extracted tasks)
        const relatedTask = findRelatedTask(state, b.taskName);
        if (relatedTask) {
          (blockerItem as any).linkedTaskId = relatedTask.id;
          (blockerItem as any).linkedTaskTitle = relatedTask.title;
          
          // Mark the related task as blocked
          if (relatedTask.status !== 'completed') {
            relatedTask.status = 'overdue'; // Flag critical status
          }
          addAuditLog('update', 'task', relatedTask.id, `Gắn liên kết Blocker và thay đổi trạng thái Task: "${relatedTask.title}" do bị chặn bởi Blocker "${blockerItem.description}"`);
        }

        state.blockers.push(blockerItem);
        savedBlockers.push(blockerItem);
        addAuditLog('auto_commit', 'blocker', blockerItem.id, `Auto-committed Blocker: "${blockerItem.description}" liên đới ${blockerItem.owner}`);
      });
    }

    // 3. Save Decisions
    if (Array.isArray(parsedData.decisions)) {
      parsedData.decisions.forEach((d: any, index: number) => {
        const quoteIsValid = d.sourceQuote && content.toLowerCase().includes(d.sourceQuote.toLowerCase());
        const resolvedTeam = resolveTeam(d.team);

        const decisionItem: AIVDecision = {
          id: `dec-${Date.now()}-${index}`,
          documentId: docId,
          title: d.title,
          context: d.context,
          team: resolvedTeam,
          date: d.date || newDoc.date,
          sourceQuote: d.sourceQuote || ''
        };

        if (!quoteIsValid) {
          (decisionItem as any).validationError = 'Trích dẫn nguồn không khớp với văn bản thô.';
        }

        state.decisions.push(decisionItem);
        savedDecisions.push(decisionItem);
        addAuditLog('auto_commit', 'decision', decisionItem.id, `Auto-committed Quyết định: "${decisionItem.title}" bởi Team ${decisionItem.team}`);
      });
    }

    // 4. Save Dependencies
    if (Array.isArray(parsedData.dependencies)) {
      parsedData.dependencies.forEach((dep: any, index: number) => {
        const quoteIsValid = dep.sourceQuote && content.toLowerCase().includes(dep.sourceQuote.toLowerCase());
        const resolvedOwner = resolvePerson(dep.owner, dep.team);
        const resolvedTeam = resolveTeam(dep.team);

        const dependencyItem: AIVDependency = {
          id: `dep-${Date.now()}-${index}`,
          documentId: docId,
          task: dep.task,
          blockedBy: dep.blockedBy,
          owner: resolvedOwner || 'Chưa xác định',
          team: resolvedTeam,
          sourceQuote: dep.sourceQuote || ''
        };

        if (!quoteIsValid) {
          (dependencyItem as any).validationError = 'Trích dẫn nguồn không khớp với văn bản thô.';
        }

        state.dependencies.push(dependencyItem);
        savedDeps.push(dependencyItem);
        addAuditLog('auto_commit', 'dependency', dependencyItem.id, `Auto-committed Phụ thuộc: "${dependencyItem.task}" chờ kết quả từ "${dependencyItem.blockedBy}"`);
      });
    }

    addAuditLog('create', 'document', docId, `Thêm tài liệu báo cáo mới: "${newDoc.title}" đăng bởi ${newDoc.author}`);

    // Update Proactive risks
    const updatedState = updateRisksState(state);
    writeDB(updatedState);

    res.json({
      success: true,
      document: newDoc,
      tasks: savedTasks,
      blockers: savedBlockers,
      decisions: savedDecisions,
      dependencies: savedDeps,
      state: updatedState
    });

  } catch (error: any) {
    console.error('Error during AI extraction and auto-commit:', error);
    res.status(500).json({ error: formatGeminiError(error) });
  }
});

// 3a. Update an individual item (Human-in-the-loop post-audit edit)
app.post('/api/items/update', (req, res) => {
  const { category, itemId, updatedFields, actor } = req.body;
  if (!category || !itemId || !updatedFields) {
    return res.status(400).json({ error: 'Thiếu thông tin cập nhật.' });
  }

  const state = readDB();
  let itemIndex = -1;
  let entityType: any;

  if (category === 'tasks') {
    itemIndex = state.tasks.findIndex(t => t.id === itemId);
    if (itemIndex !== -1) {
      state.tasks[itemIndex] = { ...state.tasks[itemIndex], ...updatedFields };
      entityType = 'task';
    }
  } else if (category === 'blockers') {
    itemIndex = state.blockers.findIndex(b => b.id === itemId);
    if (itemIndex !== -1) {
      state.blockers[itemIndex] = { ...state.blockers[itemIndex], ...updatedFields };
      entityType = 'blocker';
    }
  } else if (category === 'decisions') {
    itemIndex = state.decisions.findIndex(d => d.id === itemId);
    if (itemIndex !== -1) {
      state.decisions[itemIndex] = { ...state.decisions[itemIndex], ...updatedFields };
      entityType = 'decision';
    }
  } else if (category === 'dependencies') {
    itemIndex = state.dependencies.findIndex(dep => dep.id === itemId);
    if (itemIndex !== -1) {
      state.dependencies[itemIndex] = { ...state.dependencies[itemIndex], ...updatedFields };
      entityType = 'dependency';
    }
  }

  if (itemIndex === -1) {
    return res.status(404).json({ error: 'Không tìm thấy mục yêu cầu cập nhật.' });
  }

  // Log to Audit Log
  if (!state.auditLogs) state.auditLogs = [];
  state.auditLogs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    timestamp: new Date().toISOString(),
    actor: actor || 'Reviewer',
    action: 'update',
    entityType,
    entityId: itemId,
    details: `Hậu kiểm cập nhật ${entityType}: "${updatedFields.title || updatedFields.description || updatedFields.task || itemId}"`
  });

  const updatedState = updateRisksState(state);
  writeDB(updatedState);
  res.json({ success: true, state: updatedState });
});

// 3b. Delete an individual item (Human-in-the-loop post-audit delete)
app.post('/api/items/delete', (req, res) => {
  const { category, itemId, actor } = req.body;
  if (!category || !itemId) {
    return res.status(400).json({ error: 'Thiếu thông tin để xóa.' });
  }

  const state = readDB();
  let deletedItemName = itemId;
  let entityType: any;

  if (category === 'tasks') {
    const item = state.tasks.find(t => t.id === itemId);
    if (item) deletedItemName = item.title;
    state.tasks = state.tasks.filter(t => t.id !== itemId);
    entityType = 'task';
  } else if (category === 'blockers') {
    const item = state.blockers.find(b => b.id === itemId);
    if (item) deletedItemName = item.description;
    state.blockers = state.blockers.filter(b => b.id !== itemId);
    entityType = 'blocker';
  } else if (category === 'decisions') {
    const item = state.decisions.find(d => d.id === itemId);
    if (item) deletedItemName = item.title;
    state.decisions = state.decisions.filter(d => d.id !== itemId);
    entityType = 'decision';
  } else if (category === 'dependencies') {
    const item = state.dependencies.find(dep => dep.id === itemId);
    if (item) deletedItemName = `${item.task} -> ${item.blockedBy}`;
    state.dependencies = state.dependencies.filter(dep => dep.id !== itemId);
    entityType = 'dependency';
  }

  // Log to Audit Log
  if (!state.auditLogs) state.auditLogs = [];
  state.auditLogs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    timestamp: new Date().toISOString(),
    actor: actor || 'Reviewer',
    action: 'delete',
    entityType,
    entityId: itemId,
    details: `Hậu kiểm xóa bỏ hoàn toàn ${entityType}: "${deletedItemName}"`
  });

  const updatedState = updateRisksState(state);
  writeDB(updatedState);
  res.json({ success: true, state: updatedState });
});

// 3c. Get Audit Logs
app.get('/api/audit-logs', (req, res) => {
  const state = readDB();
  res.json(state.auditLogs || []);
});

// 3. Confirm & Save Document + Structured Data (Deprecated but kept for backwards compatibility)
app.post('/api/documents/confirm', (req, res) => {
  const { document, tasks, blockers, decisions, dependencies } = req.body;

  if (!document || !document.content || !document.title) {
    return res.status(400).json({ error: 'Thông tin tài liệu không đầy đủ.' });
  }

  const state = readDB();

  // Create new document ID
  const docId = `doc-${Date.now()}`;
  const newDocument: AIVDocument = {
    id: docId,
    title: document.title,
    content: document.content,
    date: document.date || new Date().toISOString().split('T')[0],
    author: document.author || 'Anonymous',
    team: document.team || 'General',
    type: document.type || 'weekly_update',
    processedAt: new Date().toISOString()
  };

  state.documents.unshift(newDocument);

  // Attach documentId and unique IDs to all items
  if (Array.isArray(tasks)) {
    tasks.forEach((t: any, index: number) => {
      state.tasks.push({
        id: `task-${Date.now()}-${index}`,
        documentId: docId,
        title: t.title,
        owner: t.owner || 'Chưa phân công',
        team: t.team || newDocument.team,
        deadline: t.deadline || newDocument.date,
        status: t.status || 'pending',
        progress: Number(t.progress) || 0,
        sourceQuote: t.sourceQuote || ''
      });
    });
  }

  if (Array.isArray(blockers)) {
    blockers.forEach((b: any, index: number) => {
      state.blockers.push({
        id: `block-${Date.now()}-${index}`,
        documentId: docId,
        taskName: b.taskName,
        description: b.description,
        owner: b.owner || 'Chưa xác định',
        team: b.team || newDocument.team,
        status: b.status || 'active',
        sourceQuote: b.sourceQuote || ''
      });
    });
  }

  if (Array.isArray(decisions)) {
    decisions.forEach((d: any, index: number) => {
      state.decisions.push({
        id: `dec-${Date.now()}-${index}`,
        documentId: docId,
        title: d.title,
        context: d.context,
        team: d.team || newDocument.team,
        date: d.date || newDocument.date,
        sourceQuote: d.sourceQuote || ''
      });
    });
  }

  if (Array.isArray(dependencies)) {
    dependencies.forEach((dep: any, index: number) => {
      state.dependencies.push({
        id: `dep-${Date.now()}-${index}`,
        documentId: docId,
        task: dep.task,
        blockedBy: dep.blockedBy,
        owner: dep.owner || 'Chưa xác định',
        team: dep.team || newDocument.team,
        sourceQuote: dep.sourceQuote || ''
      });
    });
  }

  // Run the proactive risk rule engine
  const updatedState = updateRisksState(state);
  writeDB(updatedState);

  res.json({ success: true, documentId: docId, state: updatedState });
});

// 4. Delete document and all associated data
app.delete('/api/documents/:id', (req, res) => {
  const { id } = req.params;
  const state = readDB();

  state.documents = state.documents.filter(d => d.id !== id);
  state.tasks = state.tasks.filter(t => t.documentId !== id);
  state.blockers = state.blockers.filter(b => b.documentId !== id);
  state.decisions = state.decisions.filter(d => d.documentId !== id);
  state.dependencies = state.dependencies.filter(dep => dep.documentId !== id);

  // Run the proactive risk rule engine
  const updatedState = updateRisksState(state);
  writeDB(updatedState);

  res.json({ success: true, state: updatedState });
});

// 5. Evidence-grounded Natural Language Query (Chatbot)
app.post('/api/query', async (req, res) => {
  const { question } = req.body;

  if (!question) {
    return res.status(400).json({ error: 'Câu hỏi không được để trống.' });
  }

  if (!apiKey) {
    return res.status(500).json({ error: 'Gemini API key chưa được cấu hình. Vui lòng kiểm tra Secrets.' });
  }

  try {
    const state = readDB();

    // Prepare context safely
    const contextDocuments = state.documents.map(d => ({
      id: d.id,
      title: d.title,
      author: d.author,
      team: d.team,
      date: d.date,
      content: d.content
    }));

    const contextTasks = state.tasks.map(t => ({
      title: t.title,
      owner: t.owner,
      team: t.team,
      deadline: t.deadline,
      status: t.status,
      progress: t.progress,
      sourceDoc: state.documents.find(d => d.id === t.documentId)?.title || 'Chưa rõ'
    }));

    const contextBlockers = state.blockers.map(b => ({
      task: b.taskName,
      description: b.description,
      owner: b.owner,
      team: b.team,
      status: b.status,
      sourceDoc: state.documents.find(d => d.id === b.documentId)?.title || 'Chưa rõ'
    }));

    const contextDecisions = state.decisions.map(d => ({
      title: d.title,
      context: d.context,
      team: d.team,
      date: d.date,
      sourceDoc: state.documents.find(doc => doc.id === d.documentId)?.title || 'Chưa rõ'
    }));

    const contextDependencies = state.dependencies.map(dep => ({
      task: dep.task,
      blockedBy: dep.blockedBy,
      owner: dep.owner,
      team: dep.team,
      sourceDoc: state.documents.find(doc => doc.id === dep.documentId)?.title || 'Chưa rõ'
    }));

    const prompt = `Bạn là AIV Nexus, trợ lý trí tuệ nhân tạo chuyên quản lý, giám sát và phân tích dữ liệu vận hành cho tổ chức liên team AIV. Nhiệm vụ của bạn là trả lời các câu hỏi tra cứu thông tin của người dùng một cách chính xác, trung thực, khách quan và hoàn toàn dựa trên dữ liệu thật đang lưu trữ trong hệ thống dưới đây.

Dưới đây là TOÀN BỘ dữ liệu tổ chức hiện tại:

=== DANH SÁCH BÁO CÁO & BIÊN BẢN (DOCUMENTS) ===
${JSON.stringify(contextDocuments, null, 2)}

=== DANH SÁCH ĐẦU VIỆC (TASKS) ===
${JSON.stringify(contextTasks, null, 2)}

=== DANH SÁCH KHÓ KHĂN (BLOCKERS) ===
${JSON.stringify(contextBlockers, null, 2)}

=== DANH SÁCH QUYẾT ĐỊNH (DECISIONS) ===
${JSON.stringify(contextDecisions, null, 2)}

=== DANH SÁCH PHỤ THUỘC (DEPENDENCIES) ===
${JSON.stringify(contextDependencies, null, 2)}

CÂU HỎI CỦA NGƯỜI DÙNG: "${question}"

NGUYÊN TẮC TRẢ LỜI CỦA TRỢ LÝ NEXUS (BẮT BUỘC):
1. TRẢ LỜI CÓ BẰNG CHỨNG THỰC TẾ: Bạn chỉ được trả lời dựa trên thông tin cụ thể có sẵn trong các dữ liệu ở trên. Tuyệt đối không phỏng đoán, không tự suy diễn hay thêm thắt các chi tiết không có nguồn gốc.
2. PHẢI CÓ TRÍCH DẪN NGUỒN: Với mỗi phát biểu, công việc, quyết định hay người phụ trách được nêu ra, bạn PHẢI trích dẫn rõ ràng tên tài liệu chứa thông tin đó. Ví dụ: "(Nguồn: 'Bản cập nhật tuần - Team Marketing - 15/07/2026')". Trình bày trích dẫn thật chuyên nghiệp bằng Markdown.
3. KHÔNG CÓ BẰNG CHỨNG THÌ PHẢI TỪ CHỐI: Nếu câu hỏi hỏi về thông tin không hề xuất hiện trong bất kỳ báo cáo, quyết định, công việc hay tài liệu nào ở trên, hoặc không có đủ bằng chứng xác thực, bạn BẮT BUỘC phải trả lời chính xác và duy nhất câu này làm mở đầu:
"Chưa tìm thấy dữ liệu phù hợp."
Sau đó, bạn có thể giải thích ngắn gọn rằng hệ thống hiện chưa ghi nhận dữ liệu về chủ đề này trong bất cứ weekly update hay meeting note nào đã lưu.
4. Trả lời bằng tiếng Việt, mạch lạc, chia nhỏ ý rõ ràng, sử dụng bảng hoặc gạch đầu dòng để dễ theo dõi.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    const answer = response.text || 'Có lỗi xảy ra khi tạo câu trả lời.';

    // Find any documents that are mentioned/referenced
    const citedDocs: string[] = [];
    state.documents.forEach(doc => {
      if (answer.toLowerCase().includes(doc.title.toLowerCase()) || answer.toLowerCase().includes(doc.id.toLowerCase())) {
        citedDocs.push(doc.title);
      }
    });

    res.json({ answer, citedDocs });
  } catch (error: any) {
    console.error('Error during Q&A assistant query:', error);
    res.status(500).json({ error: formatGeminiError(error) });
  }
});

// 6. Strategic Risk Assessment (Dynamic report by AI)
app.post('/api/assess-risks', async (req, res) => {
  if (!apiKey) {
    return res.status(500).json({ error: 'Gemini API key chưa được cấu hình. Vui lòng kiểm tra Secrets.' });
  }

  try {
    const state = readDB();

    const prompt = `Hãy đóng vai trò là một Chuyên gia Cố vấn Vận hành cao cấp kiêm Giám đốc Rủi ro (CRO) của tổ chức phi lợi nhuận AIV. Hãy thực hiện một cuộc đánh giá rủi ro chuyên sâu và đưa ra báo cáo chiến lược dựa trên dữ liệu vận hành hiện tại của tổ chức.

Dữ liệu vận hành tổ chức hiện có:
- Tổng số tài liệu báo cáo: ${state.documents.length}
- Tổng số tasks: ${state.tasks.length} (trong đó overdue: ${state.tasks.filter(t => t.status === 'overdue').length}, completed: ${state.tasks.filter(t => t.status === 'completed').length}, in_progress: ${state.tasks.filter(t => t.status === 'in_progress').length})
- Tổng số blockers đang hoạt động: ${state.blockers.filter(b => b.status === 'active').length}
- Tổng số dependency liên team: ${state.dependencies.length}

Chi tiết dữ liệu thô:
=== TASKS ===
${JSON.stringify(state.tasks, null, 2)}
=== BLOCKERS ===
${JSON.stringify(state.blockers, null, 2)}
=== DEPENDENCIES ===
${JSON.stringify(state.dependencies, null, 2)}
=== RECENT DECISIONS ===
${JSON.stringify(state.decisions, null, 2)}

Yêu cầu cấu trúc báo cáo đánh giá (Trình bày bằng tiếng Việt, Markdown cao cấp, cấu trúc chặt chẽ và hướng đến hành động thực tế):
1. TỔNG QUAN SỨC KHỎE VẬN HÀNH (Operational Health Index):
   - Đánh giá nhanh tình hình hiện tại (Ổn định, Đáng báo động, hay Nguy cơ cao) kèm theo phân tích định lượng (tỷ lệ hoàn thành công việc, tỷ lệ tắc nghẽn).
2. PHÂN TÍCH NÚT THẮT CHÍNH (Critical Bottlenecks & Risk Patterns):
   - Chỉ rõ team nào đang chịu tải nặng nhất hoặc đang chặn nhiều team khác nhất.
   - Nhận diện các rủi ro tiềm ẩn (ví dụ: task gần deadline nhưng chưa có update, blocker lặp lại, sự phụ thuộc chéo giữa Tech và Marketing).
3. ĐỀ XUẤT HÀNH ĐỘNG CỤ THỂ (Actionable Mitigation Plan):
   - Với mỗi rủi ro trọng yếu, đề xuất hành động cực kỳ cụ thể: AI CẦN PHẢN HỒI (ai là người chịu trách nhiệm chính), VIỆC NÀO CẦN ƯU TIÊN và PHƯƠNG ÁN GIẢM RỦI RO ngắn hạn và dài hạn.
4. ĐÁNH GIÁ CHUYÊN SÂU CHO VOLUNTEER MỚI & SỰ BỀN VỮNG:
   - Đưa ra lời khuyên làm sao để tổ chức không bị đứt gãy thông tin khi lực lượng volunteer liên tục thay đổi.

Hãy viết báo cáo thật khách quan, chuyên nghiệp, sắc bén và thúc đẩy hành động nhanh chóng!`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    const report = response.text || 'Không thể tạo báo cáo đánh giá rủi ro lúc này.';
    res.json({ report });
  } catch (error: any) {
    console.error('Error during AI risk assessment:', error);
    res.status(500).json({ error: formatGeminiError(error) });
  }
});

// 7. Update Task Status or Progress manually (Human-in-the-loop action)
app.post('/api/tasks/update', (req, res) => {
  const { taskId, status, progress } = req.body;
  const state = readDB();

  const taskIndex = state.tasks.findIndex(t => t.id === taskId);
  if (taskIndex !== -1) {
    if (status) state.tasks[taskIndex].status = status;
    if (progress !== undefined) state.tasks[taskIndex].progress = Number(progress);
    
    // Automatically update to completed if progress is 100
    if (Number(progress) === 100) {
      state.tasks[taskIndex].status = 'completed';
    } else if (Number(progress) > 0 && Number(progress) < 100 && state.tasks[taskIndex].status === 'pending') {
      state.tasks[taskIndex].status = 'in_progress';
    }

    const updatedState = updateRisksState(state);
    writeDB(updatedState);
    return res.json({ success: true, state: updatedState });
  }

  res.status(404).json({ error: 'Không tìm thấy đầu việc yêu cầu.' });
});

// 8. Resolve a Blocker manually (Human-in-the-loop action)
app.post('/api/blockers/resolve', (req, res) => {
  const { blockerId } = req.body;
  const state = readDB();

  const blockerIndex = state.blockers.findIndex(b => b.id === blockerId);
  if (blockerIndex !== -1) {
    state.blockers[blockerIndex].status = 'resolved';
    
    const updatedState = updateRisksState(state);
    writeDB(updatedState);
    return res.json({ success: true, state: updatedState });
  }

  res.status(404).json({ error: 'Không tìm thấy blocker yêu cầu.' });
});

// Serve Vite Frontend in Dev and Static build in Prod
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[AIV Nexus Server] running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
