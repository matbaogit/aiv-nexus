/** Đổi ngày giữa ô date (ISO) và deadline_text (dd/mm/yyyy — BE resolve, CR-027).
    Dùng chung TaskFormModal (Kho Dữ Liệu) + FollowUpModal (Pulse) — CR-032/CR-034. */

/** ISO yyyy-mm-dd → dd/mm/yyyy. Rỗng → "". */
export const toDMY = (iso: string) => (iso ? iso.split("-").reverse().join("/") : "");

/** deadline_text "dd/mm/yyyy" (hoặc dd-mm-yyyy) → ISO cho ô date; text AI mơ hồ → "". */
export const dmyToISO = (dmy: string | null): string => {
  const m = (dmy ?? "").match(/(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (!m) return "";
  const [, d, mo, y] = m;
  return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
};
