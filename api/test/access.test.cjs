/**
 * Access matrix: every protected route refuses anonymous callers (401) and callers whose role
 * is too low (403). Requests are refused before any service runs, so no data stubs are needed.
 */
const { test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const { start, stop, restore, useAccounts, call } = require("./helpers/http.cjs");

before(start);
after(stop);
afterEach(restore);

const SIGNED_IN = [
    ["GET", "/users/customerB"], ["PATCH", "/users/customerB"],
    ["GET", "/services"], ["GET", "/services/s1"], ["POST", "/services/create-service"],
    ["PATCH", "/services/s1"], ["DELETE", "/services/s1"],
    ["GET", "/order"], ["GET", "/order/o1"], ["GET", "/order/service/s1"],
    ["GET", "/reviews/my-review"], ["POST", "/reviews"], ["PATCH", "/reviews/r1"], ["DELETE", "/reviews/r1"],
    ["GET", "/shop/me"], ["PUT", "/shop/me"],
    ["GET", "/shop-orders/mine"],
];

const STAFF = [
    ["GET", "/users"], ["GET", "/users/admins"], ["DELETE", "/users/customerB"],
    ["POST", "/blog"], ["PATCH", "/blog/b1"], ["DELETE", "/blog/b1"],
    ["POST", "/order"], ["DELETE", "/order/o1"], ["PATCH", "/order/o1/paid"],
    ["GET", "/products/admin"], ["POST", "/products"], ["PATCH", "/products/p1"], ["DELETE", "/products/p1"],
    ["GET", "/products/categories/admin"], ["POST", "/products/categories"],
    ["PATCH", "/products/categories/c1"], ["DELETE", "/products/categories/c1"],
    ["POST", "/products/import"], ["POST", "/products/import/duplicates"], ["POST", "/products/import/images"],
    ["GET", "/announcements/admin"], ["POST", "/announcements"], ["PATCH", "/announcements/a1"], ["DELETE", "/announcements/a1"],
    ["GET", "/shop-orders"], ["GET", "/shop-orders/x1"], ["PATCH", "/shop-orders/x1/status"],
    ["GET", "/stats/dashboard"],
];

const SUPER_ADMIN = [["POST", "/users/team"], ["PATCH", "/users/team/admin2/revoke"]];

for (const [method, path] of [...SIGNED_IN, ...STAFF, ...SUPER_ADMIN]) {
    test(`${method} ${path} without a token → 401`, async () => {
        const response = await call(method, path);
        assert.equal(response.status, 401);
    });
}

for (const [method, path] of [...STAFF, ...SUPER_ADMIN]) {
    test(`${method} ${path} as a customer → 403`, async () => {
        useAccounts();
        assert.equal((await call(method, path, { as: "customerA" })).status, 403);
    });
}

for (const [method, path] of SUPER_ADMIN) {
    test(`${method} ${path} as an admin → 403`, async () => {
        useAccounts();
        assert.equal((await call(method, path, { as: "admin" })).status, 403);
    });
}

test("a forged token (wrong secret) is refused", async () => {
    useAccounts();
    const forged = jwt.sign({ id: "superAdmin", role: "super_admin" }, "not-the-secret");
    assert.equal((await call("GET", "/stats/dashboard", { token: forged })).status, 401);
});

test("an expired token is refused", async () => {
    useAccounts();
    const expired = jwt.sign({ id: "admin", role: "admin" }, process.env.JWT_SECRET, { expiresIn: -10 });
    assert.equal((await call("GET", "/stats/dashboard", { token: expired })).status, 401);
});

test("a token signed with alg none is refused", async () => {
    useAccounts();
    const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
    const payload = Buffer.from(JSON.stringify({ id: "superAdmin", role: "super_admin" })).toString("base64url");
    assert.equal((await call("GET", "/stats/dashboard", { token: `${header}.${payload}.` })).status, 401);
});

test("a customer token claiming admin is judged on the role stored in the database", async () => {
    useAccounts();
    const { tokenFor } = require("./helpers/http.cjs");
    const claimsAdmin = tokenFor("customerA", { role: "super_admin" });
    assert.equal((await call("GET", "/stats/dashboard", { token: claimsAdmin })).status, 403);
});

test("a deleted account loses access at once", async () => {
    useAccounts();
    const { tokenFor } = require("./helpers/http.cjs");
    assert.equal((await call("GET", "/shop/me", { token: tokenFor("ghost") })).status, 401);
});

test("unknown routes answer 404, not 500", async () => {
    const response = await call("GET", "/does-not-exist");
    assert.equal(response.status, 404);
});

test("security headers are sent and Express is not advertised", async () => {
    const response = await call("GET", "/does-not-exist");
    assert.equal(response.headers.get("x-powered-by"), null);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.ok(response.headers.get("strict-transport-security"));
});
