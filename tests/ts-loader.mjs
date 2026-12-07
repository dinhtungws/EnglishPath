import { existsSync } from "node:fs";
import { register } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

/** Cho phép Node test runner resolve import nội bộ không ghi đuôi ".ts". */
register(
  "data:text/javascript," +
    encodeURIComponent(`
      import { existsSync } from "node:fs";
      import { fileURLToPath, pathToFileURL } from "node:url";
      import path from "node:path";

      export async function resolve(specifier, context, nextResolve) {
        if ((specifier.startsWith("./") || specifier.startsWith("../")) && !specifier.endsWith(".ts") && !specifier.endsWith(".js") && context.parentURL) {
          const base = path.dirname(fileURLToPath(context.parentURL));
          const candidate = path.resolve(base, specifier + ".ts");
          if (existsSync(candidate)) {
            return nextResolve(pathToFileURL(candidate).href, context);
          }
        }
        return nextResolve(specifier, context);
      }
    `),
  pathToFileURL(fileURLToPath(import.meta.url)),
);
