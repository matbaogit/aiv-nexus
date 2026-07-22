"use client";

import { useState } from "react";
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Checkbox from "@/components/form/input/Checkbox";
import Radio from "@/components/form/input/Radio";
import Select from "@/components/form/Select";
import Button from "@/components/ui/button/Button";
import { Card, CardHeader, CardBody, CardFooter } from "@/components/ui/card/Card";
import { EnvelopeIcon, LockIcon, UserIcon } from "@/icons";

/** 1 · Form cơ bản — một việc, một nút. */
export function BasicForm() {
  const [done, setDone] = useState(false);
  return (
    <Card className="w-full max-w-md">
      <CardHeader title="Form cơ bản" desc="Một việc duy nhất." />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setDone(true);
        }}
      >
        <CardBody className="space-y-4">
          <div>
            <Label htmlFor="b-1">Tên task</Label>
            <Input id="b-1" placeholder="Thiết kế poster" />
          </div>
        </CardBody>
        <CardFooter>
          <Button type="submit" size="sm">
            Tạo task
          </Button>
          {done && (
            <span className="text-theme-xs text-success-600 dark:text-success-400">
              Đã submit
            </span>
          )}
        </CardFooter>
      </form>
    </Card>
  );
}

/** 2 · Form liên hệ — hai cột cho tên, một cột cho phần còn lại. */
export function ContactForm() {
  const [subject, setSubject] = useState("");
  return (
    <Card className="w-full">
      <CardHeader title="Form liên hệ" desc="Gửi câu hỏi tới ban tổ chức." />
      <form onSubmit={(e) => e.preventDefault()}>
        <CardBody className="space-y-5">
          {/* Họ và tên tách 2 cột: hai ô ngắn, xếp dọc thì phí chỗ và dài dòng */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="c-1">Họ</Label>
              <Input id="c-1" placeholder="Nguyễn" />
            </div>
            <div>
              <Label htmlFor="c-2">Tên</Label>
              <Input id="c-2" placeholder="Ngọc" />
            </div>
          </div>
          <div>
            <Label htmlFor="c-3">Email</Label>
            <Input id="c-3" type="email" placeholder="ngoc@aiv.org" />
          </div>
          <div>
            <Label>Chủ đề</Label>
            <Select
              options={[
                { value: "task", label: "Hỏi về task" },
                { value: "venue", label: "Hỏi về địa điểm" },
                { value: "sponsor", label: "Hỏi về tài trợ" },
                { value: "other", label: "Khác" },
              ]}
              placeholder="Chọn chủ đề"
              onChange={setSubject}
            />
          </div>
          <div>
            <Label>Nội dung</Label>
            <TextArea rows={4} placeholder="Viết câu hỏi của bạn..." />
          </div>
        </CardBody>
        <CardFooter>
          <Button type="submit" size="sm" disabled={!subject}>
            Gửi
          </Button>
          <span className="text-theme-xs text-gray-400">
            {subject ? "" : "Chọn chủ đề trước đã"}
          </span>
        </CardFooter>
      </form>
    </Card>
  );
}

/** 3 · Form đăng nhập — ô nhập có icon. */
export function IconForm() {
  const [remember, setRemember] = useState(true);
  return (
    <Card className="w-full max-w-md">
      <CardHeader title="Form có icon" desc="Icon làm rõ loại dữ liệu." />
      <form onSubmit={(e) => e.preventDefault()}>
        <CardBody className="space-y-5">
          <div>
            <Label htmlFor="i-1">Họ tên</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                <UserIcon />
              </span>
              <Input id="i-1" placeholder="Nguyễn Thị Ngọc" className="pl-11" />
            </div>
          </div>
          <div>
            <Label htmlFor="i-2">Email</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                <EnvelopeIcon />
              </span>
              <Input id="i-2" type="email" placeholder="ngoc@aiv.org" className="pl-11" />
            </div>
          </div>
          <div>
            <Label htmlFor="i-3">Mật khẩu</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                <LockIcon />
              </span>
              <Input id="i-3" type="password" placeholder="••••••••" className="pl-11" />
            </div>
          </div>
          <Checkbox label="Ghi nhớ đăng nhập" checked={remember} onChange={setRemember} />
        </CardBody>
        <CardFooter>
          <Button type="submit" size="sm" fullWidth>
            Tạo tài khoản
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

/** 4 · Form nhiều phần — chia nhóm bằng tiêu đề + đường kẻ. */
export function SectionedForm() {
  const [gender, setGender] = useState("female");
  const [membership, setMembership] = useState("volunteer");

  return (
    <Card className="w-full">
      <CardHeader
        title="Form nhiều phần"
        desc="Form dài thì chia nhóm — 12 ô liền một mạch không ai điền nổi."
      />
      <form onSubmit={(e) => e.preventDefault()}>
        <CardBody className="space-y-8">
          <section>
            <h4 className="mb-4 text-theme-sm font-semibold text-gray-800 dark:text-white/90">
              Thông tin cá nhân
            </h4>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="p-1">Họ</Label>
                <Input id="p-1" placeholder="Nguyễn" />
              </div>
              <div>
                <Label htmlFor="p-2">Tên</Label>
                <Input id="p-2" placeholder="Ngọc" />
              </div>
              <div>
                <Label htmlFor="p-3">Ngày sinh</Label>
                <Input id="p-3" type="date" />
              </div>
              <div>
                <Label>Team</Label>
                <Select
                  options={[
                    { value: "design", label: "Design & Content" },
                    { value: "marketing", label: "Marketing" },
                    { value: "ops", label: "Operations" },
                  ]}
                  placeholder="Chọn team"
                  onChange={() => {}}
                />
              </div>
            </div>
            <div className="mt-5">
              <Label>Giới tính</Label>
              <div className="flex flex-wrap gap-6 pt-1">
                {[
                  { v: "female", l: "Nữ" },
                  { v: "male", l: "Nam" },
                  { v: "other", l: "Khác" },
                ].map((g) => (
                  <Radio
                    key={g.v}
                    id={`g-${g.v}`}
                    name="gender"
                    value={g.v}
                    label={g.l}
                    checked={gender === g.v}
                    onChange={setGender}
                  />
                ))}
              </div>
            </div>
          </section>

          <section className="border-t border-gray-100 pt-6 dark:border-gray-800">
            <h4 className="mb-4 text-theme-sm font-semibold text-gray-800 dark:text-white/90">
              Liên hệ
            </h4>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="a-1">Địa chỉ</Label>
                <Input id="a-1" placeholder="Số nhà, đường" />
              </div>
              <div>
                <Label htmlFor="a-2">Thành phố</Label>
                <Input id="a-2" placeholder="Hà Nội" />
              </div>
              <div>
                <Label htmlFor="a-3">Mã bưu chính</Label>
                <Input id="a-3" placeholder="100000" />
              </div>
            </div>
          </section>

          <section className="border-t border-gray-100 pt-6 dark:border-gray-800">
            <h4 className="mb-4 text-theme-sm font-semibold text-gray-800 dark:text-white/90">
              Vai trò
            </h4>
            <div className="flex flex-wrap gap-6">
              <Radio
                id="m-1"
                name="membership"
                value="volunteer"
                label="Volunteer"
                checked={membership === "volunteer"}
                onChange={setMembership}
              />
              <Radio
                id="m-2"
                name="membership"
                value="staff"
                label="Staff"
                checked={membership === "staff"}
                onChange={setMembership}
              />
            </div>
          </section>
        </CardBody>

        <CardFooter>
          <Button type="submit" size="sm">
            Lưu thay đổi
          </Button>
          <Button type="button" size="sm" variant="outline">
            Huỷ
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
