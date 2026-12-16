import Link from "next/link";
import { Checkbox } from "./form";

export function ConsentFields() {
  return (
    <>
      <Checkbox name="acceptTerms">
        Li e aceito os{" "}
        <Link href="/termos" target="_blank" className="link">
          termos de uso
        </Link>{" "}
        e a{" "}
        <Link href="/privacidade" target="_blank" className="link">
          política de privacidade
        </Link>{" "}
        (abrem em nova aba).
      </Checkbox>
      <Checkbox name="isAdult">Declaro que tenho 18 anos ou mais.</Checkbox>
    </>
  );
}
