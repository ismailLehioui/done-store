const { test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { start, stop, restore, stub, prisma, useAccounts, call } = require("./helpers/http.cjs");

before(start);
after(stop);
afterEach(restore);

test("a product page only shows published products", async () => {
    let where;
    stub(prisma.product, "findFirst", async (args) => { where = args.where; return null; });
    const response = await call("GET", "/products/secret-draft");
    assert.equal(where.slug, "secret-draft");
    assert.equal(where.isPublished, true);
    assert.notEqual(response.status, 500);
    assert.equal(response.body?.data ?? null, null);
});

test("invalid catalogue filters are a 400, not a 500", async () => {
    for (const query of ["condition=refurbished", "minPrice=-5", "minPrice=900&maxPrice=100", "onSale=maybe"]) {
        assert.equal((await call("GET", `/products?${query}`)).status, 400, query);
    }
});

test("the saved cart is always the caller's, and unpublished products are dropped", async () => {
    useAccounts();
    const ops = [];
    stub(prisma.product, "findMany", async () => [{ id: "11111111-1111-4111-8111-111111111111" }]);
    for (const model of ["cartItem", "favorite"]) {
        stub(prisma[model], "deleteMany", (args) => { ops.push([model, "delete", args]); return Promise.resolve({ count: 0 }); });
        stub(prisma[model], "createMany", (args) => { ops.push([model, "create", args]); return Promise.resolve({ count: 0 }); });
        stub(prisma[model], "findMany", async () => []);
    }
    stub(prisma, "$transaction", async (list) => Promise.all(list));
    const response = await call("PUT", "/shop/me", {
        as: "customerA",
        body: { cart: [{ productId: "11111111-1111-4111-8111-111111111111", quantity: 2 }, { productId: "22222222-2222-4222-8222-222222222222", quantity: 1 }], favorites: ["22222222-2222-4222-8222-222222222222", "11111111-1111-4111-8111-111111111111"], userId: "customerB" },
    });
    assert.equal(response.status, 200);
    for (const [, action, args] of ops) {
        if (action === "delete") assert.deepEqual(args.where, { userId: "customerA" });
    }
    const cartCreate = ops.find(([model, action]) => model === "cartItem" && action === "create")[2];
    assert.deepEqual(cartCreate.data, [{ userId: "customerA", productId: "11111111-1111-4111-8111-111111111111", quantity: 2 }]);
});

test("a malformed saved cart is refused with 400", async () => {
    useAccounts();
    for (const body of [{ cart: "x", favorites: [] }, { cart: [{ productId: "p1", quantity: -1 }], favorites: [] }]) {
        assert.equal((await call("PUT", "/shop/me", { as: "customerA", body })).status, 400, JSON.stringify(body));
    }
});

test("the health check answers without touching the database", async () => {
    const response = await fetch(require("./helpers/http.cjs").url("/x").replace("/api/v1/x", "/health"));
    assert.equal(response.status, 200);
});
