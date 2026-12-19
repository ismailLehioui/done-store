/** Products, categories, blog, announcements, image clean-up and dashboard statistics. */
const { test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { Prisma } = require("@prisma/client");
const { start, stop, restore, stub, prisma, useAccounts, call, url, tokenFor } = require("./helpers/http.cjs");
const { CloudinaryHelper } = require("../dist/helpers/uploadHelper");
const { deleteImageIfUnused } = require("../dist/shared/imageCleanup");
const { toSlug } = require("../dist/app/modules/products/products.service");

before(start);
after(stop);
afterEach(restore);

const CAT = "11111111-1111-4111-8111-111111111111";
const form = async (method, path, data, as = "admin") => {
    const body = new FormData();
    if (data !== undefined) body.append("data", typeof data === "string" ? data : JSON.stringify(data));
    const response = await fetch(url(path), { method, body, headers: { authorization: tokenFor(as) } });
    return { status: response.status, body: await response.json().catch(() => null) };
};
const notFound = () => new Prisma.PrismaClientKnownRequestError("Record not found", { code: "P2025", clientVersion: "test" });
const duplicate = () => new Prisma.PrismaClientKnownRequestError("Unique", { code: "P2002", clientVersion: "test" });

// ---------- products ----------

const product = (overrides = {}) => ({
    name: "Galaxy A54", description: "Très bon état", price: 1189, condition: "used", stock: 2, categoryId: CAT, ...overrides,
});
const useCategory = (category = { id: CAT, isActive: true }) =>
    stub(prisma.productCategory, "findUnique", async ({ where }) => (where.id === CAT ? category : null));

test("slugs are lowercase, accent-free and URL safe", () => {
    assert.equal(toSlug("  Écran iPhone 15 Pro (Original) "), "ecran-iphone-15-pro-original");
    assert.equal(toSlug("--Coque!!--"), "coque");
});

test("creating a product stores a slug, decimals and the category link", async () => {
    useAccounts();
    useCategory();
    let data;
    stub(prisma.product, "create", async (args) => { data = args.data; return { id: "p1" }; });
    const response = await form("POST", "/products", product({ oldPrice: 1299, promoEndsAt: "2027-01-01" }));
    assert.equal(response.status, 201);
    assert.equal(data.slug, "galaxy-a54");
    assert.equal(data.price.toString(), "1189");
    assert.equal(data.oldPrice.toString(), "1299");
    assert.deepEqual(data.category, { connect: { id: CAT } });
});

test("invalid products are refused with 400", async () => {
    useAccounts();
    useCategory();
    stub(prisma.product, "create", async () => { throw new Error("must not be called"); });
    const cases = {
        "no data": undefined,
        "not JSON": "{oops",
        "negative price": product({ price: -1 }),
        "unknown condition": product({ condition: "refurbished" }),
        "decimal stock": product({ stock: 1.5 }),
        "old price below price": product({ oldPrice: 1000 }),
        "inactive or unknown category": product({ categoryId: "22222222-2222-4222-8222-222222222222" }),
        "more than 8 images": product({ images: Array.from({ length: 9 }, (_, i) => `https://img.test/${i}.jpg`) }),
        "image that is not a URL": product({ images: ["javascript:alert(1)"] }),
    };
    for (const [name, data] of Object.entries(cases)) {
        assert.equal((await form("POST", "/products", data)).status, 400, name);
    }
});

test("a duplicate product name or slug is a 409", async () => {
    useAccounts();
    useCategory();
    stub(prisma.product, "create", async () => { throw duplicate(); });
    assert.equal((await form("POST", "/products", product())).status, 409);
});

test("updating a product keeps the promo rules and 404s on unknown products", async () => {
    useAccounts();
    useCategory();
    const existing = { id: "p1", name: "A54", price: new Prisma.Decimal(1000), oldPrice: new Prisma.Decimal(1200), images: [] };
    let data;
    stub(prisma.product, "findUnique", async ({ where }) => (where.id === "p1" ? existing : null));
    stub(prisma.product, "update", async (args) => { data = args.data; return { id: "p1" }; });
    assert.equal((await form("PATCH", "/products/p1", { price: 1300 })).status, 400, "new price above the stored old price");
    assert.equal((await form("PATCH", "/products/p1", { oldPrice: null })).status, 200);
    assert.equal(data.oldPrice, null);
    assert.equal(data.promoEndsAt, null, "removing the old price ends the promotion");
    assert.equal((await form("PATCH", "/products/nope", { price: 5 })).status, 404);
});

test("deleting an unknown product or category is a 404, not a 500", async () => {
    useAccounts();
    stub(prisma.product, "delete", async () => { throw notFound(); });
    stub(prisma.product, "findUnique", async () => null);
    stub(prisma.product, "count", async () => 0);
    stub(prisma.productCategory, "delete", async () => { throw notFound(); });
    stub(prisma.productCategory, "findUnique", async () => null);
    assert.equal((await call("DELETE", "/products/nope", { as: "admin" })).status, 404);
    assert.equal((await call("DELETE", "/products/categories/nope", { as: "admin" })).status, 404);
});

test("a category that still has products cannot be deleted", async () => {
    useAccounts();
    stub(prisma.product, "count", async () => 3);
    stub(prisma.productCategory, "delete", async () => { throw new Error("must not be called"); });
    assert.equal((await call("DELETE", `/products/categories/${CAT}`, { as: "admin" })).status, 409);
});

test("public product lists only show published products of active categories, capped at 100 per page", async () => {
    let args;
    stub(prisma.product, "findMany", async (a) => { args = a; return []; });
    stub(prisma.product, "count", async () => 0);
    assert.equal((await call("GET", "/products?limit=20&sortBy=price&sortOrder=asc")).status, 200);
    const where = JSON.stringify(args.where);
    assert.ok(where.includes('"isPublished":true'));
    assert.ok(where.includes('"isActive":true'));
    assert.equal(args.take, 20);
    assert.equal((await call("GET", "/products?limit=5000")).status, 400);
    assert.equal((await call("GET", "/products?sortBy=password")).status, 400);
});

test("public categories only list active ones; staff see all", async () => {
    useAccounts();
    const wheres = [];
    stub(prisma.productCategory, "findMany", async (a) => { wheres.push(a.where); return []; });
    await call("GET", "/products/categories");
    await call("GET", "/products/categories/admin", { as: "admin" });
    assert.deepEqual(wheres[0], { isActive: true });
    assert.ok(!wheres[1] || !wheres[1].isActive);
});

test("upgrade suggestions: same brand and category, in stock, up to 60% more expensive, same model first", async () => {
    let where;
    stub(prisma.product, "findFirst", async () => ({ id: "p1", price: new Prisma.Decimal(1000), brand: "Samsung", model: "A54", categoryId: CAT }));
    stub(prisma.product, "findMany", async (a) => {
        where = a.where;
        return [{ id: "x", model: "S23" }, { id: "y", model: "a54 " }, { id: "z", model: null }];
    });
    const response = await call("GET", "/products/galaxy-a54/upgrades");
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.data.map((p) => p.id), ["y", "x"]);
    assert.equal(where.price.lte.toString(), "1600");
    assert.deepEqual(where.stock, { gt: 0 });
    assert.equal(where.isPublished, true);
});

