"use client";

import { useEffect, useState } from "react";
import { api, type RepoEntity, type RepoTask, type RiskCard } from "@/lib/api";
import { toDMY, dmyToISO } from "@/lib/dmy";
import { Modal } from "@/components/ui/modal";
import Button from "@/components/ui/button/Button";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Label from "@/components/form/Label";
import AssigneePicker from "@/components/form/AssigneePicker";

const TITLE_MAX = 120; // đồng bộ TaskFormModal + TaskCreate BE (CR-032)
const DESC_MAX = 500;

/**
 * CR-034 — form theo mockup BA (docs/BA/cap-nhat-cong-viec-khong-trang-thai.html):
 * Giao cho* (dropdown nhân sự avatar) · Tiêu đề* (/120) · Ngày bắt đầu* · Ngày kết
 * thúc* · Mô tả (/500). HÀNH VI GIỮ NGUYÊN luồng cũ (chốt 19/07):
 *  - card task  ("Cập nhật việc"):  tạo Action + PATCH chính task đó (1 transaction);
 *  - card blocker ("Tạo việc cần làm"): tạo Action (giờ có mô tả) + PATCH blocker fail-soft.
 * Mở modal gọi GET /repository một lần: lấy danh sách nhân sự cho dropdown + prefill
 * mô tả/ngày bắt đầu thật của task (card không mang 2 field này) — lỗi tải thì rơi
 * về gõ tay + prefill từ card như bản cũ, không chặn flow.
 */
export default function FollowUpModal({
  card,
  onClose,
  onCreated,
}: {
  card: RiskCard | null;
  onClose: () => void;
  onCreated: (
    msg: string,
    schedule?: { key: string; start: string; end: string },
  ) => void;
}) {
  const isTaskUpdate = card?.item_kind === "task" && !!card.owner;

  const [assignee, setAssignee] = useState("");
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [desc, setDesc] = useState("");
  const [persons, setPersons] = useState<RepoEntity[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* Prefill khi mở: người nhận = người phụ trách task / bên giữ điều kiện chặn;
     ngày hôm nay→mai; tiêu đề = việc đề xuất trên card (giờ SỬA ĐƯỢC theo mockup). */
  useEffect(() => {
    if (!card) return;
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    setAssignee(card.owner ?? card.dependency_owner_or_team ?? "");
    setTitle((card.item_kind === "task" ? card.title : (card.suggested_action ?? card.alert)).slice(0, TITLE_MAX));
    setStart(iso(new Date()));
    setEnd(iso(new Date(Date.now() + 86400000)));
    setDesc("");
    setError(null);

    /* Nạp nhân sự cho dropdown + prefill field thật của task — fail-soft. */
    let alive = true;
    api
      .repository()
      .then((snap) => {
        if (!alive) return;
        setPersons(snap.persons);
        if (card.item_kind === "task") {
          const t: RepoTask | undefined = snap.tasks.find((x) => x.id === card.item_id);
          if (t) {
            setDesc(t.description ?? "");
            if (t.start_at) setStart(t.start_at.slice(0, 10));
            const endISO = dmyToISO(t.deadline_text);
            if (endISO) setEnd(endISO);
          }
        }
      })
      .catch((e) => console.error("repository prefill fail-soft:", e));
    return () => {
      alive = false;
    };
  }, [card]);

  const rangeValid = !!start && !!end && end >= start;
  const canSubmit =
    !!assignee.trim() && !!title.trim() && desc.length <= DESC_MAX && rangeValid;

  const submit = async () => {
    if (!card || busy || !canSubmit) return;
    setBusy(true);
    setError(null);
    const startDMY = toDMY(start);
    const endDMY = toDMY(end);
    try {
      await api.createAction({
        title: title.trim(),
        description: desc.trim() || null, // CR-034: actions đã có cột description
        assignee,
        due_date_text: `${startDMY} – ${endDMY}`,
        linked_blocker_id: card.item_kind === "blocker" ? card.item_id : null,
        // 18/07: TASK card → BE cập nhật CHÍNH task trong cùng transaction (POST /actions
        // + task_patch). CR-034: form đầy đủ → patch cả tiêu đề/mô tả/ngày bắt đầu.
        linked_task_id: card.item_kind === "task" ? card.item_id : null,
        ...(card.item_kind === "task"
          ? {
              task_patch: {
                title: title.trim(),
                owner: assignee,
                deadline_text: endDMY,
                start_at: start,
                description: desc.trim() || null,
              },
            }
          : {}),
      });
      // BLOCKER card: bền hóa người xử lý + hạn lên CHÍNH blocker (fail-soft như cũ).
      if (card.item_kind === "blocker") {
        try {
          await api.patchRecord("blockers", card.item_id, {
            dependency_owner_or_team: assignee,
            deadline_text: endDMY,
          });
        } catch (e) {
          console.error("patch blocker fail-soft:", e);
        }
      }
      onCreated(
        isTaskUpdate
          ? `Đã cập nhật “${title.trim()}” — giao cho ${assignee}.`
          : `Đã giao “${title.trim()}” cho ${assignee}.`,
        {
          key: `${card.item_kind}-${card.item_id}`,
          start: startDMY,
          end: endDMY,
        },
      );
      onClose();
    } catch (e) {
      console.error(e); // giữ lỗi gốc để debug; ApiError mang message tiếng Việt từ BE
      setError(
        e instanceof Error && e.message ? e.message : "Chưa giao được việc, thử lại giúp mình nhé.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      isOpen={card !== null}
      onClose={onClose}
      title={isTaskUpdate ? "Cập nhật việc" : "Tạo việc cần làm"}
      description="Điền đầy đủ thông tin để giao việc một cách chính xác"
      className="sm:max-w-3xl !max-w-3xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Hủy bỏ
          </Button>
          <Button loading={busy} disabled={!canSubmit} onClick={submit}>
            {isTaskUpdate ? "✓ Cập nhật" : "✓ Giao việc"}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {/* Tiêu đề * + counter /120 — prefill từ card, sửa được (mockup) */}
        <div className="sm:col-span-2">
          <Label htmlFor="fu-title">
            Tiêu đề công việc <span className="text-error-500">*</span>
          </Label>
          <div className="relative">
            <Input
              id="fu-title"
              value={title}
              onChange={(e) => setTitle(e.target.value.slice(0, TITLE_MAX))}
              className="pr-16"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-theme-xs tabular-nums text-gray-400">
              {title.length}/{TITLE_MAX}
            </span>
          </div>
        </div>

        {/* Giao cho * — dropdown nhân sự avatar (dùng chung TaskFormModal) */}
        <div className="sm:col-span-2">
          <Label>
            Giao cho <span className="text-error-500">*</span>
          </Label>
          <AssigneePicker value={assignee} onChange={setAssignee} persons={persons} />
        </div>

        <div>
          <Label htmlFor="fu-start">
            Ngày bắt đầu <span className="text-error-500">*</span>
          </Label>
          <Input
            type="date"
            id="fu-start"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="fu-end">
            Ngày kết thúc <span className="text-error-500">*</span>
          </Label>
          <Input
            type="date"
            id="fu-end"
            value={end}
            min={start}
            onChange={(e) => setEnd(e.target.value)}
          />
          {start && end && end < start && (
            <p className="mt-1.5 text-theme-xs text-error-500">
              Ngày kết thúc phải sau ngày bắt đầu.
            </p>
          )}
        </div>

        {/* Mô tả + counter /500 — task: lưu lên task; blocker: lưu vào việc cần làm */}
        <div className="sm:col-span-2">
          <Label htmlFor="fu-desc">Mô tả công việc</Label>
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
