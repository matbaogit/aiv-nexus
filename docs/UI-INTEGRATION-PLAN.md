# UI INTEGRATION PLAN — TailAdmin → AIV Nexus

> **Mục tiêu kép**: (1) aiv-nexus có giao diện **chạy được** ngay, (2) việc tích hợp
> đặt luôn **nền móng design system + component library**, không phải copy code cho xong.
>
> **Trạng thái: ĐÃ THỰC HIỆN (17/07).** Phase 1→4 xong, verify bằng build + chạy thật
> + drive từng luồng bằng Playwright. Xem [`DESIGN-SYSTEM.md`](./DESIGN-SYSTEM.md).
>
> ## ⚠ Phase 0 KHÔNG làm được — nguồn salvage đã bị xoá
>
> Lúc lập plan, `share-projects/aiv-nexus_deledted` còn tồn tại và chứa `ARCH.md`,
> `BRD.md`, `PROCESS-FLOW.md`, `db/001_schema.sql` (14 bảng), `scripts/migrate.ts`,
> `docker-compose.yml`. **Đến 15:07 cùng ngày thì cả thư mục biến mất** — không có
> trash, không có bản copy trên đĩa, git local của aiv-nexus chưa bao giờ chứa nó.
>
> **Hệ quả còn nguyên, cần cả đội xử lý:**
> - Link `./BRD.md` · `./ARCH.md` trong [`SEED-SCENARIO.md`](./SEED-SCENARIO.md) **vẫn gãy**.
> - **Schema 14 bảng đã verify trên PG16 coi như mất** → nền của backend phải dựng lại,
>   trừ khi ai đó trong đội còn bản copy. **Hỏi đội trước khi viết lại từ đầu.**
> - Phần UI **không bị ảnh hưởng** (nguồn TailAdmin nằm ở `~/workspace`, không dùng chung).

---

## 0. Hiện trạng (đã verify 17/07)

| Thứ | Ở đâu | Thực tế |
| :-- | :-- | :-- |
| Repo thật | `share-projects/aiv-nexus` | **Gần như rỗng**: `Public/` (2 SVG logo), `readme.md`, `docs/SEED-SCENARIO.md` (chưa track) |
| Docs + DB | `share-projects/aiv-nexus_deledted` | **Có giá trị**: `ARCH.md`, `BRD.md`, `PROCESS-FLOW.md`, `db/001_schema.sql` (14 bảng, ARCH ghi đã verify trên PG16), `scripts/migrate.ts`, `docker-compose.yml` |
| App code trong `_deledted` | `src/app/` | Chỉ có `layout.tsx` + `page.tsx` = **scaffold mặc định create-next-app**. Không có gì để cứu. |
| UI nguồn | `~/workspace/free-react-tailwind-admin-dashboard-main` | TailAdmin v2.3.0 — **Vite + React Router 7**, React 19, Tailwind v4, 92 `.tsx`, 58 icon SVG, `index.css` 792 dòng |

### Ba sự thật quyết định cả plan

1. **Stack lệch nhau** — `ARCH.md` chốt **Next.js 16 App Router** (route handlers `/api/*` + Postgres);
   TailAdmin là **Vite SPA**. → Đây là **port**, không phải copy. *(Đã chốt: theo ARCH.md)*
2. **Brand đã lệch** — logo AIV Nexus **tím** (`#8E62EF` / `#723CEB` / `#481FA5` / `#EEE6FF`),
   TailAdmin `@theme` **xanh** (`#465fff`). → Rebrand là **việc bắt buộc**, và nó chính là
   cửa ngõ tự nhiên để dựng token layer.
3. **Seam sạch** — components dùng **77** chỗ class token `brand-*`, chỉ **~13** chỗ hex cứng
   (`#465FFF`, hầu hết trong config ApexCharts — chart buộc phải nhận hex thật).
   → Đổi brand = **swap token**, không phải find-replace xuyên components. Đây là lý do
   TailAdmin đáng dùng làm nền design system.

### Bề mặt port — đã đo, không phải đoán

