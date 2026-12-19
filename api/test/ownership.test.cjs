/**
 * A customer only sees and changes their own data; staff can manage everyone's.
 * Records below belong to customerB; customerA tries to reach them.
 */
const { test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, restore, stub, prisma, useAccounts, useTransactions, call, url, tokenFor } = require("./helpers/http.cjs");

before(start);
after(stop);
afterEach(restore);

const multipart = async (method, path, as, data) => {
    const form = new FormData();
    form.append("data", JSON.stringify(data));
    const response = await fetch(url(path), { method, body: form, headers: { authorization: tokenFor(as) } });
    return { status: response.status, body: await response.json().catch(() => null) };
};

const serviceOfB = { id: "s1", userId: "customerB", deviceType: "iPhone", isPaid: false, status: "pending" };
const useServiceOfB = () => {
    const writes = [];
    stub(prisma.service, "findUnique", async ({ where }) => (where.id === "s1" ? serviceOfB : null));
    stub(prisma.service, "update", async (args) => { writes.push(args); return { ...serviceOfB, ...args.data }; });
    stub(prisma.service, "delete", async (args) => { writes.push(args); return serviceOfB; });
    return writes;
};

// ---------- profiles ----------

test("a customer can read their own profile but not another one", async () => {
    useAccounts();
    assert.equal((await call("GET", "/users/customerA", { as: "customerA" })).status, 200);
    assert.equal((await call("GET", "/users/customerB", { as: "customerA" })).status, 403);
    assert.equal((await call("GET", "/users/customerB", { as: "admin" })).status, 200);
});

test("a customer cannot edit another profile", async () => {
    useAccounts();
    stub(prisma.user, "update", async () => { throw new Error("must not be called"); });
    assert.equal((await multipart("PATCH", "/users/customerB", "customerA", { name: "Pirate" })).status, 403);
});

test("editing one's own profile can never change the role", async () => {
    useAccounts();
    let data;
    stub(prisma.user, "update", async (args) => { data = args.data; return { id: "customerA", role: "customer" }; });
    const response = await multipart("PATCH", "/users/customerA", "customerA", { name: "A", role: "super_admin", isAdmin: true });
    assert.equal(response.status, 200);
    assert.equal(data.role, undefined);
    assert.equal(data.isAdmin, undefined);
    assert.equal(data.name, "A");
});

test("a new password shorter than 6 characters is refused, a valid one is hashed", async () => {
    useAccounts();
    let data;
    stub(prisma.user, "update", async (args) => { data = args.data; return { id: "customerA" }; });
    assert.equal((await multipart("PATCH", "/users/customerA", "customerA", { password: "123" })).status, 400);
    assert.equal((await multipart("PATCH", "/users/customerA", "customerA", { password: "longer-pass" })).status, 200);
    assert.notEqual(data.password, "longer-pass");
    assert.match(data.password, /^\$2[aby]\$/);
});

test("an admin cannot edit another team member, a super admin can", async () => {
    useAccounts();
    stub(prisma.user, "update", async () => ({ id: "admin2" }));
    assert.equal((await multipart("PATCH", "/users/admin2", "admin", { name: "X" })).status, 403);
    assert.equal((await multipart("PATCH", "/users/admin2", "superAdmin", { name: "X" })).status, 200);
});

// ---------- team & customer deletion ----------

test("admins delete customers only, never themselves or team members", async () => {
    useAccounts();
    stub(prisma.user, "delete", async ({ where }) => ({ id: where.id }));
    assert.equal((await call("DELETE", "/users/customerB", { as: "admin" })).status, 200);
    assert.equal((await call("DELETE", "/users/admin", { as: "admin" })).status, 403);
    assert.equal((await call("DELETE", "/users/admin2", { as: "admin" })).status, 403);
    assert.equal((await call("DELETE", "/users/superAdmin", { as: "admin" })).status, 403);
    assert.equal((await call("DELETE", "/users/nobody", { as: "admin" })).status, 404);
});

test("team management: promote a customer, refuse unknown e-mails and existing members", async () => {
    useAccounts();
    stub(prisma.user, "update", async ({ where, data }) => ({ id: where.id, ...data }));
    const ok = await call("POST", "/users/team", { as: "superAdmin", body: { email: "B@test.local" } });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.role, "admin");
    assert.equal((await call("POST", "/users/team", { as: "superAdmin", body: { email: "nobody@test.local" } })).status, 404);
    assert.equal((await call("POST", "/users/team", { as: "superAdmin", body: { email: "admin@test.local" } })).status, 409);
});

test("team management: revoke an admin, never oneself or a super admin", async () => {
    useAccounts({ super2: { id: "super2", role: "super_admin", email: "s2@test.local" } });
    stub(prisma.user, "update", async ({ where, data }) => ({ id: where.id, ...data }));
    const ok = await call("PATCH", "/users/team/admin2/revoke", { as: "superAdmin" });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.role, "customer");
    assert.equal((await call("PATCH", "/users/team/superAdmin/revoke", { as: "superAdmin" })).status, 403);
    assert.equal((await call("PATCH", "/users/team/super2/revoke", { as: "superAdmin" })).status, 403);
    assert.equal((await call("PATCH", "/users/team/customerA/revoke", { as: "superAdmin" })).status, 409);
});

// ---------- repair requests ----------

