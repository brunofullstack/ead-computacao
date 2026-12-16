import Link from "next/link";
import { Fragment } from "react";

export function DisciplineLinks({ items }: { items: { slug: string; name: string }[] }) {
  return items.map((d, i) => (
    <Fragment key={d.slug}>
      {i > 0 && (i === items.length - 1 ? " e " : ", ")}
      <Link href={`/disciplinas/${d.slug}`} className="link">
        {d.name}
      </Link>
    </Fragment>
  ));
}
