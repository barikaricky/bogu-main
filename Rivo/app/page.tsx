import { readFileSync } from "node:fs";
import { join } from "node:path";

const source = readFileSync(join(process.cwd(), "Main.dc.html"), "utf8");
const contentStart = source.indexOf("<x-dc>");
const contentEnd = source.lastIndexOf("</x-dc>");

if (contentStart === -1 || contentEnd === -1 || contentEnd <= contentStart) {
  throw new Error("Could not find the RIVO page content in Main.dc.html.");
}

const markup = source
  .slice(contentStart + "<x-dc>".length, contentEnd)
  .replace(/<helmet>[\s\S]*?<\/helmet>/i, "")
  .replace(
    /<a href="#"([^>]*)>(Choose Basic)<\/a>/,
    '<a href="/checkout?plan=basic"$1>$2</a>',
  )
  .replace(
    /<a href="#"([^>]*)>(Choose Best)<\/a>/,
    '<a href="/checkout?plan=best"$1>$2</a>',
  )
  .replace(
    /<a href="#"([^>]*)>(Choose Premium)<\/a>/,
    '<a href="/checkout?plan=premium"$1>$2</a>',
  );

export default function HomePage() {
  return <main dangerouslySetInnerHTML={{ __html: markup }} />;
}