test("a customer cannot read, edit or delete another customer's repair request", async () => {
    useAccounts();
    const writes = useServiceOfB();
    assert.equal((await call("GET", "/services/s1", { as: "customerA" })).status, 403);
    assert.equal((await multipart("PATCH", "/services/s1", "customerA", { issueDescription: "x" })).status, 403);
    assert.equal((await call("DELETE", "/services/s1", { as: "customerA" })).status, 403);
    assert.equal(writes.length, 0);
    assert.equal((await call("GET", "/services/s1", { as: "customerB" })).status, 200);
    assert.equal((await call("GET", "/services/s1", { as: "admin" })).status, 200);
});

test("a customer editing their own request cannot change status, price or payment", async () => {
    useAccounts();
    const writes = useServiceOfB();
    const response = await multipart("PATCH", "/services/s1", "customerB", {
        issueDescription: "Écran cassé", status: "completed", isPaid: true, userId: "customerA", price: 1,
    });
    assert.equal(response.status, 200);
    assert.deepEqual(Object.keys(writes[0].data).sort(), ["issueDescription"]);
});

test("a new repair request belongs to the caller, whatever userId is sent", async () => {
    useAccounts();
    let data;
    stub(prisma.service, "create", async (args) => { data = args.data; return { id: "s2", ...args.data }; });
    const response = await multipart("POST", "/services/create-service", "customerA", {
        deviceType: "Samsung", issueDescription: "Batterie", userId: "customerB", isPaid: true, status: "completed",
    });
    assert.equal(response.status, 200);
    assert.equal(data.userId, "customerA");
    assert.equal(data.isPaid, undefined);
    assert.equal(data.status, undefined);
});

test("the repair list of a customer is filtered on their own id", async () => {
    useAccounts();
    let where;
    stub(prisma.service, "findMany", async (args) => { where = args.where; return []; });
    stub(prisma.service, "count", async () => 0);
    assert.equal((await call("GET", "/services", { as: "customerA" })).status, 200);
    assert.equal(where.userId, "customerA");
});

// ---------- repair invoices ----------

test("a customer cannot read another customer's invoice", async () => {
    useAccounts();
    stub(prisma.order, "findUnique", async () => ({ id: "o1", serviceId: "s1", service: { userId: "customerB" } }));
    stub(prisma.service, "findUnique", async () => serviceOfB);
    stub(prisma.order, "findFirst", async () => ({ id: "o1" }));
    assert.equal((await call("GET", "/order/o1", { as: "customerA" })).status, 403);
    assert.equal((await call("GET", "/order/service/s1", { as: "customerA" })).status, 403);
    assert.equal((await call("GET", "/order/o1", { as: "customerB" })).status, 200);
    assert.equal((await call("GET", "/order/service/s1", { as: "customerB" })).status, 200);
});

test("the invoice list of a customer only covers their own repairs", async () => {
    useAccounts();
    let where;
    stub(prisma.order, "findMany", async (args) => { where = args.where; return []; });
    stub(prisma.order, "count", async () => 0);
    assert.equal((await call("GET", "/order", { as: "customerA" })).status, 200);
    assert.deepEqual(where, { service: { userId: "customerA" } });
    assert.equal((await call("GET", "/order", { as: "admin" })).status, 200);
    assert.deepEqual(where, {});
});

test("marking an invoice paid also marks the repair paid; unknown invoice is 404", async () => {
    useAccounts();
    useTransactions();
    const updates = [];
    stub(prisma.order, "findUnique", async ({ where }) => (where.id === "o1" ? { id: "o1", serviceId: "s1", isPaid: false } : null));
    stub(prisma.order, "update", async (args) => { updates.push(["order", args]); return { id: "o1", isPaid: true }; });
    stub(prisma.service, "update", async (args) => { updates.push(["service", args]); return {}; });
    assert.equal((await call("PATCH", "/order/o1/paid", { as: "admin" })).status, 200);
    assert.deepEqual(updates.map(([model, args]) => [model, args.where.id, args.data.isPaid]), [["order", "o1", true], ["service", "s1", true]]);
    assert.equal((await call("PATCH", "/order/nope/paid", { as: "admin" })).status, 404);
});

test("an invoice needs an existing repair", async () => {
    useAccounts();
    stub(prisma.service, "findUnique", async () => null);
    assert.equal((await call("POST", "/order", { as: "admin", body: {} })).status, 400);
    assert.equal((await call("POST", "/order", { as: "admin", body: { serviceId: "nope" } })).status, 404);
});

// ---------- reviews ----------

test("a customer cannot edit or delete another customer's review", async () => {
    useAccounts();
    const writes = [];
    stub(prisma.reviews, "findUnique", async () => ({ userId: "customerB" }));
    stub(prisma.reviews, "update", async (args) => { writes.push(args); return {}; });
    stub(prisma.reviews, "delete", async (args) => { writes.push(args); return {}; });
    assert.equal((await call("PATCH", "/reviews/r1", { as: "customerA", body: { title: "x" } })).status, 403);
    assert.equal((await call("DELETE", "/reviews/r1", { as: "customerA" })).status, 403);
    assert.equal(writes.length, 0);
});

test("editing one's own review only changes the title and the text", async () => {
    useAccounts();
    let data;
    stub(prisma.reviews, "findUnique", async () => ({ userId: "customerB" }));
    stub(prisma.reviews, "update", async (args) => { data = args.data; return {}; });
    assert.equal((await call("PATCH", "/reviews/r1", { as: "customerB", body: { title: "Top", userId: "customerA", rating: 99 } })).status, 200);
    assert.deepEqual(data, { title: "Top" });
});
