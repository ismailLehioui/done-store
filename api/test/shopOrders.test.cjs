const { test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { Prisma } = require("@prisma/client");
const { start, stop, restore, stub, prisma, useAccounts, useTransactions, call } = require("./helpers/http.cjs");

before(start);
after(stop);
afterEach(restore);

const catalog = {
    p1: { id: "p1", name: "Galaxy A54", price: new Prisma.Decimal("1189"), images: ["a54.jpg"], stock: 3 },
    p2: { id: "p2", name: "Coque", price: new Prisma.Decimal("19.500"), images: [], stock: 0 },
};

/** Stubbed catalogue + stock; returns what the API wrote. */
const useShop = (stock = { p1: 3, p2: 0 }) => {
    useAccounts();
    useTransactions();
    const writes = { stock: [], created: null };
    stub(prisma.product, "findMany", async ({ where }) => where.id.in.filter((id) => catalog[id]).map((id) => ({ ...catalog[id], stock: stock[id] })));
    stub(prisma.product, "updateMany", async ({ where, data }) => {
        const wanted = where.stock?.gte ?? 0;
        if (stock[where.id] < wanted) return { count: 0 };
        const change = data.stock.decrement ? -data.stock.decrement : data.stock.increment;
        stock[where.id] += change;
        writes.stock.push([where.id, change]);
        return { count: 1 };
    });
    stub(prisma.shopOrder, "create", async ({ data }) => {
        writes.created = data;
        return { id: "order-1", orderNumber: 1, status: "pending", ...data, items: data.items.create };
    });
    return { writes, stock };
};

const validOrder = (overrides = {}) => ({
    firstName: "Sami", lastName: "Ben Ali", phone: "+216 52 548 570", address: "Rue 1", city: "Sahloul",
    governorate: "Sousse", acceptTerms: true, items: [{ productId: "p1", quantity: 2 }], ...overrides,
});

test("an order is priced from the database, never from the browser", async () => {
    const { writes, stock } = useShop();
    const response = await call("POST", "/shop-orders", {
        body: validOrder({ items: [{ productId: "p1", quantity: 2, price: 0.001 }], total: 1, shippingFee: 0, status: "delivered" }),
    });
    assert.equal(response.status, 201);
    assert.equal(writes.created.subtotal.toString(), "2378");
    assert.equal(writes.created.shippingFee.toString(), "7");
    assert.equal(writes.created.total.toString(), "2385");
    assert.equal(writes.created.status, undefined, "the status is never taken from the browser");
    assert.equal(writes.created.items.create[0].unitPrice.toString(), "1189");
    assert.equal(stock.p1, 1, "the stock is reserved");
});

test("the phone number is normalised and a guest order has no user", async () => {
    const { writes } = useShop();
    await call("POST", "/shop-orders", { body: validOrder({ phone: "00216 52 548 570" }) });
    assert.equal(writes.created.phone, "52548570");
    assert.equal(writes.created.userId, null);
});

test("a signed-in order is linked to the account, a forged userId is ignored", async () => {
    const { writes } = useShop();
    await call("POST", "/shop-orders", { as: "customerA", body: validOrder({ userId: "customerB" }) });
    assert.equal(writes.created.userId, "customerA");
});

test("an invalid token on checkout is ignored (guest order), not an error", async () => {
    const { writes } = useShop();
    const response = await call("POST", "/shop-orders", { token: "garbage", body: validOrder() });
    assert.equal(response.status, 201);
    assert.equal(writes.created.userId, null);
});

test("the same product on two lines is merged before the stock check", async () => {
    const { writes } = useShop();
    const response = await call("POST", "/shop-orders", {
        body: validOrder({ items: [{ productId: "p1", quantity: 1 }, { productId: "p1", quantity: 2 }] }),
    });
    assert.equal(response.status, 201);
    assert.deepEqual(writes.stock, [["p1", -3]]);
});

test("ordering more than the stock is a 409 and nothing is written", async () => {
    const { writes } = useShop();
    const tooMany = await call("POST", "/shop-orders", { body: validOrder({ items: [{ productId: "p1", quantity: 4 }] }) });
    assert.equal(tooMany.status, 409);
    assert.match(tooMany.body.message, /il en reste 3/);
    const soldOut = await call("POST", "/shop-orders", { body: validOrder({ items: [{ productId: "p2", quantity: 1 }] }) });
    assert.equal(soldOut.status, 409);
    assert.match(soldOut.body.message, /épuisé/);
    assert.equal(writes.created, null);
});

test("an unknown, unpublished or hidden product is refused", async () => {
    useShop();
    const response = await call("POST", "/shop-orders", { body: validOrder({ items: [{ productId: "ghost", quantity: 1 }] }) });
    assert.equal(response.status, 400);
});

const invalidCases = {
    "missing first name": { firstName: "" },
    "bad phone": { phone: "123" },
    "foreign phone": { phone: "+33 6 12 34 56 78" },
    "phone starting with 1": { phone: "12345678" },
    "unknown governorate": { governorate: "Paris" },
    "terms not accepted": { acceptTerms: false },
    "terms missing": { acceptTerms: undefined },
    "bad postal code": { postalCode: "40" },
    "bad e-mail": { email: "not-an-email" },
    "note too long": { note: "x".repeat(501) },
    "empty cart": { items: [] },
    "zero quantity": { items: [{ productId: "p1", quantity: 0 }] },
    "quantity above 10": { items: [{ productId: "p1", quantity: 11 }] },
    "decimal quantity": { items: [{ productId: "p1", quantity: 1.5 }] },
    "too many lines": { items: Array.from({ length: 21 }, (_, i) => ({ productId: `p${i}`, quantity: 1 })) },
};

for (const [name, overrides] of Object.entries(invalidCases)) {
    test(`checkout refuses: ${name} (400)`, async () => {
        const { writes } = useShop();
        const response = await call("POST", "/shop-orders", { body: validOrder(overrides) });
        assert.equal(response.status, 400);
        assert.equal(writes.created, null);
    });
}

test("one address cannot flood the shop with orders (429)", async () => {
    useShop({ p1: 1000, p2: 0 });
    const ip = "192.0.2.50";
    const statuses = [];
    for (let i = 0; i < 11; i += 1) {
        statuses.push((await call("POST", "/shop-orders", { ip, body: validOrder({ items: [{ productId: "p1", quantity: 1 }] }) })).status);
    }
    assert.equal(statuses.filter((status) => status === 201).length, 10);
    assert.equal(statuses[10], 429);
});

// ---------- after the order ----------

test("a customer only sees their own orders", async () => {
    useAccounts();
    let where;
    stub(prisma.shopOrder, "findMany", async (args) => { where = args.where; return []; });
    assert.equal((await call("GET", "/shop-orders/mine", { as: "customerA" })).status, 200);
    assert.deepEqual(where, { userId: "customerA" });
});

test("staff list supports search and status filter; bad status filter is refused or ignored safely", async () => {
    useAccounts();
    let where;
    stub(prisma.shopOrder, "findMany", async (args) => { where = args.where; return []; });
    stub(prisma.shopOrder, "count", async () => 0);
    const response = await call("GET", "/shop-orders?status=pending&searchTerm=Sousse&page=1&limit=10", { as: "admin" });
    assert.equal(response.status, 200);
    assert.ok(JSON.stringify(where).includes("pending"));
    assert.ok(JSON.stringify(where).includes("Sousse"));
    const bad = await call("GET", "/shop-orders?status=hacked", { as: "admin" });
    assert.notEqual(bad.status, 500);
});

const useStoredOrder = (status) => {
    useAccounts();
    useTransactions();
    const stockMoves = [];
    const order = { id: "x1", status, items: [{ productId: "p1", quantity: 2 }, { productId: null, quantity: 1 }] };
    stub(prisma.shopOrder, "findUnique", async ({ where }) => (where.id === "x1" ? order : null));
    stub(prisma.shopOrder, "findUniqueOrThrow", async () => order);
    stub(prisma.shopOrder, "update", async ({ data }) => ({ ...order, ...data }));
    stub(prisma.product, "updateMany", async ({ where, data }) => { stockMoves.push([where.id, data.stock]); return { count: 1 }; });
    return stockMoves;
};

test("cancelling an order puts its stock back (deleted products are skipped)", async () => {
    const stockMoves = useStoredOrder("confirmed");
    const response = await call("PATCH", "/shop-orders/x1/status", { as: "admin", body: { status: "cancelled" } });
    assert.equal(response.status, 200);
    assert.equal(response.body.data.status, "cancelled");
    assert.deepEqual(stockMoves, [["p1", { increment: 2 }]]);
});

test("moving an order forward does not touch the stock", async () => {
    const stockMoves = useStoredOrder("pending");
    assert.equal((await call("PATCH", "/shop-orders/x1/status", { as: "admin", body: { status: "shipped" } })).status, 200);
    assert.deepEqual(stockMoves, []);
});

test("a cancelled order cannot be reopened (its stock is already back on sale)", async () => {
    const stockMoves = useStoredOrder("cancelled");
    assert.equal((await call("PATCH", "/shop-orders/x1/status", { as: "admin", body: { status: "pending" } })).status, 409);
    assert.deepEqual(stockMoves, []);
});

test("unknown status or unknown order", async () => {
    useStoredOrder("pending");
    assert.equal((await call("PATCH", "/shop-orders/x1/status", { as: "admin", body: { status: "paid" } })).status, 400);
    assert.equal((await call("PATCH", "/shop-orders/nope/status", { as: "admin", body: { status: "shipped" } })).status, 404);
    assert.equal((await call("GET", "/shop-orders/nope", { as: "admin" })).status, 404);
});