test("no upgrades for a product without brand or an unknown product", async () => {
    stub(prisma.product, "findFirst", async () => null);
    const response = await call("GET", "/products/nope/upgrades");
    assert.deepEqual(response.body.data, []);
});

// ---------- blog ----------

test("a blog post belongs to its author and only keeps title, text and image", async () => {
    useAccounts();
    let data;
    stub(prisma.blogs, "create", async (args) => { data = args.data; return { id: "b1", ...args.data }; });
    const response = await form("POST", "/blog", { title: "Changer un écran", description: "Étapes…", userId: "customerA", id: "forced", createdAt: "2000-01-01" });
    assert.equal(response.status, 200);
    assert.deepEqual(Object.keys(data).sort(), ["description", "title", "userId"]);
    assert.equal(data.userId, "admin");
});

test("blog posts without data, title or text are a 400, never a 500", async () => {
    useAccounts();
    stub(prisma.blogs, "create", async () => { throw new Error("must not be called"); });
    for (const data of [undefined, "{oops", { title: "" }, { title: "T" }, { description: "only text" }]) {
        assert.equal((await form("POST", "/blog", data)).status, 400, JSON.stringify(data));
    }
});

test("editing a blog post cannot change its author; unknown post is 404", async () => {
    useAccounts();
    let data;
    stub(prisma.blogs, "update", async (args) => {
        if (args.where.id !== "b1") throw notFound();
        data = args.data;
        return { id: "b1" };
    });
    assert.equal((await form("PATCH", "/blog/b1", { title: "Nouveau", userId: "customerA" })).status, 200);
    assert.deepEqual(data, { title: "Nouveau" });
    assert.equal((await form("PATCH", "/blog/nope", { title: "X" })).status, 404);
});

