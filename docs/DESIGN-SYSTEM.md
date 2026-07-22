# AIV DESIGN SYSTEM

> **Xem trực tiếp**: `npm run dev` → <http://localhost:3050/design-system>
> Trang đó là bản render sống của tài liệu này. Tài liệu giải thích *vì sao*;
> trang kia cho thấy *nó ra sao*. Lệch nhau thì tin trang.

## Hệ này từ đâu ra

Hai thứ, và chỉ hai thứ:

- **Tailwind CSS** — nền kỹ thuật (utility, `@theme`, dark variant, breakpoint).
- **Hệ thống nhận diện AIV Nexus** — quyết định nó trông ra sao: thang màu dựng từ
  chính file logo, token đặt tên theo nghĩa nghiệp vụ AIV (volunteer, severity,
  confidence), font Inter.

Đây **không phải** theme của đơn vị khác dán nhãn lại: không kế thừa bảng màu, không
kế thừa font, không kế thừa cách đặt tên. Stack: Next.js 16 App Router + Tailwind v4.

> **Ghi chú pháp lý (không phải định vị thương hiệu)**: một phần code component ban
> đầu bắt nguồn từ TailAdmin (giấy phép MIT). MIT buộc giữ lại thông báo bản quyền
> trong "copies or substantial portions", nên nó được ghi ở [`NOTICE.md`](../NOTICE.md)
> — tách khỏi phần định vị ở trên. Xem file đó trước khi phát hành ra ngoài.

## Cấu trúc trang

```
/design-system                 Tổng quan + 4 nguyên tắc
│
├── Foundation
│   ├── /colors                3 tầng token · thang brand · semantic
│   ├── /typography            Outfit · thang title & theme
│   ├── /spacing               Khoảng cách · bo góc · bóng · breakpoint
│   └── /icons                 58 icon, render thẳng từ barrel export
│
└── Elements
    ├── /buttons               ⭐ Foundation (cấu tạo·size·state·token) + Elements
    ├── /buttons-group
    ├── /badges
    ├── /alerts
    └── /cards
```

Mỗi trang Element có cùng bộ khung: **Foundation** (cấu tạo, kích thước, trạng thái,
token đang dùng) → **Elements** (variant, ví dụ dùng thật) → **Props** → **Nên/Không nên**.

> **Nav chỉ liệt kê thứ có thật.** Component đã có code nhưng chưa có tài liệu thì
> hiện mờ kèm "sắp có" — biết mình thiếu gì thì hơn là tưởng mình đủ. Nav của TailAdmin
> có Carousel · Ribbons · Spinners… nhưng lib đó đã cắt; liệt kê ra mà bấm vào trống
> là tài liệu nói dối, và cả đội sẽ mất niềm tin vào trang này.

---

## 1. Ba tầng token

```
primitive     #723CEB                      ← giá trị thô, lấy từ logo
     ↓
semantic      --color-brand-500            ← "màu thương hiệu"
              --color-volunteer            ← "vai trò volunteer"
     ↓
component     bg-brand-500 · text-brand-600 ← chỗ dùng thật
```

**Luật**: component gọi token theo **nghĩa**, không gọi theo màu.
`--color-severity-high` chứ không phải `red-500`. Đổi brand thì sửa **một** chỗ.

### Thang brand — neo vào logo thật

| Token | Hex | Ghi chú |
| :-- | :-- | :-- |
| `brand-100` | `#eee6ff` | ▲ màu logo |
| `brand-400` | `#8e62ef` | ▲ màu logo |
| **`brand-500`** | **`#723ceb`** | ▲ **màu logo · chính** |
| `brand-800` | `#481fa5` | ▲ màu logo |

12 bậc `brand-25` → `brand-950`. Bốn bậc trên là **màu trích từ file logo**, không
phải tự chọn cho hợp mắt — nên UI và logo không bao giờ lệch tông.

> **Vì sao giữ nguyên tên token `brand-*` của TailAdmin thay vì đặt tên mới**:
> components dùng class `brand-*` ở **77 chỗ**. Giữ tên → đổi 12 dòng CSS là toàn
> bộ UI chuyển tím, không đụng một file component nào. Đổi tên → sửa 77 chỗ và
> chắc chắn sót.

### Token semantic — gắn với nghiệp vụ

| Token | Trỏ tới | Dùng khi |
| :-- | :-- | :-- |
| `--color-volunteer` | `brand-500` | Vai trò volunteer |
| `--color-staff` | `gray-500` | Vai trò staff |
| `--color-severity-high` | `error-500` | Alert HIGH (Rule 1 + Rule 2) |
| `--color-severity-medium` | `warning-500` | Alert MEDIUM |
| `--color-status-blocked` | `error-500` | Task đang bị chặn |
| `--color-status-stale` | `warning-500` | Task im lặng quá ngưỡng |
| `--color-confidence-high` | `success-500` | Extraction tin cậy cao (Epic A) |

`SEED-SCENARIO.md` đã mã hoá màu theo nghĩa từ trước: 🟣 tím = volunteer, 🔴 đỏ =
severity HIGH. Tầng này chỉ đặt tên cho quy ước sẵn có — để Pulse gọi tên thay vì
mỗi người tự chọn một sắc tím.

