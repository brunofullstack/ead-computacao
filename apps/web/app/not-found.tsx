import Link from "next/link";

export default function NotFound() {
  return (
    <div className="prose">
      <h1>Página não encontrada</h1>
      <p>
        O endereço pode ter mudado.{" "}
        <Link href="/grade" className="link">
          Ver a grade
        </Link>
      </p>
    </div>
  );
}