test("deleting an unknown blog post is a 404", async () => {
    useAccounts();
    stub(prisma.blogs, "delete", async () => { throw notFound(); });
    assert.equal((await call("DELETE", "/blog/nope", { as: "admin" })).status, 404);
});

test("blog list: search, pagination and safe sorting", async () => {
    let args;
    stub(prisma.blogs, "findMany", async (a) => { args = a; return []; });
    stub(prisma.blogs, "count", async () => 0);
    assert.equal((await call("GET", "/blog?searchTerm=écran&page=2&limit=5&sortBy=password")).status, 200);
    assert.equal(args.skip, 5);
    assert.equal(args.take, 5);
    assert.ok(JSON.stringify(args.where).includes("écran"));
    assert.ok(!JSON.stringify(args.orderBy).includes("password"), "unknown sort fields fall back to a safe one");
});

// ---------- announcements ----------

const banner = (overrides = {}) => ({ title: "Promo écrans", image: "https://img.test/a.jpg", ...overrides });

test("public announcements: only active ones of a known placement", async () => {
    let where;
    stub(prisma.announcement, "findMany", async (a) => { where = a.where; return []; });
    assert.equal((await call("GET", "/announcements")).status, 200);
    assert.deepEqual(where, { isActive: true, placement: "slider" });
    assert.equal((await call("GET", "/announcements?placement=evil")).status, 400);
});

test("announcement links must be internal or http(s): javascript: links are refused", async () => {
    useAccounts();
    let data;
    stub(prisma.announcement, "create", async (args) => { data = args.data; return { id: "a1" }; });
    assert.equal((await form("POST", "/announcements", banner({ ctaLink: "javascript:alert(1)" }))).status, 400);
    assert.equal((await form("POST", "/announcements", banner({ ctaLink: "data:text/html,x" }))).status, 400);
    assert.equal((await form("POST", "/announcements", banner({ ctaLink: "/products" }))).status, 201);
    assert.equal(data.ctaLink, "/products");
    assert.equal(data.placement, "slider");
    assert.equal(data.isActive, true);
});

test("an announcement needs a title and an image", async () => {
    useAccounts();
    stub(prisma.announcement, "create", async () => ({ id: "a1" }));
    assert.equal((await form("POST", "/announcements", { title: "Sans image" })).status, 400);
    assert.equal((await form("POST", "/announcements", banner({ title: "x" }))).status, 400);
    assert.equal((await form("POST", "/announcements", undefined)).status, 400);
});

test("replacing or deleting an announcement image frees the old file only when unused", async () => {
    useAccounts();
    const deleted = [];
    stub(CloudinaryHelper, "parseOwnUrl", () => true);
    stub(CloudinaryHelper, "deleteByUrl", async (u) => { deleted.push(u); });
    for (const model of ["productCategory", "announcement", "product", "service", "blogs", "user"]) stub(prisma[model], "count", async () => 0);
    const existing = { id: "a1", image: "https://res.cloudinary.com/x/old.jpg" };
    stub(prisma.announcement, "findUnique", async ({ where }) => (where.id === "a1" ? existing : null));
    stub(prisma.announcement, "update", async ({ data }) => ({ ...existing, ...data }));
    stub(prisma.announcement, "delete", async () => existing);

    assert.equal((await form("PATCH", "/announcements/a1", { title: "Nouveau titre" })).status, 200);
    assert.deepEqual(deleted, [], "same image: nothing removed");
    assert.equal((await form("PATCH", "/announcements/a1", { image: "https://res.cloudinary.com/x/new.jpg" })).status, 200);
    assert.deepEqual(deleted, [existing.image]);
    assert.equal((await call("DELETE", "/announcements/a1", { as: "admin" })).status, 200);
    assert.equal(deleted.length, 2);
    assert.equal((await call("DELETE", "/announcements/nope", { as: "admin" })).status, 404);
});

