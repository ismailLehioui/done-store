/** Product importer, image uploads (Cloudinary is always stubbed) and categories. */
const { test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { Prisma } = require("@prisma/client");
const { v2: cloudinary } = require("cloudinary");
const { start, stop, restore, stub, prisma, useAccounts, call, url, tokenFor } = require("./helpers/http.cjs");
const { CloudinaryHelper } = require("../dist/helpers/uploadHelper");

before(start);
after(stop);
afterEach(restore);

const CAT = "11111111-1111-4111-8111-111111111111";
const OFF = "33333333-3333-4333-8333-333333333333";
const OWN = "https://res.cloudinary.com/testcloud/image/upload/v1712/products/a54.jpg";
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c6300010000050001", "hex");
const quiet = () => stub(console, "error", () => {});

const multipart = async (method, path, { data, files = [], fileField = "file", as = "admin" } = {}) => {
    const body = new FormData();
    if (data !== undefined) body.append("data", JSON.stringify(data));
    for (const file of files) body.append(fileField, new Blob([file.content], { type: file.type }), file.name);
    const response = await fetch(url(path), { method, body, headers: { authorization: tokenFor(as) } });
    return { status: response.status, body: await response.json().catch(() => null) };
};
const png = (name = "a.png") => ({ name, type: "image/png", content: PNG });

// ---------- Cloudinary helper ----------

test("parseOwnUrl only recognises files of our own Cloudinary account", () => {
    assert.deepEqual(CloudinaryHelper.parseOwnUrl(OWN), { resourceType: "image", publicId: "products/a54" });
    assert.deepEqual(CloudinaryHelper.parseOwnUrl("https://res.cloudinary.com/testcloud/image/upload/caf%C3%A9.png"), { resourceType: "image", publicId: "café" });
    assert.equal(CloudinaryHelper.parseOwnUrl("https://res.cloudinary.com/othercloud/image/upload/x.jpg"), null);
    assert.equal(CloudinaryHelper.parseOwnUrl("https://evil.test/res.cloudinary.com/testcloud/image/upload/x.jpg"), null);
    assert.equal(CloudinaryHelper.parseOwnUrl("https://res.cloudinary.com/testcloud/not-a-file"), null);
    assert.equal(CloudinaryHelper.parseOwnUrl(null), null);
});

test("deleteByUrl deletes our files only and never throws", async () => {
    const destroyed = [];
    stub(cloudinary.uploader, "destroy", async (id, options) => { destroyed.push([id, options.resource_type]); return { result: "ok" }; });
    assert.equal(await CloudinaryHelper.deleteByUrl("https://elsewhere.test/x.jpg"), false);
    assert.equal(await CloudinaryHelper.deleteByUrl(OWN), true);
    assert.deepEqual(destroyed, [["products/a54", "image"]]);
    quiet();
    stub(cloudinary.uploader, "destroy", async () => { throw new Error("network"); });
    assert.equal(await CloudinaryHelper.deleteByUrl(OWN), false);
});

test("uploadFile streams the buffer to Cloudinary and reports failures", async () => {
    await assert.rejects(CloudinaryHelper.uploadFile(undefined), /File not provided/);
    let received;
    stub(cloudinary.uploader, "upload_stream", (options, callback) => ({
        end: (buffer) => { received = [options, buffer]; callback(null, { secure_url: OWN }); },
    }));
    assert.equal((await CloudinaryHelper.uploadFile({ buffer: PNG })).secure_url, OWN);
    assert.equal(received[0].resource_type, "image");
    stub(cloudinary.uploader, "upload_stream", (options, callback) => ({ end: () => callback(new Error("quota")) }));
    await assert.rejects(CloudinaryHelper.uploadFile({ buffer: PNG }), /quota/);
});

// ---------- importer: images ----------

test("importer image upload: images only, stored right away, URLs returned", async () => {
    useAccounts();
    stub(CloudinaryHelper, "uploadFile", async () => ({ secure_url: OWN }));
    const ok = await multipart("POST", "/products/import/images", { files: [png(), png("b.png")], fileField: "images" });
    assert.equal(ok.status, 201);
    assert.deepEqual(ok.body.data, [OWN, OWN]);
    assert.equal((await multipart("POST", "/products/import/images", { fileField: "images" })).status, 400, "no file");
    const html = await multipart("POST", "/products/import/images", {
        files: [{ name: "x.html", type: "text/html", content: "<script>alert(1)</script>" }], fileField: "images",
    });
    assert.equal(html.status, 400);
});

test("importer image upload: a Cloudinary failure is reported as 417", async () => {
    useAccounts();
    quiet();
    stub(CloudinaryHelper, "uploadFile", async () => { throw new Error("down"); });
    assert.equal((await multipart("POST", "/products/import/images", { files: [png()], fileField: "images" })).status, 417);
});

test("uploads above 5 MB or more than 8 files are refused", async () => {
    useAccounts();
    stub(CloudinaryHelper, "uploadFile", async () => ({ secure_url: OWN }));
    const big = { name: "big.png", type: "image/png", content: Buffer.alloc(5 * 1024 * 1024 + 10) };
    const tooBig = await multipart("POST", "/products/import/images", { files: [big], fileField: "images" });
    assert.equal(tooBig.status, 400);
    assert.match(tooBig.body.message, /5 Mo/);
    const tooMany = await multipart("POST", "/products/import/images", { files: Array.from({ length: 9 }, (_, i) => png(`${i}.png`)), fileField: "images" });
    assert.equal(tooMany.status, 400);
});

// ---------- importer: duplicates & import ----------

const stored = [
    { id: "e1", name: "Apple iPhone 15 Pro (128 Go)", slug: "apple-iphone-15-pro-128-go", brand: "Apple", model: "iPhone 15 Pro" },
    { id: "e2", name: "Galaxy S23", slug: "galaxy-s23", brand: "Samsung", model: "SM-S911" },
];

test("duplicate check: same normalised name, same slug, or same brand + model", async () => {
    useAccounts();
    stub(prisma.product, "findMany", async () => stored);
    const response = await call("POST", "/products/import/duplicates", {
        as: "admin",
        body: {
            items: [
                { key: "k1", name: "APPLE iPhone 15 Pro 128 go" },
                { key: "k2", name: "Samsung Galaxy S23 5G", brand: "samsung", model: "sm-s911" },
                { key: "k3", name: "Nokia 3310", brand: "Nokia", model: "3310" },
                { key: "k4", name: "Galaxy S23", brand: "Xiaomi", model: "SM-S911" },
            ],
        },
    });
    assert.equal(response.status, 200);
    assert.deepEqual(Object.keys(response.body.data).sort(), ["k1", "k2", "k4"]);
    assert.equal(response.body.data.k1[0].id, "e1");
    assert.equal((await call("POST", "/products/import/duplicates", { as: "admin", body: { items: [] } })).status, 400);
});

const item = (key, overrides = {}) => ({
    key, name: `Produit ${key}`, description: "Importé", price: 100, condition: "new", stock: 1, categoryId: CAT, ...overrides,
});

test("import: each product gets its own result and one failure never stops the others", async () => {
    useAccounts();
    quiet();
    stub(prisma.productCategory, "findMany", async () => [{ id: CAT }]);
    stub(prisma.product, "findMany", async () => stored);
    const uploads = [];
    stub(cloudinary.uploader, "upload", async (remote) => { uploads.push(remote); return { secure_url: `${OWN}?copy=${uploads.length}` }; });
    const created = [];
    stub(prisma.product, "create", async ({ data }) => {
        if (data.slug === "produit-taken") throw new Prisma.PrismaClientKnownRequestError("Unique", { code: "P2002", clientVersion: "t" });
        if (data.slug === "produit-boom") throw new Error("db");
        created.push(data);
        return { id: `id-${data.slug}`, slug: data.slug };
    });

    const response = await call("POST", "/products/import", {
        as: "admin",
        body: {
            products: [
                item("ok", { imageUrls: ["https://cdn.example.com/a.jpg", OWN], oldPrice: 150 }),
                item("similar", { name: "Galaxy S23" }),
                item("forced", { name: "Galaxy S23", slug: "galaxy-s23-bis", allowSimilar: true }),
                item("hidden", { categoryId: OFF }),
                item("promo", { oldPrice: 90 }),
                item("taken"),
                item("boom"),
            ],
        },
    });
    assert.equal(response.status, 200);
    const status = Object.fromEntries(response.body.data.map((r) => [r.key, r.status]));
    assert.deepEqual(status, { ok: "created", similar: "duplicate", forced: "created", hidden: "failed", promo: "failed", taken: "duplicate", boom: "failed" });
    assert.deepEqual(uploads, ["https://cdn.example.com/a.jpg"], "our own images are kept, remote ones copied");
    assert.equal(created[0].images.length, 2);
    assert.equal(created[0].oldPrice.toString(), "150");
    assert.equal(created[1].slug, "galaxy-s23-bis");
});

test("import refuses bad payloads: too many products, http images, unknown fields types", async () => {
    useAccounts();
    const many = Array.from({ length: 11 }, (_, i) => item(`k${i}`));
    assert.equal((await call("POST", "/products/import", { as: "admin", body: { products: many } })).status, 400);
    assert.equal((await call("POST", "/products/import", { as: "admin", body: { products: [item("x", { imageUrls: ["http://insecure.test/a.jpg"] })] } })).status, 400);
    assert.equal((await call("POST", "/products/import", { as: "admin", body: { products: [] } })).status, 400);
    assert.equal((await call("POST", "/products/import", { as: "admin", body: {} })).status, 400);
});

// ---------- products & categories with files ----------

test("a product photo sent with the form is uploaded and added after the given images", async () => {
    useAccounts();
    stub(prisma.productCategory, "findUnique", async () => ({ id: CAT, isActive: true }));
    stub(CloudinaryHelper, "uploadFile", async () => ({ secure_url: OWN }));
    let data;
    stub(prisma.product, "create", async (args) => { data = args.data; return { id: "p1" }; });
    const response = await multipart("POST", "/products", {
        data: { name: "Coque", description: "Silicone", price: 20, condition: "new", stock: 5, categoryId: CAT, images: ["https://cdn.example.com/1.jpg"] },
        files: [png()], fileField: "images",
    });
    assert.equal(response.status, 201);
    assert.deepEqual(data.images, ["https://cdn.example.com/1.jpg", OWN]);
});

test("a failed product photo upload is a 417 and nothing is saved", async () => {
    useAccounts();
    stub(prisma.productCategory, "findUnique", async () => ({ id: CAT, isActive: true }));
    stub(CloudinaryHelper, "uploadFile", async () => { throw new Error("down"); });
    stub(prisma.product, "create", async () => { throw new Error("must not be called"); });
    const response = await multipart("POST", "/products", {
        data: { name: "Coque", description: "Silicone", price: 20, condition: "new", stock: 5, categoryId: CAT },
        files: [png()], fileField: "images",
    });
    assert.equal(response.status, 417);
});

test("categories: create from JSON or multipart, slug from the name, duplicates 409", async () => {
    useAccounts();
    stub(CloudinaryHelper, "uploadFile", async () => ({ secure_url: OWN }));
    let data;
    stub(prisma.productCategory, "create", async (args) => { data = args.data; return { id: CAT, ...args.data }; });
    assert.equal((await call("POST", "/products/categories", { as: "admin", body: { name: "Écrans & Vitres" } })).status, 201);
    assert.equal(data.slug, "ecrans-vitres");
    assert.equal((await multipart("POST", "/products/categories", { data: { name: "Batteries" }, files: [png()], fileField: "image" })).status, 201);
    assert.equal(data.image, OWN);
    assert.equal((await call("POST", "/products/categories", { as: "admin", body: { name: "x" } })).status, 400);
    stub(prisma.productCategory, "create", async () => { throw new Prisma.PrismaClientKnownRequestError("u", { code: "P2002", clientVersion: "t" }); });
    assert.equal((await call("POST", "/products/categories", { as: "admin", body: { name: "Batteries" } })).status, 409);
});

test("categories: update, replace the picture (old one freed), 404 on unknown", async () => {
    useAccounts();
    const freed = [];
    stub(CloudinaryHelper, "uploadFile", async () => ({ secure_url: `${OWN}?new` }));
    stub(CloudinaryHelper, "deleteByUrl", async (u) => { freed.push(u); return true; });
    for (const model of ["productCategory", "announcement", "product", "service", "blogs", "user"]) stub(prisma[model], "count", async () => 0);
    const existing = { id: CAT, name: "Batteries", slug: "batteries", image: OWN, isActive: true };
    stub(prisma.productCategory, "findUnique", async ({ where }) => (where.id === CAT ? existing : null));
    let data;
    stub(prisma.productCategory, "update", async (args) => { data = args.data; return { ...existing, ...args.data }; });

    assert.equal((await call("PATCH", `/products/categories/${CAT}`, { as: "admin", body: { isActive: false } })).status, 200);
    assert.equal(data.isActive, false);
    assert.deepEqual(freed, []);
    assert.equal((await multipart("PATCH", `/products/categories/${CAT}`, { data: {}, files: [png()], fileField: "image" })).status, 200);
    assert.deepEqual(freed, [OWN]);
    assert.equal((await call("PATCH", "/products/categories/nope", { as: "admin", body: { name: "Autre" } })).status, 404);
    assert.equal((await multipart("PATCH", `/products/categories/${CAT}`, { data: undefined })).status, 200, "empty multipart = no change");
});

test("deleting an empty category frees its picture", async () => {
    useAccounts();
    const freed = [];
    stub(CloudinaryHelper, "deleteByUrl", async (u) => { freed.push(u); return true; });
    for (const model of ["productCategory", "announcement", "product", "service", "blogs", "user"]) stub(prisma[model], "count", async () => 0);
    stub(prisma.productCategory, "delete", async () => ({ id: CAT, image: OWN }));
    assert.equal((await call("DELETE", `/products/categories/${CAT}`, { as: "admin" })).status, 200);
    assert.deepEqual(freed, [OWN]);
});

test("staff product list can show unpublished products and search", async () => {
    useAccounts();
    let args;
    stub(prisma.product, "findMany", async (a) => { args = a; return []; });
    stub(prisma.product, "count", async () => 0);
    const response = await call("GET", "/products/admin?isPublished=false&searchTerm=a54&page=2&limit=10", { as: "admin" });
    assert.equal(response.status, 200);
    assert.equal(args.skip, 10);
    const where = JSON.stringify(args.where);
    assert.ok(where.includes('"isPublished":false'));
    assert.ok(where.includes("a54"));
});

test("a published product page returns the product, unknown is 404", async () => {
    stub(prisma.product, "findFirst", async ({ where }) => (where.slug === "a54" ? { id: "p1", slug: "a54" } : null));
    assert.equal((await call("GET", "/products/a54")).status, 200);
    assert.equal((await call("GET", "/products/nope")).status, 404);
});
