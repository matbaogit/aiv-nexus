"use client";

import { useState } from "react";
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Checkbox from "@/components/form/input/Checkbox";
import Radio from "@/components/form/input/Radio";
import Select from "@/components/form/Select";
import MultiSelect from "@/components/form/MultiSelect";
import FileInput from "@/components/form/input/FileInput";
import Switch from "@/components/form/switch/Switch";
import PhoneInput from "@/components/form/group-input/PhoneInput";
import Dropzone from "@/components/form/Dropzone";
import Button from "@/components/ui/button/Button";
import { EnvelopeIcon, CopyIcon } from "@/icons";

const TEAMS = [
  { value: "design", label: "Design & Content" },
  { value: "marketing", label: "Marketing" },
  { value: "ops", label: "Operations" },
  { value: "partnership", label: "Partnership" },
];

export function InputDemo() {
  return (
    <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2">
      <div>
        <Label htmlFor="d-1">Tên task</Label>
        <Input id="d-1" placeholder="Thiết kế poster" />
      </div>
      <div>
        <Label htmlFor="d-2">Hạn</Label>
        <Input id="d-2" type="date" />
      </div>
      <div>
        <Label htmlFor="d-3">Giờ họp</Label>
        <Input id="d-3" type="time" />
      </div>
      <div>
        <Label htmlFor="d-4">Số lượng in</Label>
        <Input id="d-4" type="number" placeholder="120" />
      </div>
    </div>
  );
}

export function StatesDemo() {
  return (
    <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-3">
      <div>
        <Label htmlFor="s-1">Lỗi</Label>
        <Input id="s-1" defaultValue="ngoc@" error hint="Email không hợp lệ." />
      </div>
      <div>
        <Label htmlFor="s-2">Hợp lệ</Label>
        <Input
          id="s-2"
          defaultValue="ngoc@aiv.org"
          success
          hint="Email hợp lệ."
        />
      </div>
      <div>
        <Label htmlFor="s-3">Khoá</Label>
        <Input id="s-3" defaultValue="Không sửa được" disabled />
      </div>
    </div>
  );
}

export function SelectDemo() {
  const [team, setTeam] = useState("");
  return (
    <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2">
      <div>
        <Label>Team phụ trách</Label>
        <Select options={TEAMS} placeholder="Chọn team" onChange={setTeam} />
        <p className="mt-1.5 text-theme-xs text-gray-400">
          Đang chọn: {team || "—"}
        </p>
      </div>
      <div>
        <MultiSelect
          label="Team bị ảnh hưởng"
          options={TEAMS.map((t) => ({ value: t.value, text: t.label }))}
          defaultSelected={["marketing"]}
        />
      </div>
    </div>
  );
}

export function TextAreaDemo() {
  const [v, setV] = useState("");
  return (
    <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2">
      <div>
        <Label>Update thô</Label>
        <TextArea
          rows={4}
          placeholder="Dán update của team vào đây..."
          value={v}
          onChange={setV}
        />
      </div>
      <div>
        <Label>Có lỗi</Label>
        <TextArea rows={4} error hint="Nội dung không được để trống." />
      </div>
    </div>
  );
}

