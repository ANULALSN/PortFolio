#!/usr/bin/env node
/**
 * One-time local administrator initialization script.
 *
 * - Reads NEXT_PUBLIC_SUPABASE_URL from .env.local (or prompts if missing).
 * - Retrieves the privileged API key privately in process memory using the
 *   already-authenticated Supabase CLI (`supabase projects api-keys --reveal --output json`).
 * - Validates key format and project reference without ever printing, logging,
 *   or persisting the key.
 * - Prompts interactively for administrator email and password (hidden).
 * - Checks for existing owners/users to prevent duplicates or unapproved edits.
 * - Creates an email-confirmed Auth user via Supabase Auth Admin API.
 * - Registers (user_id, email) in public.portfolio_owners.
 *
 * Usage:
 *   node scripts/init-owner.mjs
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { Writable } from "node:stream";
import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";

export function readSupabaseUrlFromEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    return null;
  }
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    if (key === "NEXT_PUBLIC_SUPABASE_URL") {
      return line
        .slice(eqIndex + 1)
        .trim()
        .replace(/^["']|["']$/g, "");
    }
  }
  return null;
}

export function extractProjectRef(supabaseUrl) {
  try {
    const host = new URL(supabaseUrl).hostname;
    const match = host.match(/^([a-z0-9-]+)\.supabase\.co$/i);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function promptText(
  question,
  { input = process.stdin, output = process.stdout } = {}
) {
  return new Promise((resolve, reject) => {
    const rl = readline.createInterface({ input, output });
    rl.on("SIGINT", () => {
      rl.close();
      output.write("\n");
      reject(new Error("Aborted by user."));
    });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

/**
 * Prompts for a secret without echoing characters to the terminal.
 * Supports custom input/output streams for synthetic testing.
 */
export function promptSecret(
  question,
  {
    input = process.stdin,
    output = process.stdout,
    requireTTY = true,
  } = {}
) {
  return new Promise((resolve, reject) => {
    if (requireTTY && !input.isTTY) {
      reject(new Error("Interactive TTY required for masked secret input."));
      return;
    }

    let muted = false;
    const mutedOutput = new Writable({
      write(chunk, encoding, callback) {
        if (!muted) {
          output.write(chunk, encoding);
        }
        callback();
      },
    });

    const rl = readline.createInterface({
      input,
      output: mutedOutput,
      terminal: Boolean(input.isTTY),
    });

    rl.on("SIGINT", () => {
      muted = false;
      rl.close();
      output.write("\n");
      reject(new Error("Aborted by user."));
    });

    output.write(question);
    muted = true;
    rl.question("", (answer) => {
      muted = false;
      rl.close();
      output.write("\n");
      resolve(answer);
    });
  });
}

/**
 * Validates key format and project match in memory without printing the key.
 * Supports both modern `sb_secret_` keys and legacy `service_role` JWTs.
 */
