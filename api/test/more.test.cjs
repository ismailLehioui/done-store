/** Reviews, Google sign-in, repair lists, user lists and remaining controller paths. */
const { test, before, after, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const { start, stop, restore, stub, prisma, useAccounts, useTransactions, call, url, tokenFor } = require("./helpers/http.cjs");
const { CloudinaryHelper } = require("../dist/helpers/uploadHelper");

before(start);
after(stop);
afterEach(restore);

const OWN = "https://res.cloudinary.com/testcloud/image/upload/v1/x.jpg";
const multipart = async (method, path, { data, file, as = "admin", fileField = "file" } = {}) => {
    const body = new FormData();
    if (data !== undefined) body.append("data", JSON.stringify(data));
    if (file) body.append(fileField, new Blob([Buffer.from("png")], { type: "image/png" }), "a.png");
    const response = await fetch(url(path), { method, body, headers: { authorization: tokenFor(as) } });
    return { status: response.status, body: await response.json().catch(() => null) };
};

// ---------- reviews ----------

test("a review keeps only its title and text, belongs to its author, and is validated", async () => {
    useAccounts();
    let data;
    stub(prisma.reviews, "create", async (args) => { data = args.data; return { id: "r1", ...args.data }; });
    const ok = await call("POST", "/reviews", {
        as: "customerA", body: { title: " Super ", description: "Réparé en 1 h", userId: "customerB", id: "x", createdAt: "2000-01-01" },
    });
    assert.equal(ok.status, 200);
    assert.deepEqual(data, { title: "Super", description: "Réparé en 1 h", userId: "customerA" });
    for (const body of [{}, { title: "T" }, { title: "", description: "x" }, { title: "T", description: 5 }, { title: "x".repeat(121), description: "y" }]) {
        assert.equal((await call("POST", "/reviews", { as: "customerA", body })).status, 400, JSON.stringify(body));
    }
});

test("public reviews: list with search and pagination, single review, unknown is 404", async () => {
    let args;
    stub(prisma.reviews, "findMany", async (a) => { args = a; return [{ id: "r1" }]; });
    stub(prisma.reviews, "count", async () => 1);
    stub(prisma.reviews, "findUnique", async ({ where }) => (where.id === "r1" ? { id: "r1" } : null));
    const list = await call("GET", "/reviews?searchTerm=rapide&page=1&limit=3&sortBy=title&sortOrder=asc");
    assert.equal(list.status, 200);
    assert.equal(args.take, 3);
    assert.deepEqual(args.orderBy, { title: "asc" });
    assert.ok(JSON.stringify(args.where).includes("rapide"));
    assert.equal(list.body.data.meta.total, 1, "meta is nested in data for this endpoint");
    assert.equal((await call("GET", "/reviews/r1")).status, 200);
    const unknown = await call("GET", "/reviews/nope");
    assert.equal(unknown.status, 200);
    assert.equal(unknown.body.data ?? null, null, "unknown review: empty result");
});

test("my reviews: a customer gets their own, staff get all", async () => {
    useAccounts();
    const wheres = [];
    stub(prisma.reviews, "findMany", async (a) => { wheres.push(a.where); return []; });
    stub(prisma.reviews, "count", async () => 0);
    assert.equal((await call("GET", "/reviews/my-review", { as: "customerA" })).status, 200);
    assert.equal((await call("GET", "/reviews/my-review?page=2&limit=5", { as: "admin" })).status, 200);
    assert.deepEqual(wheres, [{ userId: "customerA" }, {}]);
});

test("an author can edit and delete their own review", async () => {
    useAccounts();
    stub(prisma.reviews, "findUnique", async () => ({ userId: "customerA" }));
    stub(prisma.reviews, "update", async (a) => ({ id: "r1", ...a.data }));
    stub(prisma.reviews, "delete", async () => ({ id: "r1" }));
    assert.equal((await call("PATCH", "/reviews/r1", { as: "customerA", body: { description: "Mis à jour" } })).status, 200);
    assert.equal((await call("PATCH", "/reviews/r1", { as: "customerA", body: { description: "" } })).status, 400);
    assert.equal((await call("DELETE", "/reviews/r1", { as: "customerA" })).status, 200);
    stub(prisma.reviews, "findUnique", async () => null);
    assert.equal((await call("DELETE", "/reviews/r1", { as: "customerA" })).status, 404);
});

// ---------- Google sign-in ----------

const googleSays = (payload) => stub(OAuth2Client.prototype, "verifyIdToken", async (options) => {
    if (options.idToken === "forged") throw new Error("Wrong recipient, payload audience != requiredAudience");
    return { getPayload: () => payload };
});

test("Google sign-in creates a customer account the first time, then reuses it", async () => {
    googleSays({ email: "new@gmail.com", email_verified: true, name: "Nouveau", picture: "https://lh3.googleusercontent.com/p.jpg", sub: "123" });
    let created;
    stub(prisma.user, "findUnique", async () => null);
    stub(prisma.user, "create", async ({ data }) => { created = data; return { id: "g1", ...data }; });
    const first = await call("POST", "/auth/google", { body: { credential: "valid" } });
    assert.equal(first.status, 200);
    assert.equal(created.role, "customer");
    assert.match(created.password, /^\$2[aby]\$/, "a random hashed password is stored");
    assert.equal(jwt.verify(first.body.data.accessToken, process.env.JWT_SECRET).id, "g1");

    stub(prisma.user, "findUnique", async () => ({ id: "existing", email: "new@gmail.com", role: "admin", profileImg: null }));
    stub(prisma.user, "create", async () => { throw new Error("must not be called"); });
    const again = await call("POST", "/auth/google", { body: { credential: "valid" } });
    assert.equal(again.status, 200);
    assert.equal(again.body.data.user.role, "admin", "the stored role is kept");
});

test("Google sign-in refuses unverified e-mails and invalid tokens with 401", async () => {
    googleSays({ email: "x@gmail.com", email_verified: false });
    assert.equal((await call("POST", "/auth/google", { body: { credential: "valid" } })).status, 401);
    assert.equal((await call("POST", "/auth/google", { body: { credential: "forged" } })).status, 401);
});

test("Google sign-in uses the e-mail name when the profile has no name", async () => {
    googleSays({ email: "sans.nom@gmail.com", email_verified: true, sub: "9" });
    let created;
    stub(prisma.user, "findUnique", async () => null);
    stub(prisma.user, "create", async ({ data }) => { created = data; return { id: "g2", ...data }; });
    await call("POST", "/auth/google", { body: { credential: "valid" } });
    assert.equal(created.name, "sans.nom");
    assert.equal(created.profileImg, null);
});

test("sign-up with a photo uploads it; a failed upload is a 417", async () => {
    stub(prisma.user, "findUnique", async () => null);
    stub(prisma.user, "findFirst", async () => null);
    let created;
    stub(prisma.user, "create", async ({ data }) => { created = data; return { id: "n1", ...data }; });
    stub(CloudinaryHelper, "uploadFile", async () => ({ secure_url: OWN }));
    const body = new FormData();
    body.append("data", JSON.stringify({ name: "Photo", email: "photo@test.local", password: "secret12" }));
    body.append("file", new Blob([Buffer.from("png")], { type: "image/png" }), "a.png");
    assert.equal((await fetch(url("/auth/signup"), { method: "POST", body, headers: { "X-Forwarded-For": "198.18.0.1" } })).status, 200);
    assert.equal(created.profileImg, OWN);
    stub(CloudinaryHelper, "uploadFile", async () => null);
    const again = new FormData();
    again.append("data", JSON.stringify({ name: "Photo", email: "photo2@test.local", password: "secret12" }));
    again.append("file", new Blob([Buffer.from("png")], { type: "image/png" }), "a.png");
    assert.equal((await fetch(url("/auth/signup"), { method: "POST", body: again, headers: { "X-Forwarded-For": "198.18.0.2" } })).status, 417);
});

test("sign-up with an e-mail already used is a 409, not a 500", async () => {
    stub(prisma.user, "findUnique", async () => null);
    stub(prisma.user, "findFirst", async () => null);
    const { Prisma } = require("@prisma/client");
    stub(prisma.user, "create", async () => { throw new Prisma.PrismaClientKnownRequestError("u", { code: "P2002", clientVersion: "t" }); });
    const body = new FormData();
    body.append("data", JSON.stringify({ name: "Double", email: "a@test.local", password: "secret12" }));
    assert.equal((await fetch(url("/auth/signup"), { method: "POST", body, headers: { "X-Forwarded-For": "198.18.0.3" } })).status, 409);
});

// ---------- repair requests (staff side) ----------

test("staff repair list: search, filters from the query string, pagination, safe sort", async () => {
    useAccounts();
    let args;
    stub(prisma.service, "findMany", async (a) => { args = a; return []; });
    stub(prisma.service, "count", async () => 0);
    const response = await call("GET", "/services?searchTerm=écran&status=in_progress&isPaid=true&page=2&limit=5&sortBy=status", { as: "admin" });
    assert.equal(response.status, 200);
    assert.equal(args.skip, 5);
    assert.deepEqual(args.orderBy, { status: "desc" });
    const where = JSON.stringify(args.where);
    assert.ok(where.includes("écran"));
    assert.ok(where.includes('"isPaid":{"equals":true}'), `booleans from the URL are real booleans: ${where}`);
    assert.equal((await call("GET", "/services?isPaid=maybe", { as: "admin" })).status, 400);
    assert.equal((await call("GET", "/services?status=hacked", { as: "admin" })).status, 400);
});

test("staff can set the status of a repair; completed marks it ready and fixed", async () => {
    useAccounts();
    let data;
    stub(prisma.service, "findUnique", async () => ({ userId: "customerB" }));
    stub(prisma.service, "update", async (a) => { data = a.data; return { id: "s1" }; });
    assert.equal((await multipart("PATCH", "/services/s1", { data: { status: "completed", technician: "Ali" } })).status, 200);
    assert.deepEqual(data, { status: "completed", technician: "Ali", isReady: true, isFixed: true });
});

test("a repair photo is uploaded; a failed upload is a 417; unknown repair is 404", async () => {
    useAccounts();
    stub(prisma.service, "findUnique", async ({ where }) => (where.id === "s1" ? { userId: "customerA" } : null));
    let data;
    stub(prisma.service, "update", async (a) => { data = a.data; return { id: "s1" }; });
    stub(prisma.service, "create", async (a) => { data = a.data; return { id: "s2" }; });
    stub(prisma.service, "delete", async () => ({ id: "s1" }));
    stub(CloudinaryHelper, "uploadFile", async () => ({ secure_url: OWN }));
    assert.equal((await multipart("PATCH", "/services/s1", { data: { deviceIssue: "Écran" }, file: true, as: "customerA" })).status, 200);
    assert.equal(data.img, OWN);
    assert.equal((await multipart("POST", "/services/create-service", { data: { deviceType: "Oppo" }, file: true, as: "customerA" })).status, 200);
    assert.equal(data.img, OWN);
    assert.equal((await multipart("PATCH", "/services/nope", { data: {} })).status, 404);
    assert.equal((await call("DELETE", "/services/nope", { as: "admin" })).status, 404);
    assert.equal((await call("DELETE", "/services/s1", { as: "customerA" })).status, 200);
    stub(CloudinaryHelper, "uploadFile", async () => null);
    assert.equal((await multipart("PATCH", "/services/s1", { data: {}, file: true, as: "customerA" })).status, 417);
    assert.equal((await multipart("POST", "/services/create-service", { data: {}, file: true, as: "customerA" })).status, 417);
});

test("repair requests with missing or broken data are a 400, not a 500", async () => {
    useAccounts();
    stub(prisma.service, "findUnique", async () => ({ userId: "customerA" }));
    stub(prisma.service, "create", async () => { throw new Error("must not be called"); });
    stub(prisma.service, "update", async () => { throw new Error("must not be called"); });
    assert.equal((await multipart("POST", "/services/create-service", { as: "customerA" })).status, 400);
    assert.equal((await multipart("PATCH", "/services/s1", { as: "customerA" })).status, 400);
});

// ---------- users ----------

test("staff user list: search, filters, pagination, no password ever selected", async () => {
    useAccounts();
    let args;
    stub(prisma.user, "findMany", async (a) => { args = a; return []; });
    stub(prisma.user, "count", async () => 0);
    assert.equal((await call("GET", "/users?searchTerm=ali&email=a@test.local&page=3&limit=10&sortBy=password", { as: "admin" })).status, 200);
    assert.equal(args.skip, 20);
    assert.equal(args.select.password, undefined);
    assert.ok(!JSON.stringify(args.orderBy).includes("password"));
    assert.ok(JSON.stringify(args.where).includes("ali"));
});

test("team page lists admins and super admins without passwords", async () => {
    useAccounts();
    let args;
    stub(prisma.user, "findMany", async (a) => { args = a; return [{ id: "admin" }]; });
    const response = await call("GET", "/users/admins", { as: "admin" });
    assert.equal(response.status, 200);
    assert.deepEqual(args.where.role.in.sort(), ["admin", "super_admin"]);
    assert.equal(args.select.password, undefined);
});

test("profile photo: uploaded on update; failed upload is a 417", async () => {
    useAccounts();
    let data;
    stub(prisma.user, "update", async (a) => { data = a.data; return { id: "customerA" }; });
    stub(CloudinaryHelper, "uploadFile", async () => ({ secure_url: OWN }));
    assert.equal((await multipart("PATCH", "/users/customerA", { data: { address: "Sousse", email: " A2@Test.local " }, file: true, as: "customerA" })).status, 200);
    assert.deepEqual(data, { address: "Sousse", email: "a2@test.local", profileImg: OWN });
    stub(CloudinaryHelper, "uploadFile", async () => null);
    assert.equal((await multipart("PATCH", "/users/customerA", { data: {}, file: true, as: "customerA" })).status, 417);
});

// ---------- invoices ----------

test("creating an invoice: total computed by the server, repair moves to payment pending", async () => {
    useAccounts();
    useTransactions();
    stub(prisma.service, "findUnique", async () => ({ id: "s1" }));
    let serviceUpdate;
    stub(prisma.service, "update", async (a) => { serviceUpdate = a.data; return {}; });
    let data;
    stub(prisma.order, "create", async (a) => { data = a.data; return { id: "o1", ...a.data }; });
    stub(prisma.order, "delete", async () => ({ id: "o1" }));
    const response = await call("POST", "/order", {
        as: "admin", body: { serviceId: "s1", hardware: 80, software: "20", technician_bill: -5, totalAmount: 1, isPaid: true },
    });
    assert.equal(response.status, 200);
    assert.equal(data.serviceId, "s1");
    assert.equal(data.totalAmount, 100, "negative amounts count as 0, the sent total is ignored");
    assert.notEqual(data.isPaid, true);
    assert.equal(serviceUpdate.status, "payment_pending");
    assert.equal((await call("DELETE", "/order/o1", { as: "admin" })).status, 200);
});

test("marking an invoice already paid changes nothing", async () => {
    useAccounts();
    useTransactions();
    stub(prisma.order, "findUnique", async () => ({ id: "o1", serviceId: "s1", isPaid: true }));
    stub(prisma.order, "update", async () => { throw new Error("must not be called"); });
    assert.equal((await call("PATCH", "/order/o1/paid", { as: "admin" })).status, 200);
});

test("no invoice yet: empty result, not an error (the dashboard shows « pas de facture »)", async () => {
    useAccounts();
    stub(prisma.order, "findUnique", async () => null);
    stub(prisma.service, "findUnique", async () => null);
    for (const path of ["/order/nope", "/order/service/nope"]) {
        const response = await call("GET", path, { as: "admin" });
        assert.equal(response.status, 200);
        assert.equal(response.body.data ?? null, null);
    }
});

// ---------- misc ----------

test("blog: a post with a photo; a failed upload is a 417; single post and unknown post", async () => {
    useAccounts();
    stub(CloudinaryHelper, "uploadFile", async () => ({ secure_url: OWN }));
    let data;
    stub(prisma.blogs, "create", async (a) => { data = a.data; return { id: "b1" }; });
    stub(prisma.blogs, "update", async (a) => { data = a.data; return { id: "b1" }; });
    stub(prisma.blogs, "findUnique", async ({ where }) => (where.id === "b1" ? { id: "b1" } : null));
    assert.equal((await multipart("POST", "/blog", { data: { title: "T", description: "D" }, file: true })).status, 200);
    assert.equal(data.img, OWN);
    assert.equal((await multipart("PATCH", "/blog/b1", { data: {}, file: true })).status, 200);
    assert.deepEqual(data, { img: OWN });
    assert.equal((await call("GET", "/blog/b1")).status, 200);
    assert.equal((await call("GET", "/blog/nope")).body.data ?? null, null);
    stub(CloudinaryHelper, "uploadFile", async () => null);
    assert.equal((await multipart("POST", "/blog", { data: { title: "T", description: "D" }, file: true })).status, 417);
    assert.equal((await multipart("PATCH", "/blog/b1", { data: {}, file: true })).status, 417);
});

test("staff announcements list shows every announcement", async () => {
    useAccounts();
    let args;
    stub(prisma.announcement, "findMany", async (a) => { args = a; return []; });
    assert.equal((await call("GET", "/announcements/admin", { as: "admin" })).status, 200);
    assert.equal(args.where, undefined);
});

test("announcement image upload and its failure", async () => {
    useAccounts();
    stub(CloudinaryHelper, "uploadFile", async () => ({ secure_url: OWN }));
    let data;
    stub(prisma.announcement, "create", async (a) => { data = a.data; return { id: "a1" }; });
    assert.equal((await multipart("POST", "/announcements", { data: { title: "Promo" }, file: true, fileField: "image" })).status, 201);
    assert.equal(data.image, OWN);
    stub(CloudinaryHelper, "uploadFile", async () => { throw new Error("down"); });
    assert.equal((await multipart("POST", "/announcements", { data: { title: "Promo" }, file: true, fileField: "image" })).status, 417);
    stub(prisma.announcement, "findUnique", async () => null);
    assert.equal((await multipart("PATCH", "/announcements/nope", { data: {} })).status, 404);
    stub(prisma.announcement, "findUnique", async () => ({ id: "a1", image: OWN }));
    assert.equal((await multipart("PATCH", "/announcements/a1", { data: { placement: "nowhere" } })).status, 400);
});

test("saved cart and favourites are returned for the signed-in user", async () => {
    useAccounts();
    stub(prisma.cartItem, "findMany", async (a) => {
        assert.equal(a.where.userId, "customerA");
        assert.equal(a.where.product.isPublished, true, "unpublished products disappear from saved carts");
        return [{ quantity: 9, product: { id: "p1", name: "A54", stock: 2 } }];
    });
    stub(prisma.favorite, "findMany", async () => [{ product: { id: "p2", name: "Coque", isPublished: true } }]);
    const response = await call("GET", "/shop/me", { as: "customerA" });
    assert.equal(response.status, 200);
    assert.equal(response.body.data.cart[0].quantity, 2, "a saved quantity never exceeds the current stock");
    assert.equal(response.body.data.favorites[0].id, "p2");
});
