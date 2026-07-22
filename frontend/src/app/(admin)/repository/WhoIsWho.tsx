"use client";

import { useMemo } from "react";
import type { RepoTask } from "@/lib/api";
import { Card, CardBody } from "@/components/ui/card/Card";
import Badge from "@/components/ui/badge/Badge";

/**
 * UI-UPGRADE C7 — "Ma Trận Trách Nhiệm" (mockup OnboardingVolunteer 133-173,
 * [nam] soạn sẵn — Tú chèn 1 dòng vào tab persons của repository/page.tsx):
 *   <WhoIsWho tasks={snap.tasks} />
 * Group task theo owner (không owner → "Chưa gán"), active = chưa done; chip tối đa 3 +N
 * (codex: tránh vỡ layout). Thuần FE từ snapshot có sẵn — không gọi API.
 */
export default function WhoIsWho({ tasks }: { tasks: RepoTask[] }) {
  const groups = useMemo(() => {
    const by = new Map<string, { team: string | null; done: number; active: number; titles: string[] }>();
    for (const t of tasks) {
      const key = t.owner?.trim() || "Chưa gán";
      const g = by.get(key) ?? { team: t.team, done: 0, active: 0, titles: [] };
      if (t.status === "done") g.done += 1;
      else {
        g.active += 1;
        g.titles.push(t.title);
      }
      if (!g.team && t.team) g.team = t.team;
      by.set(key, g);
    }
    // Người nhiều việc đang chạy đứng trước; "Chưa gán" luôn cuối.
    return [...by.entries()].sort((a, b) =>
      a[0] === "Chưa gán" ? 1 : b[0] === "Chưa gán" ? -1 : b[1].active - a[1].active,
    );
  }, [tasks]);

  if (groups.length === 0) return null;

  return (
    <div>
      <p className="mb-2 text-theme-xs font-semibold uppercase tracking-wide text-gray-400">
        Ai đang cầm việc gì
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {groups.map(([owner, g]) => (
          <Card key={owner}>
            <CardBody>
              <div className="flex flex-wrap items-center gap-2">
                <strong className="text-theme-sm text-gray-800 dark:text-white/90">{owner}</strong>
                {g.team && (
                  <Badge color="light" size="sm">
                    {g.team}
                  </Badge>
                )}
                <span className="ml-auto text-theme-xs text-gray-400 tabular-nums">
                  {g.active} đang chạy · {g.done} xong
                </span>
              </div>
              {g.titles.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {g.titles.slice(0, 3).map((title) => (
                    <span
                      key={title}
                      className="max-w-[220px] truncate rounded-full bg-gray-100 px-2.5 py-0.5 text-theme-xs text-gray-600 dark:bg-white/10 dark:text-gray-300"
                    >
                      {title}
                    </span>
                  ))}
                  {g.titles.length > 3 && (
                    <span className="rounded-full px-1.5 py-0.5 text-theme-xs text-gray-400">
                      +{g.titles.length - 3}
                    </span>
                  )}
                </div>
              )}
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}
