"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import Button from "@/components/ui/button/Button";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";

export function BasicDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Mở hộp thoại</Button>
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Xác nhận thao tác"
        description="Mô tả ngắn nói rõ chuyện gì sắp xảy ra."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Thôi
            </Button>
            <Button onClick={() => setOpen(false)}>Đồng ý</Button>
          </>
        }
      />
    </>
  );
}

export function DangerDemo() {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Xoá dữ liệu
      </Button>
      {done && (
        <span className="text-theme-xs text-gray-400">Đã xoá (demo)</span>
      )}
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Làm lại từ đầu?"
        description="Mọi thao tác đã duyệt sẽ bị xoá. Bộ dữ liệu gốc thì giữ nguyên."
        footer={
          <>
            {/* "Thôi" đứng TRƯỚC → nó là phần tử focus đầu tiên. Lỡ Enter
                là không mất gì. */}
            <Button variant="outline" onClick={() => setOpen(false)}>
              Thôi
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setDone(true);
                setOpen(false);
              }}
            >
              Xoá và làm lại
            </Button>
          </>
        }
      />
    </>
  );
}

export function FormDemo() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("Xong 19/07 — chờ duyệt nội dung");
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Sửa giá trị
      </Button>
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Ghi vào hiện trạng"
        description="Giá trị này sẽ được ghi kèm nhật ký, truy được về người duyệt."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Thôi
            </Button>
            <Button onClick={() => setOpen(false)}>Duyệt và áp dụng</Button>
          </>
        }
      >
        <div>
          <Label htmlFor="m-v">Giá trị</Label>
          <Input
            id="m-v"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </div>
      </Modal>
    </>
  );
}

export function ForceChoiceDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Buộc phải chọn
      </Button>
      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        forceChoice
        title="Hai nguồn nói khác nhau"
        description="Escape và bấm nền đều không đóng — phải chọn một bên. Chỉ dùng khi thật sự không có lựa chọn 'để sau'."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Hội trường A
            </Button>
            <Button onClick={() => setOpen(false)}>Hội trường B</Button>
          </>
        }
      />
    </>
  );
}
