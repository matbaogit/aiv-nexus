import type { ReactNode } from "react";
import { Card, CardHeader } from "@/components/ui/card/Card";

interface ComponentCardProps {
  title: string;
  children: ReactNode;
  className?: string;
  desc?: string;
}

/**
 * Card có tiêu đề + đường kẻ + ruột — dạng panel dùng nhiều nhất trong sản phẩm.
 *
 * Dựng trên <Card> chứ không tự vẽ lại viền/nền: trước đây đây là card thứ hai
 * có style riêng, nên sửa bo góc hay màu viền phải nhớ sửa hai chỗ — kiểu gì
 * cũng có ngày lệch. Giờ chỉ còn một nguồn.
 */
export default function ComponentCard({
  title,
  children,
  className = "",
  desc = "",
}: ComponentCardProps) {
  return (
    <Card className={className}>
      <CardHeader title={title} desc={desc || undefined} className="pb-5" />
      <div className="border-t border-gray-100 p-4 dark:border-gray-800 sm:p-6">
        <div className="space-y-6">{children}</div>
      </div>
    </Card>
  );
}
