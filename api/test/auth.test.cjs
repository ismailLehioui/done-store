const { test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { start, stop, restore, stub, prisma, call, url } = require("./helpers/http.cjs");

before(start);
after(stop);
afterEach(restore);

const PASSWORD = "Correct-Horse-9";
let hash;
before(async () => { hash = await bcrypt.hash(PASSWORD, 4); });

const useStoredUser = () => {
    const user = { id: "u1", email: "client@test.local", role: "customer", password: hash, profileImg: null };
    stub(prisma.user, "findFirst", async ({ where }) =>
        where.email.equals.toLowerCase() === user.email ? user : null);
    return user;
};

test("login with the right password returns a token with the stored role and no password", async () => {
    useStoredUser();
    const response = await call("POST", "/auth/login", { body: { email: "client@test.local", password: PASSWORD } });
    assert.equal(response.status, 200);
    const { accessToken, user } = response.body.data;
    const payload = jwt.verify(accessToken, process.env.JWT_SECRET);
    assert.equal(payload.id, "u1");
    assert.equal(payload.role, "customer");
    assert.equal(user.password, undefined);
    assert.ok(!JSON.stringify(response.body).includes(hash), "the password hash must never be returned");
    assert.match(response.headers.get("set-cookie") || "", /HttpOnly/i);
});

test("login ignores the case of the e-mail", async () => {
    useStoredUser();
    const response = await call("POST", "/auth/login", { body: { email: "  CLIENT@Test.local ", password: PASSWORD } });
    assert.equal(response.status, 200);
});

test("wrong password and unknown e-mail give the same 401 message (no account enumeration)", async () => {
    useStoredUser();
    const wrong = await call("POST", "/auth/login", { body: { email: "client@test.local", password: "nope-nope" } });
    const unknown = await call("POST", "/auth/login", { body: { email: "who@test.local", password: "nope-nope" } });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.body.message, unknown.body.message);
});

test("malformed login bodies are rejected with 400, never 500", async () => {
    useStoredUser();
    for (const body of [{}, { email: "a@b.c" }, { email: ["a@b.c"], password: "x" }, { email: { $ne: "" }, password: { $ne: "" } }]) {
        const response = await call("POST", "/auth/login", { body });
        assert.equal(response.status, 400, JSON.stringify(body));
    }
});

test("Google login without a credential is a 400", async () => {
    const response = await call("POST", "/auth/google", { body: {} });
    assert.equal(response.status, 400);
});

test("too many failed logins from one address are blocked (429)", async () => {
    useStoredUser();
    const ip = "203.0.113.77";
    const statuses = [];
    for (let i = 0; i < 12; i += 1) {
        statuses.push((await call("POST", "/auth/login", { ip, body: { email: "client@test.local", password: "bad-password" } })).status);
    }
    assert.deepEqual(statuses.slice(0, 10), Array(10).fill(401));
    assert.equal(statuses[11], 429);
});

const signup = async (data) => {
    const form = new FormData();
    form.append("data", JSON.stringify(data));
    const response = await fetch(url("/auth/signup"), {
        method: "POST", body: form, headers: { "X-Forwarded-For": `198.51.100.${Math.floor(Math.random() * 250)}` },
    });
    return { status: response.status, body: await response.json() };
};

test("sign-up always creates a customer, hashes the password and never returns it", async () => {
    let created;
    stub(prisma.user, "findUnique", async () => null);
    stub(prisma.user, "findFirst", async () => null);
    stub(prisma.user, "create", async ({ data }) => { created = data; return { id: "new", ...data }; });

    const response = await signup({ name: "Nouveau", email: "New@Test.local", password: "secret12", role: "super_admin", id: "hijack" });
    assert.equal(response.status, 200);
    assert.equal(created.role ?? "customer", "customer", "the role is never taken from the client");
    assert.equal(created.id, undefined);
    assert.equal(created.email, "new@test.local");
    assert.notEqual(created.password, "secret12");
    assert.ok(await bcrypt.compare("secret12", created.password));
    assert.equal(response.body.data?.password, undefined, "the password hash must not be sent back");
});

test("sign-up with a short password or no e-mail is a 400", async () => {
    stub(prisma.user, "create", async () => { throw new Error("must not be called"); });
    assert.equal((await signup({ name: "A", email: "a@test.local", password: "123" })).status, 400);
    assert.equal((await signup({ name: "A", password: "secret12" })).status, 400);
});