export function GroupInputDemo() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2">
      <div>
        <Label>Email — icon đứng trước</Label>
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
            <EnvelopeIcon />
          </span>
          <Input placeholder="ngoc@aiv.org" className="pl-11" />
        </div>
      </div>

      <div>
        <Label>Điện thoại — có mã vùng</Label>
        <PhoneInput
          countries={[
            { code: "VN", label: "+84" },
            { code: "US", label: "+1" },
            { code: "GB", label: "+44" },
          ]}
          placeholder="912 345 678"
        />
      </div>

      <div className="sm:col-span-2">
        <Label>Link — có nút sao chép</Label>
        <div className="relative">
          <Input defaultValue="https://aiv-nexus.local/pulse" className="pr-24" />
          <button
            type="button"
            onClick={() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="absolute right-1.5 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-1.5 text-theme-xs font-medium text-gray-700 outline-hidden transition-colors hover:bg-gray-200 focus-visible:shadow-focus-ring dark:bg-white/[0.06] dark:text-gray-300"
          >
            <CopyIcon className="h-3.5 w-3.5" />
            {copied ? "Đã chép" : "Chép"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function CheckboxDemo() {
  const [a, setA] = useState(false);
  const [b, setB] = useState(true);
  return (
    <div className="flex flex-wrap items-center gap-8">
      <Checkbox label="Mặc định" checked={a} onChange={setA} />
      <Checkbox label="Đang chọn" checked={b} onChange={setB} />
      <Checkbox label="Khoá" checked={false} disabled onChange={() => {}} />
      <Checkbox label="Khoá + đang chọn" checked disabled onChange={() => {}} />
    </div>
  );
}

export function RadioDemo() {
  const [v, setV] = useState("staff");
  return (
    <div className="flex flex-wrap items-center gap-8">
      <Radio
        id="r-1"
        name="role"
        value="staff"
        label="Staff"
        checked={v === "staff"}
        onChange={setV}
      />
      <Radio
        id="r-2"
        name="role"
        value="volunteer"
        label="Volunteer"
        checked={v === "volunteer"}
        onChange={setV}
      />
      <Radio
        id="r-3"
        name="role"
        value="other"
        label="Khoá"
        checked={false}
        disabled
        onChange={() => {}}
      />
    </div>
  );
}

export function SwitchDemo() {
  return (
    <div className="flex flex-wrap items-center gap-8">
      <Switch label="Mặc định" />
      <Switch label="Đang bật" defaultChecked />
      <Switch label="Trung tính" defaultChecked color="gray" />
      <Switch label="Khoá" disabled />
    </div>
  );
}

export function FileDemo() {
  return (
    <div className="w-full max-w-md">
      <Label>Chọn file</Label>
      <FileInput />
    </div>
  );
}

export function DropzoneDemo() {
  return (
    <Dropzone
      accept="image/png,image/jpeg,image/webp,image/svg+xml"
      multiple
      maxSize={2 * 1024 * 1024}
      hint="PNG, JPG, WebP hoặc SVG — tối đa 2MB mỗi file"
    />
  );
}

export function FullFormDemo() {
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [role, setRole] = useState("volunteer");
  const [agree, setAgree] = useState(false);

  return (
    <form
      className="w-full space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setSubmitted(
          `Đã submit: ${fd.get("name") || "(trống)"} · ${role} · đồng ý=${agree}`,
        );
      }}
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="f-name">Họ tên</Label>
          <Input id="f-name" name="name" placeholder="Nguyễn Thị Ngọc" />
        </div>
        <div>
          <Label htmlFor="f-email">Email</Label>
          <Input id="f-email" name="email" type="email" placeholder="ngoc@aiv.org" />
        </div>
      </div>

      <div>
        <Label>Vai trò</Label>
        <div className="flex flex-wrap gap-6 pt-1">
          <Radio
            id="f-r1"
            name="role"
            value="volunteer"
            label="Volunteer"
            checked={role === "volunteer"}
            onChange={setRole}
          />
          <Radio
            id="f-r2"
            name="role"
            value="staff"
            label="Staff"
            checked={role === "staff"}
            onChange={setRole}
          />
        </div>
      </div>

      <Checkbox
        label="Tôi xác nhận thông tin trên là đúng"
        checked={agree}
        onChange={setAgree}
      />

      <div className="flex flex-wrap gap-3">
        {/* type="submit" khai RÕ — Button mặc định là "button" */}
        <Button type="submit" disabled={!agree}>
          Lưu thay đổi
        </Button>
        <Button type="button" variant="outline" onClick={() => setSubmitted(null)}>
          Huỷ
        </Button>
      </div>

      {submitted && (
        <p className="text-theme-xs text-success-600 dark:text-success-400">
          {submitted}
        </p>
      )}
    </form>
  );
}
