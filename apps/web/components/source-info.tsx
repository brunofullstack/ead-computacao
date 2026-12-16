import { formatLicense } from "@/lib/format";

interface Props {
  source: {
    originalUrl: string;
    author: string | null;
    institution: string | null;
    license: string | null;
  };
}

/** Credits are mandatory wherever third-party content is shown. */
export function SourceInfo({ source }: Props) {
  const host = new URL(source.originalUrl).hostname.replace("www.", "");
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      <dt className="font-medium">Autor</dt>
      <dd>{source.author ?? "não informado"}</dd>
      <dt className="font-medium">Instituição</dt>
      <dd>{source.institution ?? "não informada"}</dd>
      <dt className="font-medium">Licença</dt>
      <dd>{formatLicense(source.license)}</dd>
      <dt className="font-medium">Fonte</dt>
      <dd>
        <a href={source.originalUrl} className="link">
          Ver original em {host}
        </a>
      </dd>
    </dl>
  );
}
