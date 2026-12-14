import { env } from "@/lib/env";

interface EmailContent {
  button: { label: string; url: string };
  /** Small print under the button, plain text. */
  footnote?: string;
  heading: string;
  /** Paragraphs of plain text; they are HTML-escaped. */
  paragraphs: string[];
}

const esc = Bun.escapeHTML;

/**
 * An email's HTML in LN1's look: logo, heading, text, one button.
 * Tables and inline styles, since mail clients ignore most CSS.
 * Colors are Tailwind's: zinc-100 #f4f4f5, zinc-200 #e4e4e7, zinc-500 #71717a, zinc-900 #18181b.
 */
export function emailLayout({
  heading,
  paragraphs,
  button,
  footnote,
}: EmailContent) {
  const font =
    "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const text = paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-size:15px;line-height:24px;color:#18181b">${esc(p)}</p>`
    )
    .join("");
  const small = footnote
    ? `<p style="margin:24px 0 0;font-size:13px;line-height:20px;color:#71717a">${esc(footnote)}</p>`
    : "";
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(heading)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:${font}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 16px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #e4e4e7;border-radius:12px">
<tr><td style="padding:32px">
<img src="${env.appUrl}/icon-192.png" width="40" height="40" alt="LN1" style="display:block;border-radius:8px;margin-bottom:24px">
<h1 style="margin:0 0 16px;font-size:22px;line-height:30px;font-weight:600;color:#18181b">${esc(heading)}</h1>
${text}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:8px"><tr><td style="border-radius:8px;background:#18181b">
<a href="${esc(button.url)}" style="display:inline-block;padding:12px 20px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none">${esc(button.label)}</a>
</td></tr></table>
${small}
</td></tr>
</table>
<p style="margin:24px 0 0;font-size:12px;color:#71717a"><a href="${env.appUrl}" style="color:#71717a">ln1.one</a></p>
</td></tr>
</table>
</body></html>`;
}
