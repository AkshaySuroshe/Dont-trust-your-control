import { readFileSync, writeFileSync } from "node:fs";
const read = (p) => readFileSync("dist/" + p, "utf8");
const html = read("index.html")
  .replace(
    /<script [^>]*src="\.\/([^"]+)"><\/script>/,
    (_, p) =>
      '<script type="module">' +
      read(p).replaceAll("</script", "<\\/script") +
      "</script>",
  )
  .replace(
    /<link [^>]*href="\.\/([^"]+\.css)">/,
    (_, p) =>
      "<style>" +
      read(p).replace(
        /url\(\.\/([^)]+)\)/g,
        (_, font) =>
          "url(data:font/woff2;base64," +
          readFileSync("dist/assets/" + font).toString("base64") +
          ")",
      ) +
      "</style>",
  );
writeFileSync("PLAY.html", html);
