import fs from "node:fs";
import path from "node:path";

const manifestPath = path.resolve(
  process.cwd(),
  ".amplify/deployment-manifest.json",
);

if (!fs.existsSync(manifestPath)) {
  process.exit(0);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
if (!Array.isArray(manifest.routes)) {
  process.exit(0);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getArtifactExtensions(route) {
  if (
    !route ||
    route.target?.kind !== "compute" ||
    Object.keys(route).some((key) => key !== "source" && key !== "target")
  ) {
    return null;
  }

  const prefix = "^/(?:";
  const suffix = ")/?$";
  if (!route.source.startsWith(prefix) || !route.source.endsWith(suffix)) {
    return null;
  }

  const alternatives = route.source.slice(prefix.length, -suffix.length).split("|");
  const extensions = new Set();

  for (const alternative of alternatives) {
    const literal = alternative.replace(/\\(.)/g, "$1");
    if (/[()[\]*+?^|{}]/.test(literal)) {
      return null;
    }
    const dot = literal.lastIndexOf(".");
    if (dot === -1) {
      return null;
    }
    const extension = literal.slice(dot + 1);
    if (!/^[A-Za-z0-9]+$/.test(extension)) {
      return null;
    }
    extensions.add(extension);
  }

  return extensions.size > 0 ? extensions : null;
}

const keptRoutes = [];
const extensions = new Set();
let removed = 0;

for (const route of manifest.routes) {
  const routeExtensions = getArtifactExtensions(route);
  if (routeExtensions) {
    removed += 1;
    for (const extension of routeExtensions) {
      extensions.add(extension);
    }
  } else {
    keptRoutes.push(route);
  }
}

if (removed === 0) {
  process.exit(0);
}

const catchAllIndex = keptRoutes.findIndex(
  (route) => route.source === "^/.*$" && route.fallback?.kind === "compute",
);

const artifactRule = {
  source: `^/(?!_next/).+\\.(?:${Array.from(extensions)
    .sort((a, b) => a.localeCompare(b))
    .map(escapeRegExp)
    .join("|")})/?$`,
  target: { kind: "compute", computeName: "default" },
};

if (catchAllIndex === -1) {
  keptRoutes.push(artifactRule);
} else {
  keptRoutes.splice(catchAllIndex, 0, artifactRule);
}

manifest.routes = keptRoutes;
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(
  `[amplify-fix] Replaced ${removed} prerender artifact route(s) with one extension rule (${Array.from(extensions).sort((a, b) => a.localeCompare(b)).join(", ")}).`,
);