---

## 2. Ngoại lệ duy nhất — màu chart

ApexCharts nhận màu qua JS option, **không đọc được CSS var**. Nên token buộc phải
mirror ra hex literal. Gom hết về [`src/lib/chart-palette.ts`](../src/lib/chart-palette.ts) —
một chỗ duy nhất.

⚠ Sửa `--color-brand-*` thì **phải sửa `chart-palette.ts` theo**. Đây là chỗ dễ
lệch nhất của cả hệ thống, và không có cách nào tự động hoá gọn trong 48h.

---

## 3. Có sẵn những gì

| Nhóm | Component |
| :-- | :-- |
| Layout | `AppLayout` · `AppSidebar` · `AppHeader` · `Backdrop` |
| UI | `Button` · `ButtonGroup` · `Badge` · `Alert` · `Modal` · `Dropdown` · `Table` · `Avatar` |
| Card | `Card` + `CardHeader`/`CardBody`/`CardFooter`/`CardMeta` · `StatCard` · `Sparkline` |
| Form | `InputField` · `TextArea` · `Select` · `Checkbox` · `Radio` · `Switch` · `Label` |
| Chart | `LineChartOne` · `BarChartOne` (ApexCharts) |
| Common | `ComponentCard` · `PageBreadCrumb` · `ThemeToggleButton` |
| Icon | 58 SVG qua `@/icons` (svgr → React component) |

**Đã cắt** khỏi bản TailAdmin gốc: FullCalendar · jVectorMap · swiper · react-dnd ·
react-dropzone · flatpickr · react-helmet (→ Metadata API) · các trang demo
(ecommerce, auth, profile, basic-tables). Không epic nào dùng, và cắt chúng làm
`overrides` React 19 trong `package.json` **rỗng hẳn**.

---

## 4. Quy tắc khi thêm UI mới

1. **Mở `/design-system` trước.** Có sẵn thì dùng, đừng dựng cái thứ hai.
2. **Không hardcode hex** trong component. Dùng class token (`bg-brand-500`).
   Ngoại lệ duy nhất: chart → `chart-palette.ts`.
3. **Dark mode không phải tuỳ chọn.** Mọi component phải sống ở cả 2 theme —
   Pulse hay được mở lúc 11h đêm.
4. **Bàn phím & screen reader là bắt buộc**: nút có `focus-visible` ring
   (token `--shadow-focus-ring`), icon-only có `aria-label`, nhóm có `role`.
5. **Thêm component dùng chung** → đặt trong `src/components/ui/`, thêm 1 dòng vào
   `src/app/(admin)/design-system/nav.ts`, rồi dựng trang tài liệu theo đúng khung
   Foundation → Elements → Props → Nên/Không nên.

### Ba cái bẫy đã gặp thật — đừng vấp lại

> **`<Button type>` mặc định là `"button"`, cố ý.** Mặc định của HTML là `submit`,
> nên một nút phụ đặt trong `<form>` sẽ submit form ngoài ý muốn — lỗi rất khó lần
> ra vì trông chẳng liên quan gì. Muốn submit thì khai rõ `type="submit"`.

> **Biến font phải nằm trên `<html>`, không phải `<body>`.** `--font-inter` khai ở
> `:root` mà trỏ vào `var(--font-inter-loaded)` do next/font đặt. Custom property
> được giải **ngay tại nơi khai báo** — nếu biến kia chỉ có ở `<body>` thì tại
> `:root` nó chưa tồn tại, `--font-inter` thành invalid, và giá trị invalid đó kế
> thừa xuống cả cây. Hậu quả: **toàn app im lặng rơi về font hệ thống, build vẫn
> xanh**. Đã dính bug này một lần. Kiểm bằng
> `getComputedStyle(document.body).fontFamily`, đừng tin vào code.

> **`StatCard`: mũi tên lên ≠ tin tốt.** `direction` (mũi tên) và `sentiment` (màu)
> là hai prop tách rời. "Task đang bị chặn +3" là mũi tên **lên** nhưng tin **xấu**.
> Buộc màu theo hướng mũi tên là dashboard tô xanh cho một con số đang hỏng.

> **Logo có 2 bản**: `logo.svg` (chữ đen) và `logo-dark.svg` (chữ trắng). Chữ
> "Nexus" là fill đen nên chìm vào nền dark — dùng sai bản là logo biến mất.
> `logo-icon.svg` không có fill đen nên chỉ cần 1 bản.

---

## 5. Trạng thái

Dữ liệu hiện lấy từ [`src/lib/mock.ts`](../src/lib/mock.ts) (mã hoá đúng kịch bản
`SEED-SCENARIO.md`), **chưa nối API**. Chủ đích: UI demo được trước khi có Postgres
→ nhánh UI và nhánh backend chạy song song. Khi API xong, thay `mock.ts` bằng
fetch — component không phải đổi.

*Liên quan: [`UI-INTEGRATION-PLAN.md`](./UI-INTEGRATION-PLAN.md) · [`SEED-SCENARIO.md`](./SEED-SCENARIO.md)*
