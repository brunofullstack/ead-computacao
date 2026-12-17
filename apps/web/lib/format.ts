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
