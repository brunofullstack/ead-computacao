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
