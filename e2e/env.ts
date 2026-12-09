import path from "node:path";
import { fileURLToPath } from "node:url";

// The tests start their own backend and frontend, on their own ports and with
// their own database file, so they never meet the user's app or data.
export const API_PORT = 8100;
export const WEB_PORT = 5273;
export const API_URL = `http://127.0.0.1:${API_PORT}`;
export const WEB_URL = `http://127.0.0.1:${WEB_PORT}`;

export const E2E_DIR = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(E2E_DIR, "..");
export const TEST_DB_PATH = path.join(ROOT, "e2e", ".data", "test.db");
export const USER_DB_PATH = path.join(ROOT, "backend", "data", "accountable.db");

export function isUsersDatabase(candidate: string): boolean {
  return path.resolve(candidate).toLowerCase() === path.resolve(USER_DB_PATH).toLowerCase();
}