| Việc | Số file | Cách xử lý |
| :-- | --: | :-- |
| Import `react-router` | **16** | → `next/link` + `next/navigation` (`useLocation`→`usePathname`, `useNavigate`→`useRouter`) |
| Cần `"use client"` | **37** | Thêm directive (hooks/context/onClick) |
| Import icon qua svgr | **11** | Cấu hình `@svgr/webpack` trong `next.config.ts` |
| Dùng lib nặng | **7** | Phần lớn nằm trong nhóm DROP |

---

## 1. Phạm vi — KEEP vs DROP *(đã chốt: trim theo 3 epic)*

**KEEP** — đủ dựng Inbox / Pulse / Memory:
- `layout/` — shell: AppSidebar, AppHeader, AppLayout, Backdrop
- `components/ui/` — button, badge, alert, modal, dropdown, table, avatar
- `components/form/` — input, select, label, switch, textarea *(Inbox cần: PasteBox, ConfirmBar)*
- `components/charts/` — line + bar *(Pulse cần: HealthScore)*
- `components/common/` — ComponentCard, PageBreadCrumb, ThemeToggleButton
- `context/ThemeContext` + `src/icons/` (58 SVG)

**DROP** — không epic nào chạm tới:
- `components/ecommerce/` (48K) — widget bán hàng
- FullCalendar (6 package), jVectorMap (2), swiper, react-dnd (2), react-dropzone, flatpickr
- `react-helmet-async` → thay bằng **Next.js Metadata API** (native, không cần lib)

> **Lợi ích kép của DROP**: `package.json` TailAdmin có khối `overrides` ép React 19 cho
> `react-helmet-async`, `@react-jvectormap/*`. Bỏ đúng 3 lib đó → **xoá sạch overrides**,
> hết rủi ro peer-dep giả. Đây là lý do trim > "bê hết rồi prune sau".

---

## 2. Các phase

### Phase 0 — Salvage & scaffold (~30′)

1. Copy từ `_deledted` → `aiv-nexus`: `docs/{ARCH,BRD,PROCESS-FLOW}.md`, `db/001_schema.sql`,
   `scripts/migrate.ts`, `docker-compose.yml`, `CLAUDE.md`, `AGENTS.md`.
   → Link trong `SEED-SCENARIO.md` (`./BRD.md`, `./ARCH.md`) **hết gãy**.
2. Scaffold Next.js 16 App Router + Tailwind v4 (`next`, `react@19`, `pg`, `zod`).
3. ⚠ **`Public/` → `public/`** — Linux phân biệt hoa/thường; Next.js **chỉ đọc `public/`**.
   Logo hiện nằm ở `Public/` viết hoa → không rename là ảnh 404. Dùng `git mv`.
4. Tên file có dấu cách (`aiv nexus.svg`) → `logo.svg`, `logo-icon.svg`.

### Phase 1 — Token layer ⭐ *đây là design system, không phải bước phụ* (~1h)

Port `index.css` `@theme` → `app/globals.css`, nhưng **tái cấu trúc 3 lớp** thay vì bê nguyên:

```
primitive   --purple-500: #723CEB          ← giá trị thô, lấy từ logo
    ↓
semantic    --color-brand-500: var(--purple-500)     ← ý nghĩa
            --color-volunteer: var(--purple-100)     ← khớp 🟣 trong SEED-SCENARIO
            --color-severity-high: var(--error-500)  ← khớp alert HIGH của Rule 1+2
    ↓
component   --btn-primary-bg: var(--color-brand-500)
```

- Dựng thang tím 25→950 từ `#723CEB` (giữ nguyên **tên** token `brand-*` → **77 chỗ dùng
  tự đổi màu, không sửa một file component nào**).
- Sửa **~13** hex cứng trong charts → đọc từ CSS var.
- Giữ `dark:` variant (54 file đang dùng) — Pulse demo ban đêm vẫn đẹp.

