const { test } = require("node:test");
const assert = require("node:assert/strict");

process.env.JWT_SECRET = process.env.JWT_SECRET || "catalog-test-secret";

const { productQuerySchema } = require("../dist/app/modules/products/products.validation");
const { ProductsService } = require("../dist/app/modules/products/products.service");
const auth = require("../dist/app/middlewares/auth").default;
const { AuthUser } = require("../dist/enums/user");
const jwt = require("jsonwebtoken");

test("public product filters enforce publication, active category, price, condition and stock", () => {
    const query = productQuerySchema.parse({
        category: "smartphones",
        condition: "used",
        minPrice: "100",
        maxPrice: "900",
        available: "true",
    });
    const where = ProductsService.buildProductWhere(query);

    assert.deepEqual(where.AND[0], { isPublished: true });
    assert.deepEqual(where.AND[1], { category: { isActive: true } });
    assert.deepEqual(where.AND[2], { category: { slug: "smartphones" } });
    assert.deepEqual(where.AND[3], { condition: "used" });
    assert.equal(where.AND[4].price.gte.toString(), "100");
    assert.equal(where.AND[4].price.lte.toString(), "900");
    assert.deepEqual(where.AND[5], { stock: { gt: 0 } });
});

test("public filters reject invalid conditions and negative prices", () => {
    assert.equal(productQuerySchema.safeParse({ condition: "refurbished" }).success, false);
    assert.equal(productQuerySchema.safeParse({ minPrice: "-1" }).success, false);
    assert.equal(productQuerySchema.safeParse({ minPrice: "500", maxPrice: "200" }).success, false);
});

test("admin filters can include unpublished products", () => {
    const query = productQuerySchema.parse({ isPublished: "false" });
    const where = ProductsService.buildProductWhere(query, false);
    assert.deepEqual(where.AND, [{ isPublished: false }]);
});

test("admin middleware reads the current role from the database", async () => {
    const prisma = require("../dist/shared/prisma").default;
    // Accounts as stored now: "revoked" still holds an old admin token but is a customer again.
    const accounts = {
        customer: { role: AuthUser.CUSTOMER, email: "c@test.local" },
        admin: { role: AuthUser.ADMIN, email: "a@test.local" },
        revoked: { role: AuthUser.CUSTOMER, email: "r@test.local" },
    };
    const originalFindUnique = prisma.user.findUnique;
    prisma.user.findUnique = async ({ where }) => accounts[where.id] || null;

    const adminOnly = auth(AuthUser.ADMIN, AuthUser.SUPER_ADMIN);
    const run = async (id, tokenRole) => {
        let nextError;
        const req = { headers: { authorization: jwt.sign({ id, role: tokenRole }, process.env.JWT_SECRET) } };
        await adminOnly(req, {}, (error) => { nextError = error; });
        return nextError;
    };

    try {
        assert.equal((await run("customer", AuthUser.CUSTOMER)).statusCode, 403);
        assert.equal(await run("admin", AuthUser.ADMIN), undefined);
        assert.equal((await run("revoked", AuthUser.ADMIN)).statusCode, 403);
        assert.equal((await run("deleted", AuthUser.ADMIN)).statusCode, 401);
    } finally {
        prisma.user.findUnique = originalFindUnique;
    }
});

test("onSale filter keeps products with an old price and an active promotion", () => {
    const where = ProductsService.buildProductWhere(productQuerySchema.parse({ onSale: "true" }));
    assert.deepEqual(where.AND[2], { oldPrice: { not: null } });
    assert.deepEqual(where.AND[3].OR[0], { promoEndsAt: null });
    assert.ok(where.AND[3].OR[1].promoEndsAt.gt instanceof Date);
    assert.equal(productQuerySchema.safeParse({ onSale: "false" }).success, false);
});
