/**
 * Runs the real Express app on a random port with Prisma stubbed in memory.
 * Any query a test forgets to stub goes to an unreachable database and fails fast:
 * the tests never touch a real database.
 */
process.env.JWT_SECRET = "api-test-secret";
process.env.DATABASE_PROD_URL = "postgresql://test:test@127.0.0.1:1/none?connect_timeout=1";
process.env.NODE_ENV = "test";
// Fake Cloudinary account: a forgotten stub can never upload to or delete from the real one.
process.env.CLOUDINARY_CLOUD_NAME = "testcloud";
process.env.CLOUDINARY_API_KEY = "000";
process.env.CLOUDINARY_API_SECRET = "test";
process.env.GOOGLE_CLIENT_ID = "test-client.apps.googleusercontent.com";

const { once } = require("node:events");
const jwt = require("jsonwebtoken");
const app = require("../../dist/app").default;
const prisma = require("../../dist/shared/prisma").default;

const accounts = {
    customerA: { id: "customerA", role: "customer", email: "a@test.local", name: "Client A" },
    customerB: { id: "customerB", role: "customer", email: "b@test.local", name: "Client B" },
    admin: { id: "admin", role: "admin", email: "admin@test.local", name: "Admin" },
    admin2: { id: "admin2", role: "admin", email: "admin2@test.local", name: "Admin 2" },
    superAdmin: { id: "superAdmin", role: "super_admin", email: "super@test.local", name: "Super" },
};

let server;
let base;
let ipCounter = 0;
const originals = [];

const start = async () => {
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    base = `http://127.0.0.1:${server.address().port}/api/v1`;
};

const stop = async () => {
    restore();
    if (server) await new Promise((resolve) => server.close(resolve));
};

/** Replace obj[key] for one test; restore() puts every original back. */
const stub = (obj, key, value) => {
    originals.push([obj, key, obj[key]]);
    obj[key] = value;
};

const restore = () => {
    while (originals.length) {
        const [obj, key, value] = originals.pop();
        obj[key] = value;
    }
};

/** Accounts the auth middleware (and user services) read; `extra` adds or overrides some. */
const useAccounts = (extra = {}) => {
    const all = { ...accounts, ...extra };
    stub(prisma.user, "findUnique", async ({ where }) =>
        Object.values(all).find((account) => (where.id ? account.id === where.id : account.email === where.email)) || null,
    );
    return all;
};

/** Interactive transactions run against the same stubbed client. */
const useTransactions = () => stub(prisma, "$transaction", async (fn) => (typeof fn === "function" ? fn(prisma) : Promise.all(fn)));

const tokenFor = (id, overrides = {}) => {
    const account = accounts[id] || { id, role: "customer", email: `${id}@test.local` };
    return jwt.sign({ id: account.id, role: account.role, email: account.email, ...overrides }, process.env.JWT_SECRET, { expiresIn: "1h" });
};

/** HTTP call; each call comes from a new IP so rate limits never mix tests. */
const call = async (method, path, { as, token, body, ip } = {}) => {
    ipCounter += 1;
    const headers = { "X-Forwarded-For": ip || `10.${(ipCounter >> 16) & 255}.${(ipCounter >> 8) & 255}.${ipCounter & 255}` };
    if (as) headers.authorization = tokenFor(as);
    if (token) headers.authorization = token;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const response = await fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await response.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* not JSON */ }
    return { status: response.status, body: json, headers: response.headers };
};

const url = (path) => base + path;

module.exports = { url, prisma, accounts, start, stop, stub, restore, useAccounts, useTransactions, tokenFor, call };
