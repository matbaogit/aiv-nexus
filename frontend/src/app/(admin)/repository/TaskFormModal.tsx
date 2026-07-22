"use client";

import { useEffect, useState } from "react";
import { api, type RepoEntity, type RepoTask } from "@/lib/api";
import { toDMY, dmyToISO } from "@/lib/dmy";
import { Modal } from "@/components/ui/modal";
import Button from "@/components/ui/button/Button";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Label from "@/components/form/Label";
import AssigneePicker from "@/components/form/AssigneePicker";

/* Wording theo mockup docs/BA/cap-nhat-cong-viec-khong-trang-thai.html (Nam+Phượng duyệt).
   Chưa gom vào wording.ts vì file đó Nam đang mở dở — gom sau [→phuong review]. */
const T = {
  createTitle: "Tạo mới công việc",
  createDesc: "Điền đầy đủ thông tin để tạo công việc một cách chính xác",
  editTitle: "Cập nhật công việc",
  editDesc: "Điền đầy đủ thông tin để cập nhật công việc một cách chính xác",
  assignee: "Giao cho",
  title: "Tiêu đề công việc",
  start: "Ngày bắt đầu",
  end: "Ngày kết thúc",
  desc: "Mô tả công việc",
  cancel: "Hủy bỏ",
  create: "✓ Tạo mới",
  update: "✓ Cập nhật",
  endBeforeStart: "Ngày kết thúc phải sau ngày bắt đầu.",
  pickAssignee: "Chọn người phụ trách",
};

const TITLE_MAX = 120; // khớp TaskCreate BE (DB chứa 300)
const DESC_MAX = 500;

/**
 * Form Tạo mới / Cập nhật công việc theo mockup BA (không field trạng thái):
 * Giao cho* (dropdown nhân sự có avatar) · Tiêu đề* (/120) · Ngày bắt đầu* ·
 * Ngày kết thúc* · Mô tả (/500). Tạo → POST /tasks (CR-032, task confirmed ngay,
 * không trích dẫn); Cập nhật → PATCH /records/tasks (status GIỮ NGUYÊN — đổi
 * trạng thái vẫn ở slider tiến độ).
 */
export default function TaskFormModal({
  open,
  mode,
  task,
  persons,
  onClose,
  onSaved,
}: {
  open: boolean;
  mode: "create" | "edit";
  /** Bản ghi đang sửa (mode edit). */
  task: RepoTask | null;
  /** Nguồn dropdown "Giao cho" — persons từ snapshot kho. */
  persons: RepoEntity[];
  onClose: () => void;
  /** Gọi sau khi lưu THÀNH CÔNG — caller reload snapshot + hiện thông báo. */
  onSaved: (msg: string) => void;
}) {
  const [owner, setOwner] = useState("");
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* Prefill mỗi lần mở: edit → giá trị bản ghi; create → hôm nay → mai
     (giảm thao tác, cùng triết lý FollowUpModal). */
  useEffect(() => {
    if (!open) return;
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    if (mode === "edit" && task) {
      setOwner(task.owner ?? "");
      setTitle(task.title);
      setStart(task.start_at ? task.start_at.slice(0, 10) : "");
      setEnd(dmyToISO(task.deadline_text));
      setDesc(task.description ?? "");
    } else {
      setOwner("");
      setTitle("");
      setStart(iso(new Date()));
      setEnd(iso(new Date(Date.now() + 86400000)));
      setDesc("");
    }
    setError(null);
  }, [open, mode, task]);

  const rangeValid = !!start && !!end && end >= start;
  const canSubmit =
    !!owner.trim() &&
    !!title.trim() &&
    title.length <= TITLE_MAX &&
    desc.length <= DESC_MAX &&
    rangeValid;

  const submit = async () => {
    if (busy || !canSubmit) return;
    setBusy(true);
    setError(null);
    const personTeam = persons.find((p) => p.name === owner)?.team ?? null;
    try {
      if (mode === "edit" && task) {
        await api.patchRecord("tasks", task.id, {
          title: title.trim(),
          owner: owner.trim(),
          start_at: start,
          deadline_text: toDMY(end),
          description: desc.trim() || null,
        });
        onSaved(`Đã cập nhật “${title.trim()}”.`);
      } else {
        await api.createTask({
          title: title.trim(),
          owner: owner.trim(),
          start_at: start,
          deadline_text: toDMY(end),
          description: desc.trim() || null,
          team: personTeam,
        });
        onSaved(`Đã tạo “${title.trim()}” — giao cho ${owner.trim()}.`);
      }
      onClose();
    } catch (e) {
      // ApiError mang message tiếng Việt từ BE (vd 422 ngày) — hiện thẳng
      setError(e instanceof Error && e.message ? e.message : "Chưa lưu được, thử lại giúp mình nhé.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={mode === "edit" ? T.editTitle : T.createTitle}
      description={mode === "edit" ? T.editDesc : T.createDesc}
      className="sm:max-w-3xl !max-w-3xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {T.cancel}
          </Button>
          <Button loading={busy} disabled={!canSubmit} onClick={submit}>
            {mode === "edit" ? T.update : T.create}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {/* Tiêu đề * + counter /120 */}
        <div className="sm:col-span-2">
          <Label htmlFor="tf-title">
            {T.title} <span className="text-error-500">*</span>
          </Label>
          <div className="relative">
            <Input
              id="tf-title"
              placeholder="Vd: Poster final"
              value={title}
              onChange={(e) => setTitle(e.target.value.slice(0, TITLE_MAX))}
              className="pr-16"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-theme-xs tabular-nums text-gray-400">
              {title.length}/{TITLE_MAX}
            </span>
          </div>
        </div>

        {/* Giao cho * — dropdown nhân sự có avatar (dùng chung với Pulse, CR-034) */}
        <div className="sm:col-span-2">
          <Label>
            {T.assignee} <span className="text-error-500">*</span>
          </Label>
          <AssigneePicker
            value={owner}
            onChange={setOwner}
            persons={persons}
            placeholder={T.pickAssignee}
          />
        </div>

        <div>
          <Label htmlFor="tf-start">
            {T.start} <span className="text-error-500">*</span>
          </Label>
          <Input
            type="date"
            id="tf-start"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="tf-end">
            {T.end} <span className="text-error-500">*</span>
          </Label>
          <Input
            type="date"
            id="tf-end"
            value={end}
            min={start}
            onChange={(e) => setEnd(e.target.value)}
          />
          {start && end && end < start && (
            <p className="mt-1.5 text-theme-xs text-error-500">{T.endBeforeStart}</p>
          )}
        </div>

        {/* Mô tả + counter /500 — full width */}
        <div className="sm:col-span-2">
          <Label htmlFor="tf-desc">{T.desc}</Label>
          <div className="relative">
            <TextArea
              placeholder="Ghi chú thêm về công việc (không bắt buộc)"
              rows={6}
              value={desc}
              onChange={(v) => setDesc(v.slice(0, DESC_MAX))}
            />
            <span className="pointer-events-none absolute bottom-2.5 right-3 text-theme-xs tabular-nums text-gray-400">
              {desc.length}/{DESC_MAX}
            </span>
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-theme-sm text-error-500">
          {error}
        </p>
      )}
    </Modal>
  );
}