export function validatePrivilegedKey(rawKey, supabaseUrl) {
  const key = String(rawKey ?? "")
    .trim()
    .replace(/^["']|["']$/g, "");
  if (!key) {
    throw new Error("Privileged API key is required.");
  }

  if (/[\u0000-\u001f\u007f\s]/.test(key)) {
    throw new Error(
      "Privileged API key contains unexpected whitespace or control characters."
    );
  }

  if (key.startsWith("sb_publishable_")) {
    throw new Error(
      "Publishable key provided. A privileged secret key (sb_secret_... or legacy service_role JWT) is required."
    );
  }

  if (key.startsWith("sb_secret_")) {
    return key;
  }

  const parts = key.split(".");
  if (parts.length === 3) {
    let payload;
    try {
      payload = JSON.parse(
        Buffer.from(parts[1], "base64url").toString("utf8")
      );
    } catch {
      throw new Error("Invalid JWT format for privileged API key.");
    }

    if (payload.role !== "service_role") {
      throw new Error(
        `JWT key has role '${payload.role ?? "unknown"}'; a 'service_role' or 'sb_secret_' key is required.`
      );
    }

    const expectedRef = extractProjectRef(supabaseUrl);
    if (expectedRef && payload.ref && payload.ref !== expectedRef) {
      throw new Error(
        `The provided service_role key belongs to project '${payload.ref}', not '${expectedRef}'.`
      );
    }

    return key;
  }

  throw new Error(
    "Unrecognized API key format. Expected a modern 'sb_secret_...' key or legacy 'service_role' JWT."
  );
}

/**
 * Retrieves the privileged API key privately in process memory from the
 * authenticated Supabase CLI (`projects api-keys --reveal --output json`).
 */
function retrievePrivilegedKeyFromCli(supabaseUrl) {
  const projectRef = extractProjectRef(supabaseUrl);
  if (!projectRef) {
    throw new Error(
      "Could not extract Supabase project ref from NEXT_PUBLIC_SUPABASE_URL."
    );
  }

  const isWin = process.platform === "win32";
  const cmd = isWin ? "cmd.exe" : "npx";
  const cliArgs = [
    "supabase",
    "projects",
    "api-keys",
    `--remote=${projectRef}`,
    "--reveal",
    "--output",
    "json",
  ];
  const args = isWin ? ["/c", "npx", ...cliArgs] : cliArgs;

  let rawStdout = "";
  try {
    rawStdout = execFileSync(cmd, args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });

    const entries = JSON.parse(rawStdout);
    if (!Array.isArray(entries)) {
      throw new Error("Unexpected Supabase CLI api-keys JSON format.");
    }

    const serviceRoleEntry = entries.find(
      (item) =>
        item &&
        item.type === "legacy" &&
        item.name === "service_role" &&
        typeof item.api_key === "string"
    );

    const secretEntry = entries.find(
      (item) =>
        item &&
        item.type === "secret" &&
        typeof item.api_key === "string" &&
        item.api_key.startsWith("sb_secret_")
    );

    const chosen = serviceRoleEntry ?? secretEntry;
    if (!chosen) {
      throw new Error(
        "No service_role or sb_secret_ key returned by Supabase CLI."
      );
    }

    return validatePrivilegedKey(chosen.api_key, supabaseUrl);
  } catch (err) {
    // Never surface rawStdout in error messages
    if (err instanceof SyntaxError) {
      throw new Error("Failed to parse JSON from Supabase CLI api-keys output.");
    }
    throw err;
  } finally {
    rawStdout = "";
  }
}

async function findExistingAuthUserByEmail(adminClient, targetEmail) {
  const normalized = targetEmail.toLowerCase();
  let page = 1;
  const perPage = 200;

  while (true) {
    const { data, error } = await adminClient.auth.admin.listUsers({
      page,
      perPage,
    });
    if (error) {
      throw new Error(`Failed to list Auth users: ${error.message}`);
    }

    const match = data.users.find(
      (u) => (u.email ?? "").toLowerCase() === normalized
    );
    if (match) {
      return match;
    }

    if (data.users.length < perPage) {
      return null;
    }
    page += 1;
  }
}

async function main() {
  let password = "";
  let privilegedKey = "";

  try {
    let supabaseUrl = readSupabaseUrlFromEnvLocal();
    if (!supabaseUrl) {
      supabaseUrl = await promptText("Supabase Project URL (https://...): ");
    } else {
      console.log(`Using NEXT_PUBLIC_SUPABASE_URL from .env.local (${supabaseUrl}).`);
    }

    if (!supabaseUrl || !supabaseUrl.startsWith("https://")) {
      throw new Error("A valid HTTPS Supabase URL is required.");
    }

    console.log("Retrieving privileged key privately via authenticated Supabase CLI...");
    privilegedKey = retrievePrivilegedKeyFromCli(supabaseUrl);
    console.log("Privileged key validated in memory for linked project.");

    const emailInput = await promptText("Administrator email: ");
    const email = emailInput.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      throw new Error("A valid administrator email is required.");
    }

    password = await promptSecret(
      "Administrator password (hidden, min 8 chars): "
    );
    if (password.length < 8) {
      throw new Error("Administrator password must be at least 8 characters.");
    }

    const adminClient = createClient(supabaseUrl, privilegedKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // 1. Check existing owner rows before making any changes.
    const { data: existingOwners, error: ownerQueryError } = await adminClient
      .from("portfolio_owners")
      .select("user_id, email");

    if (ownerQueryError) {
      throw new Error(
        `Failed to query public.portfolio_owners: ${ownerQueryError.message}`
      );
    }

    if (existingOwners && existingOwners.length > 0) {
      const sameEmailOwner = existingOwners.find(
        (row) => row.email.toLowerCase() === email
      );
      if (sameEmailOwner) {
        console.log(
          `Owner ${email} is already registered in public.portfolio_owners (user_id: ${sameEmailOwner.user_id}). No changes made.`
        );
        return;
      }
      throw new Error(
        "An owner account already exists in public.portfolio_owners. Refusing to modify existing owner accounts without explicit approval."
      );
    }

    // 2. Check for an existing Auth user (supports safe retry after partial failure).
    let authUser = await findExistingAuthUserByEmail(adminClient, email);
    if (authUser) {
      console.log(
        `Existing Auth user found for ${email} (user_id: ${authUser.id}). Reusing without creating a duplicate.`
      );
      if (!authUser.email_confirmed_at) {
        console.log(
          "Note: existing Auth user email is not yet confirmed; leaving existing Auth record untouched."
        );
      }
    } else {
      const { data: created, error: createError } =
        await adminClient.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
        });

      if (createError || !created.user) {
        throw new Error(
          `Failed to create Auth user: ${createError?.message ?? "Unknown error"}`
        );
      }

      authUser = created.user;
      console.log(`Created email-confirmed Auth user (user_id: ${authUser.id}).`);
    }

    // 3. Register owner in public.portfolio_owners via trusted administrative access.
    const { error: insertError } = await adminClient
      .from("portfolio_owners")
      .insert({
        user_id: authUser.id,
        email,
      });

    if (insertError) {
      throw new Error(
        `Failed to register owner in public.portfolio_owners: ${insertError.message}. You can safely re-run this script to retry.`
      );
    }

    console.log(
      `Successfully registered ${email} (${authUser.id}) in public.portfolio_owners.`
    );
  } finally {
    password = "";
    privilegedKey = "";
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((err) => {
    console.error(`Initialization failed: ${err.message}`);
    process.exitCode = 1;
  });
}
