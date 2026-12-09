// `npm run dev`: checks Node.js and uv, installs what's missing, starts the
// backend and the frontend together, and opens the dashboard in the browser.
//
// Until the installs are done this file uses only Node's built-ins, so it can
// run on a fresh checkout. `concurrently` and `open` are loaded afterwards.

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const apiPort = Number(process.env.ACCOUNTABLE_API_PORT ?? 8000);
const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173);
const host = "127.0.0.1";

const NODE_URL = "https://nodejs.org/en/download";
const UV_URL = "https://docs.astral.sh/uv/getting-started/installation/";

function say(message) {
  console.log(`\n[accountable] ${message}`);
}

function stop(lines) {
  console.error(`\n[accountable] ${lines.join("\n             ")}\n`);
  process.exit(1);
}

function run(commandLine, what) {
  // npm is a .cmd file on Windows, which needs a shell to start. The command
  // line is fixed text, so nothing outside this file is passed to the shell.
  const result = spawnSync(commandLine, { cwd: root, stdio: "inherit", shell: true });
  if (result.status !== 0) {
    stop([
      `${what} didn't finish.`,
      "The first start downloads libraries, so it needs an internet connection.",
      "Check the messages above, then run `npm run dev` again.",
    ]);
  }
}

// 1. Node.js 24 or later.
const nodeMajor = Number(process.versions.node.split(".")[0]);
if (nodeMajor < 24) {
  stop([
    `Accountable needs Node.js 24 or later. This computer has Node.js ${process.versions.node}.`,
    `Install the current version from ${NODE_URL}, then run \`npm run dev\` again.`,
  ]);
}

// 2. uv, which runs the Python backend.
const uv = spawnSync("uv --version", { cwd: root, encoding: "utf8", shell: true });
if (uv.status !== 0) {
  stop([
    "Accountable needs uv, which runs its Python backend, and it isn't installed.",
    `Install it from ${UV_URL}, then open a new terminal and run \`npm run dev\` again.`,
  ]);
}

// 3. The JavaScript libraries, when they're missing or older than the lockfile.
function mtime(file) {
  try {
    return fs.statSync(file).mtimeMs;
  } catch {
    return 0;
  }
}
const installedAt = mtime(path.join(root, "node_modules", ".package-lock.json"));
const lockedAt = mtime(path.join(root, "package-lock.json"));
const toolsPresent = fs.existsSync(path.join(root, "node_modules", "concurrently"));
if (!installedAt || !toolsPresent || installedAt < lockedAt) {
  say("Installing the frontend libraries. The first time takes a minute or two.");
  run("npm install --no-audit --no-fund", "Installing the frontend libraries");
}

// 4. The Python libraries (fast when nothing has changed).
say("Checking the backend libraries.");
run("uv sync", "Installing the backend libraries");

// 5. Both ports must be free.
function portIsFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => server.close(() => resolve(true)));
    server.listen(port, host);
  });
}
for (const [port, what] of [
  [apiPort, "the backend"],
  [webPort, "the frontend"],
]) {
  if (!(await portIsFree(port))) {
    stop([
      `Port ${port}, used by ${what}, is busy.`,
      "Accountable may already be running in another terminal: use that one, or stop it with Ctrl+C.",
      `If something else uses port ${port}, close it, or set ACCOUNTABLE_${what === "the backend" ? "API" : "WEB"}_PORT to another port.`,
    ]);
  }
}

// 6. Start both together. concurrently stops whole process trees on Ctrl+C,
//    including Uvicorn's reload process, on every platform.
const { concurrently } = await import("concurrently");
const { default: open } = await import("open");

process.env.ACCOUNTABLE_API_PORT = String(apiPort);
process.env.ACCOUNTABLE_WEB_PORT = String(webPort);
process.env.PYTHONUNBUFFERED = "1";

say("Starting Accountable. Press Ctrl+C to stop it.");
const { result } = concurrently(
  [
    {
      name: "api",
      command: `uv run uvicorn --factory backend.main:create_app --reload --reload-dir backend --host ${host} --port ${apiPort}`,
      prefixColor: "cyan",
    },
    {
      name: "web",
      command: "npm run dev --workspace frontend",
      prefixColor: "green",
    },
  ],
  { cwd: root, prefix: "name", killOthersOn: ["failure", "success"], handleInput: false },
);

function waitForPort(port, timeoutMs) {
  const started = Date.now();
  return new Promise((resolve) => {
    const attempt = () => {
      const socket = net.connect(port, host);
      socket.once("connect", () => {
        socket.end();
        resolve(true);
      });
      socket.once("error", () => {
        socket.destroy();
        if (Date.now() - started > timeoutMs) resolve(false);
        else setTimeout(attempt, 250);
      });
    };
    attempt();
  });
}

let stopping = false;
process.once("SIGINT", () => {
  stopping = true;
});

const [webUp, apiUp] = await Promise.all([waitForPort(webPort, 120_000), waitForPort(apiPort, 120_000)]);
if (webUp && apiUp && !stopping) {
  const url = `http://${host}:${webPort}/`;
  say(`Accountable is running at ${url}`);
  try {
    await open(url);
  } catch {
    say(`Open ${url} in your browser.`);
  }
}

try {
  await result;
  process.exit(0);
} catch {
  process.exit(stopping ? 0 : 1);
}
