"use client";

import { useEffect, useMemo, useState } from "react";
import { api, type RepositorySnapshot } from "@/lib/api";
import { TASK_STATUS_LABEL } from "@/lib/wording";
import MockBadge from "@/components/common/MockBadge";
import { Card, CardBody } from "@/components/ui/card/Card";
import Badge from "@/components/ui/badge/Badge";
import Select from "@/components/form/Select";

/** Căn Cứ Volunteer — onboarding (Lead chốt 18/07 tối, port từ docs/mockup
    OnboardingVolunteer, bám kịch bản seed 07_vaic_story: BTC Vietnam AI Innovation
    Challenge 2026, D-Day 17–19/07 FPT Tower Hà Nội). Painpoint đề bài: volunteer mới hiểu việc & quy trình
    NHANH NHẤT, không phụ thuộc trí nhớ cá nhân. Toàn bộ dữ liệu từ API sẵn có
    (GET /repository) — KHÔNG endpoint mới. Checklist là hướng dẫn local, không lưu. */

const CHECKLIST = [
  "Đọc mục tiêu chương trình: Vietnam AI Innovation Challenge 2026, D-Day 17–19/07 tại FPT Tower, Hà Nội.",
  "Xem \"Việc của tôi\" bên dưới — nắm việc mình phụ trách và hạn.",
  "Đọc các quyết định nền tảng (vì sao check-in bằng QR, quy mô đội 2–6 người...) để không hỏi lại chuyện đã chốt.",
  "Nắm đầu mối từng mảng trong phần Quyết định nền tảng bên dưới (ai chốt việc gì).",
  "Có gì vướng: nhắn vào nhóm Zalo — hệ thống tự trích và đưa lên radar, không cần format.",
];

const STATUS_TONE: Record<string, "success" | "primary" | "error" | "light"> = {
  done: "success",
  in_progress: "primary",
  blocked: "error",
  todo: "light",
};

const WHO_KEY = "aiv-onboarding-me";