test("image clean-up keeps images still used elsewhere and never touches foreign URLs", async () => {
    const deleted = [];
    stub(CloudinaryHelper, "deleteByUrl", async (u) => { deleted.push(u); });
    stub(CloudinaryHelper, "parseOwnUrl", (u) => u.includes("res.cloudinary.com/ours"));
    for (const model of ["productCategory", "announcement", "service", "blogs", "user"]) stub(prisma[model], "count", async () => 0);
    stub(prisma.product, "count", async () => 1);
    await deleteImageIfUnused("https://res.cloudinary.com/ours/shared.jpg");
    await deleteImageIfUnused("https://evil.test/x.jpg");
    await deleteImageIfUnused(null);
    assert.deepEqual(deleted, []);
    stub(prisma.product, "count", async () => 0);
    await deleteImageIfUnused("https://res.cloudinary.com/ours/free.jpg");
    assert.deepEqual(deleted, ["https://res.cloudinary.com/ours/free.jpg"]);
});

test("image clean-up never breaks the request when the database fails", async () => {
    stub(CloudinaryHelper, "parseOwnUrl", () => true);
    stub(prisma.product, "count", async () => { throw new Error("db down"); });
    const originalError = console.error;
    console.error = () => {};
    try {
        await assert.doesNotReject(deleteImageIfUnused("https://res.cloudinary.com/ours/x.jpg"));
    } finally {
        console.error = originalError;
    }
});

// ---------- dashboard statistics ----------

test("dashboard: revenue, 6 months with empty months, top 4 devices + others", async () => {
    useAccounts();
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 2);
    const twoMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 2);
    const tooOld = new Date(now.getFullYear() - 2, 0, 2);
    stub(prisma.order, "aggregate", async ({ where }) => (where.isPaid === false
        ? { _sum: { totalAmount: 300 }, _count: 2 }
        : { _sum: { totalAmount: where.createdAt.lt ? 500 : 1000 } }));
    let serviceCount = 0;
    stub(prisma.service, "count", async () => { serviceCount += 1; return serviceCount; });
    stub(prisma.user, "count", async () => 7);
    stub(prisma.product, "count", async () => 4);
    stub(prisma.order, "findMany", async () => [
        { totalAmount: 100, createdAt: thisMonth }, { totalAmount: 50, createdAt: thisMonth },
        { totalAmount: 80, createdAt: twoMonthsAgo }, { totalAmount: 999, createdAt: tooOld },
    ]);
    stub(prisma.service, "findMany", async (a) => (a.take ? [{ id: "s1" }] : [{ createdAt: thisMonth }, { createdAt: twoMonthsAgo }]));
    stub(prisma.service, "groupBy", async ({ by }) => (by[0] === "status"
        ? [{ status: "pending", _count: { _all: 3 } }]
        : [
            { deviceType: "iphone", _count: { _all: 5 } }, { deviceType: "iPhone ", _count: { _all: 2 } },
            { deviceType: "Samsung", _count: { _all: 4 } }, { deviceType: "Xiaomi", _count: { _all: 3 } },
            { deviceType: "Oppo", _count: { _all: 2 } }, { deviceType: "Nokia", _count: { _all: 1 } },
            { deviceType: null, _count: { _all: 1 } },
        ]));

    const response = await call("GET", "/stats/dashboard", { as: "admin" });
    assert.equal(response.status, 200);
    const stats = response.body.data;
    assert.equal(stats.revenue.month, 1000);
    assert.equal(stats.revenue.previousMonth, 500);
    assert.equal(stats.revenue.unpaidCount, 2);
    assert.equal(stats.monthly.length, 6);
    assert.equal(stats.monthly[5].revenue, 150);
    assert.equal(stats.monthly[3].revenue, 80);
    assert.equal(stats.monthly[4].revenue, 0, "empty months are kept");
    assert.equal(stats.monthly.reduce((sum, m) => sum + m.revenue, 0), 230, "orders outside the range are ignored");
    assert.equal(stats.monthly[5].repairs, 1);
    assert.deepEqual(stats.byDevice[0], { label: "Iphone", count: 7 }, "device names are merged case-insensitively");
    assert.equal(stats.byDevice.length, 5);
    assert.deepEqual(stats.byDevice[4], { label: "Autres", count: 2 });
});
