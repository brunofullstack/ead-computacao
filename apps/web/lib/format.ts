export function formatDuration(seconds: number) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ""}`;
}

const licenses: Record<string, string> = {
  youtube: "Licença padrão do YouTube",
  creativeCommon: "Creative Commons (CC BY)",
};

export function formatLicense(license: string | null) {
  return license ? (licenses[license] ?? license) : "não informada";
}

export const lessonTitle = (lesson: { title: string | null; position: number }) =>
  lesson.title ?? `Aula ${lesson.position}`;

/** A position in a video, as players show it: 2:05 or 1:02:05. */
export function formatClock(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  const [h, m, s] = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60];
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

const TIME_ZONE = "America/Sao_Paulo";
const numberFormat = new Intl.NumberFormat("pt-BR");
const dateFormat = new Intl.DateTimeFormat("pt-BR", { timeZone: TIME_ZONE, dateStyle: "short" });
const dateTimeFormat = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TIME_ZONE,
  dateStyle: "short",
  timeStyle: "short",
});
const shortDay = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});
const longDay = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

export const formatNumber = (n: number) => numberFormat.format(n);
export const formatDate = (date: Date) => dateFormat.format(date);
export const formatDateTime = (date: Date) => dateTimeFormat.format(date);

/** A calendar day given as YYYY-MM-DD: "15 de jun." or, in full, "seg., 15 de jun. de 2026". */
export function formatDay(day: string, style: "short" | "long" = "short") {
  const date = new Date(`${day}T12:00:00Z`);
  return (style === "short" ? shortDay : longDay).format(date);
}

/** How long ago, in words: "hoje", "ontem", "há 3 dias", "há 2 meses". */
export function formatAgo(date: Date, now = new Date()) {
  const days = Math.floor((now.getTime() - date.getTime()) / (24 * 60 * 60 * 1000));
  if (days <= 0) return "hoje";
  if (days === 1) return "ontem";
  if (days < 30) return `há ${days} dias`;
  const months = Math.floor(days / 30);
  if (months < 12) return months === 1 ? "há 1 mês" : `há ${months} meses`;
  const years = Math.floor(days / 365);
  return years <= 1 ? "há 1 ano" : `há ${years} anos`;
}

/** "1 aula", "2 aulas". */
export function plural(n: number, one: string, many: string) {
  return `${formatNumber(n)} ${n === 1 ? one : many}`;
}