> **Vì sao lớp semantic đáng làm ngay, không để sau**: seed đã mã hoá màu theo *nghĩa*
> — 🟣 tím = volunteer, 🔴 đỏ = severity HIGH. Có `--color-volunteer` thì Pulse chỉ việc
> gọi tên; không có thì mỗi người tự chọn một sắc tím, và demo moment 2 trông rời rạc.

### Phase 2 — Port shell + primitives (~2h)

1. `next.config.ts`: `@svgr/webpack` cho 11 file import icon.
2. **16 file** react-router → `next/link` + `next/navigation`.
3. **37 file** thêm `"use client"`.
4. `ThemeContext` → client provider trong `app/layout.tsx`.
5. `react-helmet-async` → Metadata API.
6. **Gate**: `npm run build` xanh + `/` render đúng shell.

### Phase 3 — Ba route theo epic (~1h)

Dựng skeleton bằng chính primitives vừa port (dùng mock data — chưa nối API):
- `/inbox` — PasteBox · DraftCard (+ source_quote, confidence) · ConfirmBar
- `/pulse` — HealthScore · TeamCard · AlertList (severity + evidence)
- `/memory` — AskBox · AnswerView (citation) · EvidencePanel

Sidebar TailAdmin (đang là menu demo) → đúng **3 epic**.

### Phase 4 — Bề mặt component library (~1h)

- Route `/design-system` — **living styleguide**: render token ramp + mọi primitive ở đủ
  trạng thái. Đây là thứ biến "UI chạy được" thành "component library có thật":
  cả đội mở 1 URL là thấy có sẵn gì, hết tình trạng 6 người tự dựng 6 cái button.
- `docs/DESIGN-SYSTEM.md` — token dùng thế nào, thêm component ra sao.

---

## 3. Rủi ro & cách chặn

| Rủi ro | Mức | Chặn thế nào |
| :-- | :-- | :-- |
| **Shared working tree** — cả 6 người chung `share-projects` | 🔴 Cao | `git status` trước mọi commit; làm trên **branch riêng** `feat/ui-integration`. Phase 0 đụng nhiều file → dễ giẫm chân nhất |
| **`Public/` → `public/`** | 🟠 | Rename bằng `git mv` ở Phase 0; Linux case-sensitive, sai là logo 404 |
| **Port host dùng chung** — CLAUDE.md cảnh báo đừng ai cũng lấy 3000 | 🟠 | Next dev mặc định 3000 → **chốt `3050`** cho aiv-nexus; báo đội |
| Tailwind v4 + Next 16 PostCSS | 🟡 | `@tailwindcss/postcss` (cả 2 repo đều đã dùng v4 → rủi ro thấp) |
| React 19 peer-dep | 🟢 | Đã triệt tiêu bằng nhóm DROP (xoá `overrides`) |
| Docker | ℹ️ | User hiện tại **permission denied** với docker.sock → Postgres có thể phải nhờ người khác dựng, hoặc chạy UI với mock trước (Phase 0–4 **không cần DB**) |

> **Điểm rẽ đáng lưu ý**: Phase 0–4 hoàn toàn **không cần Postgres**. UI chạy bằng mock
> data. Nghĩa là nhánh UI và nhánh backend/seed **chạy song song được**, không ai chờ ai
> — hợp với ràng buộc 48h và rate limit dùng chung.

---

## 4. Định nghĩa "xong"

- [ ] `npm run dev` (port 3050) → shell AIV Nexus **tím**, không còn dấu vết xanh TailAdmin
- [ ] `/inbox` `/pulse` `/memory` render bằng primitives + mock data
- [ ] `/design-system` liệt kê token + primitives
- [ ] `npm run build` xanh, `overrides` trong package.json **rỗng**
- [ ] Link trong `SEED-SCENARIO.md` trỏ tới `BRD.md`/`ARCH.md` **không gãy**
- [ ] Dark mode còn sống

---

*Liên quan: [`SEED-SCENARIO.md`](./SEED-SCENARIO.md) · [`ARCH.md`](./ARCH.md) · [`BRD.md`](./BRD.md)*
