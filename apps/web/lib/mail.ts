import "server-only";
import { createTransport } from "nodemailer";
import { getEnv } from "./env";
import { site } from "./site";

/** Plain text only: user names need no escaping and no tracking is possible. */
export async function sendMail(to: string, subject: string, lines: string[]) {
  const { SMTP_URL, MAIL_FROM } = getEnv();
  await createTransport(SMTP_URL).sendMail({
    from: MAIL_FROM,
    to,
    subject: `${subject} | ${site.name}`,
    text: [...lines, `Equipe ${site.name}`].join("\n\n"),
  });
}
