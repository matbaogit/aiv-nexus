import type { Metadata } from "next";
import ComponentCard from "@/components/common/ComponentCard";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import {
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  CardMeta,
} from "@/components/ui/card/Card";
import StatCard from "@/components/ui/card/StatCard";
import Sparkline from "@/components/ui/card/Sparkline";
import { ChatIcon, TimeIcon, CalenderIcon, ArrowRightIcon } from "@/icons";
import { DocHeader, DocSection, PropsTable, DoDont } from "../_components/Doc";

export const metadata: Metadata = {
  title: "Cards · AIV Design System",
};

export default function CardsPage() {
  return (
    <>
      <DocHeader
        title="Cards"
        intro="Khối gom nội dung liên quan. Card là ranh giới — thứ trong cùng một card phải thuộc về nhau."
        source="src/components/ui/card/Card.tsx · StatCard.tsx · Sparkline.tsx"
      />

      {/* ── FOUNDATION ─────────────────────────────────────────── */}
      <div className="mb-4 border-b border-gray-200 pb-2 dark:border-gray-800">
        <h2 className="text-theme-xs font-semibold uppercase tracking-wide text-brand-500">
          Foundation
        </h2>
      </div>

      <DocSection
        title="Cấu tạo"
        desc="Ghép từ Card + CardHeader/CardBody/CardFooter thay vì nhồi hết vào props — card trong sản phẩm quá khác nhau để nhét vừa một API cứng."
      >
        <pre className="w-full overflow-x-auto rounded-xl bg-gray-50 p-4 text-theme-xs leading-relaxed text-gray-700 dark:bg-black/20 dark:text-gray-300">
          {`<Card>                          rounded-2xl · border · bg-white
  <CardHeader title desc action />   px-5 pt-5
  <CardBody>…</CardBody>             px-5 py-4
  <CardFooter>                       border-t · px-5 py-3
    <CardMeta icon>8</CardMeta>      siêu dữ liệu: bình luận, hạn, người làm
  </CardFooter>
</Card>`}
        </pre>
      </DocSection>

      <DocSection
        title="Bo góc theo tầng"
        desc="Khối càng ở ngoài, bo càng lớn. Card 2xl bọc khối xl bọc nút lg — sai thứ tự là góc trong trông như bị lồi ra."
      >
        <div className="w-full rounded-2xl border-2 border-dashed border-brand-500/40 p-4">
          <p className="mb-2 text-theme-xs text-brand-500">Card · rounded-2xl (16px)</p>
          <div className="rounded-xl border-2 border-dashed border-brand-500/40 p-4">
            <p className="mb-2 text-theme-xs text-brand-500">
              Khối trong · rounded-xl (12px)
            </p>
            <Button size="sm">Nút · rounded-lg (8px)</Button>
          </div>
        </div>
      </DocSection>

      <DocSection
        title="Tone"
        desc="Mặc định là default. Chỉ tô màu khi thứ trong card thật sự cần chú ý — tô hết thì chẳng card nào nổi."
      >
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(["default", "brand", "success", "warning", "error"] as const).map(
            (t) => (
              <Card key={t} tone={t}>
                <CardBody>
                  <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">
                    tone=&quot;{t}&quot;
                  </p>
                </CardBody>
              </Card>
            ),
          )}
        </div>
      </DocSection>

      {/* ── ELEMENTS ───────────────────────────────────────────── */}
      <div className="mb-4 mt-10 border-b border-gray-200 pb-2 dark:border-gray-800">
        <h2 className="text-theme-xs font-semibold uppercase tracking-wide text-brand-500">
          Elements
        </h2>
      </div>

      <DocSection
        title="StatCard — thẻ số liệu"
        desc="Một con số + xu hướng. Đang chạy thật ở Operations Pulse."
        code={`<StatCard
  label="Design & Content"
  value={42}
  trend={[78, 76, 74, 70, 61, 52, 42]}
  tone="error"
  delta={{ value: "-36", direction: "down", sentiment: "negative", note: "7 ngày qua" }}
  action={<Badge color="error" size="sm">im lặng</Badge>}
/>`}
      >
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard
            label="Design & Content"
            value={42}
            trend={[78, 76, 74, 70, 61, 52, 42]}
            tone="error"
            delta={{
              value: "-36",
              direction: "down",
              sentiment: "negative",
              note: "7 ngày qua",
            }}
            action={
              <Badge color="error" size="sm">
                im lặng
              </Badge>
            }
          />
          <StatCard
            label="Partnership"
            value={80}
            trend={[74, 75, 76, 78, 79, 79, 80]}
            tone="success"
            delta={{
              value: "+6",
              direction: "up",
              sentiment: "positive",
              note: "7 ngày qua",
            }}
          />
          <StatCard
            label="Task đã tách"
            sublabel="/ tuần"
            value="18"
            trend={[4, 6, 5, 9, 12, 15, 18]}
            tone="brand"
            delta={{
              value: "+20%",
              direction: "up",
              sentiment: "positive",
              note: "so với tuần trước",
            }}
          />
          <StatCard
            label="Task đang bị chặn"
            value="3"
            trend={[0, 0, 1, 1, 2, 3, 3]}
            tone="warning"
            delta={{
              value: "+3",
              direction: "up",
              sentiment: "negative",
              note: "so với tuần trước",
            }}
          />
        </div>
      </DocSection>

      <DocSection
        title="⚠ Mũi tên lên ≠ tin tốt"
        desc="Chỗ dễ sai nhất của thẻ số liệu."
      >
        <div className="w-full">
          <div className="rounded-xl border border-warning-500/40 bg-warning-50 p-4 dark:bg-warning-500/10">
            <p className="text-theme-sm text-gray-700 dark:text-gray-300">
              <code>direction</code> (mũi tên) và <code>sentiment</code> (màu) là{" "}
              <strong>hai prop tách rời — cố ý</strong>. Nhiều dashboard buộc màu
              theo hướng mũi tên: lên là xanh, xuống là đỏ. Nhìn thẻ{" "}
              <strong>“Task đang bị chặn +3”</strong> ở trên: mũi tên{" "}
              <strong>lên</strong> nhưng đó là tin <strong>xấu</strong>. Buộc màu
              theo hướng là dashboard tô xanh cho một con số đang hỏng — nó nói
              dối đúng vào lúc cần nói thật nhất.
            </p>
          </div>
        </div>
      </DocSection>

      <DocSection
        title="Sparkline"
        desc="SVG thuần, không kéo thêm lib chart. Không trục, không tooltip — cố ý: nó chỉ trả lời “đang lên hay đang xuống”, muốn đọc số thì đã có con số to bên cạnh."
        code={`<Sparkline data={[78, 76, 74, 70, 61, 52, 42]} color="var(--color-error-500)" />`}
      >
        <div className="flex flex-wrap items-center gap-8">
          <div className="text-center">
            <Sparkline
              data={[78, 76, 74, 70, 61, 52, 42]}
              color="var(--color-error-500)"
            />
            <p className="mt-1 text-theme-xs text-gray-400">đang rơi</p>
          </div>
          <div className="text-center">
            <Sparkline
              data={[74, 75, 76, 78, 79, 79, 80]}
              color="var(--color-success-500)"
            />
            <p className="mt-1 text-theme-xs text-gray-400">đang lên</p>
          </div>
          <div className="text-center">
            <Sparkline
              data={[60, 60, 60, 60]}
              color="var(--color-gray-400)"
            />
            <p className="mt-1 text-theme-xs text-gray-400">phẳng</p>
          </div>
        </div>
      </DocSection>

      <DocSection
        title="Card có chân"
        desc="Chân card tách siêu dữ liệu (số bình luận, hạn, người làm) khỏi nội dung bằng một đường kẻ."
        code={`<Card interactive>
  <CardHeader title="Thiết kế poster" desc="…" action={<Badge>Design</Badge>} />
  <CardFooter>
    <CardMeta icon={<ChatIcon />}>8</CardMeta>
    <CardMeta icon={<CalenderIcon />} className="ml-auto">20/07</CardMeta>
  </CardFooter>
</Card>`}
      >
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
          <Card interactive>
            <CardHeader
              title="Thiết kế poster"
              desc="Poster chính cho workshop 15/08, kèm bản in A2."
              action={
                <Badge color="primary" variant="light" size="sm">
                  Design
                </Badge>
              }
            />
            <CardBody>
              <div className="flex items-center gap-2">
                <Badge color="error" size="sm">
                  đang chặn 3 task
                </Badge>
                <Badge color="primary" variant="light" size="sm">
                  volunteer
                </Badge>
              </div>
            </CardBody>
            <CardFooter>
              <CardMeta icon={<ChatIcon className="h-4 w-4" />}>8</CardMeta>
              <CardMeta icon={<TimeIcon className="h-4 w-4" />}>
                im lặng 3 ngày
              </CardMeta>
              <CardMeta
                icon={<CalenderIcon className="h-4 w-4" />}
                className="ml-auto font-medium text-error-500"
              >
                còn 2 ngày
              </CardMeta>
            </CardFooter>
          </Card>

          <Card interactive>
            <CardHeader
              title="Gửi proposal sponsor"
              desc="Cần poster kèm theo trước khi gửi."
              action={
                <Badge color="light" size="sm">
                  Partnership
                </Badge>
              }
            />
            <CardBody>
              <div className="flex items-center gap-2">
                <Badge color="warning" size="sm">
                  đang chờ
                </Badge>
              </div>
            </CardBody>
            <CardFooter>
              <CardMeta icon={<ChatIcon className="h-4 w-4" />}>3</CardMeta>
              <CardMeta
                icon={<CalenderIcon className="h-4 w-4" />}
                className="ml-auto"
              >
                23/07
              </CardMeta>
            </CardFooter>
          </Card>
        </div>
      </DocSection>

      <DocSection
        title="Card bấm được"
        desc="interactive bật hiệu ứng nhấc lên khi hover. Chỉ bật khi CẢ card là link — hover mà bấm không ra gì là lừa người dùng."
        code={`<Link href="/pulse">
  <Card interactive>…</Card>
</Link>`}
      >
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
          <Card interactive>
            <CardBody>
              <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">
                interactive — rê chuột thử
              </p>
              <p className="mt-1 text-theme-xs text-gray-400">
                nhấc lên + viền brand
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <p className="text-theme-sm font-medium text-gray-800 dark:text-white/90">
                mặc định — không phản ứng
              </p>
              <p className="mt-1 text-theme-xs text-gray-400">
                dùng khi card chỉ để đọc
              </p>
            </CardBody>
          </Card>
        </div>
      </DocSection>

      <DocSection
        title="Card nhấn mạnh"
        desc="Alert HIGH ở Pulse. Dùng tone + viền dày cho thứ thật sự cần chú ý."
      >
        <div className="w-full">
          <Card tone="error" className="border-2">
            <CardBody>
              <div className="flex flex-wrap items-center gap-2">
                <Badge color="error">severity: HIGH</Badge>
                <Badge color="light" size="sm">
                  Rule 1 · STALE_NEAR_DEADLINE
                </Badge>
              </div>
              <h3 className="mt-3 text-lg font-semibold text-gray-800 dark:text-white/90">
                Thiết kế poster — im lặng 3 ngày, đang chặn 3 task
              </h3>
              <div className="mt-4">
                <Button size="sm" variant="outline" endIcon={<ArrowRightIcon />}>
                  Tạo follow-up
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>
      </DocSection>

      <DocSection
        title="ComponentCard"
        desc="Panel có tiêu đề + đường kẻ + ruột. Dựng trên Card nên chỉ có một kiểu card trong cả hệ."
        code={`<ComponentCard title="PasteBox" desc="Dán update vào đây">
  …
</ComponentCard>`}
      >
        <div className="w-full">
          <ComponentCard
            title="PasteBox"
            desc="Dán update hoặc biên bản họp vào đây"
          >
            <p className="text-theme-sm text-gray-500 dark:text-gray-400">
              Nội dung panel nằm ở đây.
            </p>
          </ComponentCard>
        </div>
      </DocSection>

      <DocSection title="Props — Card">
        <div className="w-full">
          <PropsTable
            rows={[
              {
                prop: "tone",
                type: '"default" | "brand" | "success" | "warning" | "error"',
                def: '"default"',
                desc: "Viền + nền phớt. Chỉ tô khi thật sự cần chú ý",
              },
              {
                prop: "interactive",
                type: "boolean",
                def: "false",
                desc: "Nhấc lên khi hover — chỉ bật khi cả card bấm được",
              },
              { prop: "className", type: "string", desc: "Class thêm" },
            ]}
          />
        </div>
      </DocSection>

      <DocSection title="Props — StatCard">
        <div className="w-full">
          <PropsTable
            rows={[
              { prop: "label", type: "string", desc: "Bắt buộc — tên chỉ số" },
              {
                prop: "sublabel",
                type: "string",
                desc: "Đơn vị/kỳ, hiện mờ sau label — vd “/ ngày”",
              },
              { prop: "value", type: "ReactNode", desc: "Bắt buộc — con số" },
              {
                prop: "delta",
                type: "{ value, direction, sentiment, note? }",
                desc: "direction = mũi tên · sentiment = màu. Hai thứ tách rời",
              },
              {
                prop: "trend",
                type: "number[]",
                desc: "Dãy số cho sparkline, cũ → mới. Tối thiểu 2 điểm",
              },
              {
                prop: "tone",
                type: '"brand" | "success" | "warning" | "error"',
                def: '"brand"',
                desc: "Màu sparkline",
              },
              { prop: "action", type: "ReactNode", desc: "Góc phải — badge, menu" },
            ]}
          />
        </div>
      </DocSection>

      <DocSection title="Nên / Không nên">
        <div className="w-full">
          <DoDont
            dos={[
              "Một card = một ý. Tiêu đề nói được nó chứa gì",
              "Siêu dữ liệu (bình luận, hạn) xuống CardFooter, đừng trộn vào nội dung",
              "sentiment chọn theo tin tốt/xấu, không theo hướng mũi tên",
              "Card bấm được thì cả card là link, không phải chỉ mỗi tiêu đề",
            ]}
            donts={[
              "Nhồi nhiều chủ đề rời nhau vào một card",
              "Lồng Card trong Card — dùng khối rounded-xl bên trong",
              "Tô tone màu cho card thường, để dành cho severity thật",
              "interactive mà bấm không ra gì — hover nhấc lên là hứa hẹn có chỗ để đi",
            ]}
          />
        </div>
      </DocSection>
    </>
  );
}