export default function OnboardingPage() {
  const [snap, setSnap] = useState<RepositorySnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [me, setMe] = useState<string>("");
  const [done, setDone] = useState<boolean[]>(() => CHECKLIST.map(() => false));

  useEffect(() => {
    const saved = localStorage.getItem(WHO_KEY);
    if (saved) setMe(saved);
    api
      .repository()
      .then(setSnap)
      .catch((e) => {
        console.error(e);
        setError("Không tải được dữ liệu, thử lại giúp mình nhé.");
      });
  }, []);

  const pickMe = (name: string) => {
    setMe(name);
    localStorage.setItem(WHO_KEY, name);
  };

  const myTasks = useMemo(
    () => (snap && me ? snap.tasks.filter((t) => t.owner === me) : []),
    [snap, me],
  );
  const personOptions = useMemo(() => {
    const list = (snap?.persons ?? []).map((p) => ({
      value: p.name,
      label: p.name,
    }));
    return [{ value: "", label: "— chọn tên bạn —" }, ...list];
  }, [snap?.persons]);
  const doneCount = done.filter(Boolean).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-theme-xl font-bold text-gray-800 dark:text-white/90">
          Sự kiện &amp; việc của tôi
        </h1>
        <p className="mt-1.5 text-theme-xs text-gray-500 dark:text-gray-400">
          Hiểu chương trình, việc của mình và các quyết định nền tảng — không phải
          hỏi lại ai, không phụ thuộc trí nhớ của Ban điều hành.
        </p>
      </div>

      <MockBadge />

      {/* Dashboard sự kiện theo luồng demo (docs/Bối cảnh demo thực tế) */}
      <Card>
        <CardBody>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-theme-xs font-semibold uppercase tracking-wider text-brand-500">
                Sự kiện đang chạy
              </p>
              <p className="mt-0.5 text-theme-sm font-bold text-gray-800 dark:text-white/90">
                Vietnam AI Innovation Challenge 2026 — Hà Nội
              </p>
              <p className="text-theme-xs text-gray-400">
                D-Day 17–19/07/2026 · FPT Tower, Cầu Giấy · đội 2–6 người · miễn phí
              </p>
            </div>
            <div className="flex gap-5 text-center">
              <div>
                {(() => {
                  // D-Day 17–19/07: trong/qua khung sự kiện thì nói thẳng, đừng đếm "0 ngày"
                  const days = Math.ceil((new Date("2026-07-17").getTime() - Date.now()) / 86400000);
                  return days > 0 ? (
                    <>
                      <p className="text-theme-lg font-bold text-gray-800 dark:text-white/90">{days}</p>
                      <p className="text-theme-xs text-gray-400">ngày tới D-Day</p>
                    </>
                  ) : (
                    <>
                      <p className="text-theme-lg font-bold text-brand-500">🔥</p>
                      <p className="text-theme-xs text-gray-400">D-Day đang diễn ra</p>
                    </>
                  );
                })()}
              </div>
              <div>
                <p className="text-theme-lg font-bold text-gray-800 dark:text-white/90">
                  {snap ? `${snap.tasks.filter((t) => t.status === "done").length}/${snap.tasks.length}` : "—"}
                </p>
                <p className="text-theme-xs text-gray-400">việc đã xong</p>
              </div>
              <div>
                <p className="text-theme-lg font-bold text-gray-800 dark:text-white/90">
                  {snap ? snap.blockers.length : "—"}
                </p>
                <p className="text-theme-xs text-gray-400">điểm nghẽn</p>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {error && (
        <div className="rounded-xl border border-error-500/40 bg-error-50 px-4 py-2.5 text-theme-sm text-gray-700 dark:bg-error-500/10 dark:text-gray-300">
          {error}
        </div>
      )}

      {/* Chọn tôi là ai */}
      <Card>
        <CardBody>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-theme-sm font-semibold text-gray-700 dark:text-gray-200">
              👋 Chào bạn! Bạn là:
            </p>
            <Select
              key={me}
              options={personOptions}
              defaultValue={me}
              onChange={pickMe}
              className="!h-9 !rounded-lg !text-theme-sm !border-gray-200 dark:!border-gray-700 !bg-transparent dark:!bg-gray-900 !w-60 shrink-0"
            />
            {me && (
              <span className="text-theme-xs text-gray-400">
                (hệ thống lọc việc theo tên bạn — đổi lúc nào cũng được)
              </span>
            )}
          </div>
        </CardBody>
      </Card>

      <div className="flex flex-col gap-5 lg:flex-row">
        {/* Checklist onboarding */}
        <Card className="w-full lg:w-96 shrink-0">
          <CardBody>
            <div className="flex items-center justify-between">
              <p className="text-theme-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                5 bước làm quen
              </p>
              <Badge variant="light" color={doneCount === CHECKLIST.length ? "success" : "light"} size="sm">
                {doneCount}/{CHECKLIST.length}
              </Badge>
            </div>
            <div className="mt-3 space-y-2.5">
              {CHECKLIST.map((step, i) => (
                <label
                  key={step}
                  className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-gray-100 px-3 py-2.5 transition-colors hover:border-brand-300 dark:border-gray-800 dark:hover:border-brand-500/40"
                >
                  <input
                    type="checkbox"
                    checked={done[i]}
                    onChange={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))}
                    className="mt-0.5 h-4 w-4 accent-brand-500"
                  />
                  <span
                    className={`text-theme-xs leading-relaxed ${
                      done[i]
                        ? "text-gray-400 line-through dark:text-gray-600"
                        : "text-gray-600 dark:text-gray-300"
                    }`}
                  >
                    {step}
                  </span>
                </label>
              ))}
            </div>
            {/* Lead chốt 18/07 đêm: KHÔNG có nút sang Memory/Kho ở vai volunteer —
                tra cứu tự do cần phân quyền RAG scope (phình scope, roadmap).
                Volunteer vướng gì → nhắn nhóm Zalo như checklist bước 5. */}
          </CardBody>
        </Card>

        <div className="flex-1 space-y-5">
          {/* Việc của tôi */}
          <Card>
            <CardBody>
              <p className="text-theme-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Việc của tôi {me && <span className="text-brand-500">· {me}</span>}
              </p>
              {!me ? (
                <p className="mt-3 text-theme-sm text-gray-500 dark:text-gray-400">
                  Chọn tên bạn ở trên để xem việc mình phụ trách.
                </p>
              ) : myTasks.length === 0 ? (
                <p className="mt-3 text-theme-sm text-gray-500 dark:text-gray-400">
                  Chưa có việc nào gắn tên bạn — nhắn nhóm Zalo để nhận việc, hoặc
                  xem đầu mối từng mảng ở phần Quyết định nền tảng bên dưới.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {myTasks.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 px-3.5 py-2.5 dark:border-gray-800"
                    >
                      <div className="min-w-0">
                        <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                          {t.title}
                        </p>
                        {t.deadline_text && (
                          <p className="text-theme-xs text-gray-400">hạn: {t.deadline_text}</p>
                        )}
                      </div>
                      <Badge variant="light" color={STATUS_TONE[t.status] ?? "light"} size="sm">
                        {TASK_STATUS_LABEL[t.status]}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          {/* Quyết định nền tảng */}
          <Card>
            <CardBody>
              <p className="text-theme-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Quyết định nền tảng cần biết
              </p>
              {(snap?.decisions ?? []).length === 0 ? (
                <p className="mt-3 text-theme-sm text-gray-500 dark:text-gray-400">
                  Chưa có quyết định nào được lưu.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {(snap?.decisions ?? []).slice(0, 5).map((d) => (
                    <div
                      key={d.id}
                      className="rounded-xl border border-gray-100 px-3.5 py-2.5 dark:border-gray-800"
                    >
                      <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                        {d.title}
                      </p>
                      {d.rationale && (
                        <p className="mt-0.5 text-theme-xs text-gray-500 dark:text-gray-400">
                          Vì sao: {d.rationale}
                        </p>
                      )}
                      <blockquote className="mt-1.5 border-l-2 border-brand-500 pl-2.5 text-theme-xs italic text-gray-400">
                        “{d.source_quote}”
                      </blockquote>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
