/**
 * Mock data — lấy nguyên từ docs/SEED-SCENARIO.md.
 *
 * Chủ đích: UI dựng được và demo được TRƯỚC khi có Postgres, nên nhánh UI và
 * nhánh backend/seed chạy song song, không ai chờ ai (ràng buộc 48h).
 * Khi API sẵn sàng, thay chỗ này bằng fetch — component không phải đổi.
 *
 * ⚠ Giữ đúng cấu trúc bẫy của seed: KHÔNG update nào được nói "tôi đang bị chặn".
 */

export type Confidence = "high" | "low";
export type ItemKind = "task" | "decision" | "dependency" | "blocker";

export type DraftItem = {
  id: string;
  kind: ItemKind;
  content: string;
  sourceQuote: string;
  confidence: Confidence;
};

/** Moment 1 — update thô của Linh (Ops): lộn xộn, có nhiễu, viết vội. */
export const RAW_UPDATE_LINH =
  "nhà in báo cần file trước 25/7 ko là ko kịp. mình đang chờ bên design. À venue thì chốt hội trường B rồi nhé, sức chứa 120. tuần sau ký hợp đồng.";

export const DRAFT_ITEMS: DraftItem[] = [
  {
    id: "d1",
    kind: "task",
    content: "Ký hợp đồng venue hội trường B",
    sourceQuote: "tuần sau ký hợp đồng",
    confidence: "high",
  },
  {
    id: "d2",
    kind: "decision",
    content: "Chốt venue: hội trường B (sức chứa 120)",
    sourceQuote: "venue thì chốt hội trường B rồi nhé, sức chứa 120",
    confidence: "high",
  },
  {
    id: "d3",
    kind: "dependency",
    content: "In standee + backdrop ← chờ file từ Design",
    sourceQuote: "mình đang chờ bên design",
    confidence: "low",
  },
];

/** Moment 2 — 4 mảnh bằng chứng rời rạc. Không mảnh nào tự khai bị chặn. */
export const EVIDENCE = [
  {
    date: "15/07",
    who: "Ngọc",
    team: "Design",
    isVolunteer: true,
    text: "Poster đang làm, tuần này xong nha mn",
    note: "Lạc quan. Rồi im bặt.",
  },
  {
    date: "16/07",
    who: "Khoa",
    team: "Marketing",
    isVolunteer: true,
    text: "...teaser thì chờ poster xong đã, còn lại ok hết",
    note: "Nhắc thoáng qua, cuối câu",
  },
  {
    date: "17/07",
    who: "Bảo",
    team: "Partnership",
    isVolunteer: true,
    text: "Proposal xong phần nội dung rồi, đợi có poster là gửi được",
    note: "Mảnh 2",
  },
  {
    date: "17/07",
    who: "Linh",
    team: "Operations",
    isVolunteer: true,
    text: "Nhà in báo cần file trước 25/7, mình đang chờ bên design",
    note: "Mảnh 3",
  },
];

/** trend = health score 7 ngày gần nhất, cũ → mới. Design tụt dốc từ lúc Ngọc im lặng. */
export const TEAMS = [
  {
    name: "Design & Content",
    health: 42,
    lastUpdate: "3 ngày trước",
    blocked: 1,
    silent: true,
    trend: [78, 76, 74, 70, 61, 52, 42],
    delta: { value: "-36", direction: "down" as const, sentiment: "negative" as const },
  },
  {
    name: "Marketing",
    health: 78,
    lastUpdate: "1 ngày trước",
    blocked: 1,
    silent: false,
    trend: [72, 74, 73, 75, 77, 76, 78],
    delta: { value: "+6", direction: "up" as const, sentiment: "positive" as const },
  },
  {
    name: "Operations",
    health: 71,
    lastUpdate: "hôm nay",
    blocked: 1,
    silent: false,
    trend: [80, 79, 77, 75, 74, 72, 71],
    delta: { value: "-9", direction: "down" as const, sentiment: "negative" as const },
  },
  {
    name: "Partnership",
    health: 80,
    lastUpdate: "hôm nay",
    blocked: 1,
    silent: false,
    trend: [74, 75, 76, 78, 79, 79, 80],
    delta: { value: "+6", direction: "up" as const, sentiment: "positive" as const },
  },
];

export const HIDDEN_ALERT = {
  severity: "high" as const,
  title: "Thiết kế poster — im lặng 3 ngày, còn 2 ngày tới hạn, đang chặn 3 task ở 3 team",
  rules: ["Rule 1 · STALE_NEAR_DEADLINE", "Rule 2 · DEPENDENCY_CHOKEPOINT"],
  owner: "Ngọc",
  ownerIsVolunteer: true,
  due: "20/07/2026",
  blocking: [
    { task: "Đăng teaser fanpage", who: "Khoa", team: "Marketing", due: "22/07" },
    { task: "Gửi proposal sponsor", who: "Bảo", team: "Partnership", due: "23/07" },
    { task: "In standee + backdrop", who: "Linh", team: "Operations", due: "25/07" },
  ],
  suggestions: [
    "Nhắn Ngọc xác nhận tiến độ poster trước 18h hôm nay",
    "Hỏi Hà (lead Design) có cần chia việc poster không",
  ],
};

/** Moment 4 — hai câu hỏi cùng hình thức, khác nhau ở chỗ CÓ bằng chứng hay không. */
export const MEMORY_QA = [
  {
    q: "Tại sao team quyết định tổ chức offline?",
    answered: true,
    answer:
      "Team chốt tổ chức offline vì ba lý do được ghi lại: lo ngại chi phí venue được cân nhắc trong họp 05/07, khảo sát cho thấy 32/40 volunteer muốn gặp trực tiếp, và quyết định 07/07 ghi rationale là tương tác + phản hồi volunteer + đã có venue tài trợ.",
    citations: [
      { id: "#12", kind: "meeting_note", date: "05/07", text: "Biên bản họp: cân nhắc offline vs online, lo ngại chi phí venue" },
      { id: "#18", kind: "update", date: "06/07", text: "Khảo sát 40 volunteer: 32 người muốn gặp trực tiếp, bảo online mệt lắm rồi" },
      { id: "#23", kind: "decision", date: "07/07", text: "Chốt offline — rationale: tương tác + phản hồi volunteer + đã có venue tài trợ" },
    ],
  },
  {
    q: "Tại sao chọn ngày 15/8 mà không phải cuối tháng?",
    answered: false,
    answer:
      "Chưa tìm thấy quyết định hoặc bằng chứng phù hợp trong dữ liệu hiện có.",
    citations: [],
  },
];
