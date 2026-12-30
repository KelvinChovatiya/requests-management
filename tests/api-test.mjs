import assert from "node:assert/strict";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";

function extractCookie(response) {
  const raw = response.headers.get("set-cookie");
  assert.ok(raw, "Expected Set-Cookie header from /api/demo-role");
  return raw.split(";")[0];
}

async function api(path, { method = "GET", cookie, body, rawBody } = {}) {
  const headers = {};
  if (cookie) {
    headers.Cookie = cookie;
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: rawBody ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });

  const json = await res.json();
  return { status: res.status, json, res };
}

let passed = 0;
async function test(name, fn) {
  await fn();
  passed += 1;
  console.log(`PASS  ${name}`);
}

async function main() {
  console.log(`Running API tests against ${BASE_URL}\n`);

  // Obtain signed demo cookies
  const creatorLogin = await api("/api/demo-role", {
    method: "POST",
    body: { role: "Creator" },
  });
  assert.equal(creatorLogin.status, 200);
  const creatorCookie = extractCookie(creatorLogin.res);

  const reviewerLogin = await api("/api/demo-role", {
    method: "POST",
    body: { role: "Reviewer" },
  });
  assert.equal(reviewerLogin.status, 200);
  const reviewerCookie = extractCookie(reviewerLogin.res);

  // 1. Unauthorized user cannot list or create requests
  await test("Unauthorized user receives 401 UNAUTHORIZED", async () => {
    const getRes = await api("/api/requests");
    assert.equal(getRes.status, 401);
    assert.equal(getRes.json.error.code, "UNAUTHORIZED");

    const postRes = await api("/api/requests", {
      method: "POST",
      body: { title: "Valid title", description: "Valid request description here." },
    });
    assert.equal(postRes.status, 401);
    assert.equal(postRes.json.error.code, "UNAUTHORIZED");
  });

  // 2. Tampered cookie rejected
  await test("Tampered session cookie receives 401 UNAUTHORIZED", async () => {
    const res = await api("/api/requests", {
      cookie: "demo_session=Creator.9999999999.deadbeef",
    });
    assert.equal(res.status, 401);
    assert.equal(res.json.error.code, "UNAUTHORIZED");
  });

  // 3. Invalid demo role rejected
  await test("Invalid demo role returns 400 VALIDATION_ERROR", async () => {
    const res = await api("/api/demo-role", {
      method: "POST",
      body: { role: "Admin" },
    });
    assert.equal(res.status, 400);
    assert.equal(res.json.error.code, "VALIDATION_ERROR");
  });

  // 4. Create valid request starts as Draft and ignores spoofed fields
  let draftId = "";
  await test("Create valid request returns 201 and starts as Draft", async () => {
    const res = await api("/api/requests", {
      method: "POST",
      cookie: creatorCookie,
      body: {
        title: "Test laptop charger",
        description: "Need a spare 65W USB-C charger for travel work.",
        status: "Approved",
        createdBy: "spoofed-user",
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.json.success, true);
    assert.equal(res.json.data.status, "Draft");
    assert.equal(res.json.data.createdBy, "user-creator-1");
    draftId = res.json.data.id;
  });

  // 5. Reject short title
  await test("Reject request with short title", async () => {
    const res = await api("/api/requests", {
      method: "POST",
      cookie: creatorCookie,
      body: {
        title: "Hi",
        description: "This description is long enough to pass.",
      },
    });
    assert.equal(res.status, 400);
    assert.equal(res.json.error.code, "VALIDATION_ERROR");
  });

  // 6. Reject short description
  await test("Reject request with short description", async () => {
    const res = await api("/api/requests", {
      method: "POST",
      cookie: creatorCookie,
      body: {
        title: "Valid title",
        description: "Too short",
      },
    });
    assert.equal(res.status, 400);
    assert.equal(res.json.error.code, "VALIDATION_ERROR");
  });

  // 7. Reject malformed JSON
  await test("Reject malformed JSON payload", async () => {
    const res = await api("/api/requests", {
      method: "POST",
      cookie: creatorCookie,
      rawBody: "{not-json",
    });
    assert.equal(res.status, 400);
    assert.equal(res.json.error.code, "INVALID_JSON");
  });

  // 8. Reviewer cannot create requests
  await test("Reviewer cannot create a request (403 FORBIDDEN)", async () => {
    const res = await api("/api/requests", {
      method: "POST",
      cookie: reviewerCookie,
      body: {
        title: "Reviewer request",
        description: "Reviewers should not be allowed to create requests.",
      },
    });
    assert.equal(res.status, 403);
    assert.equal(res.json.error.code, "FORBIDDEN");
  });

  // 9. Reviewer cannot submit a Draft
  await test("Reviewer cannot submit a Draft (403 FORBIDDEN)", async () => {
    const res = await api(`/api/requests/${draftId}/transition`, {
      method: "PATCH",
      cookie: reviewerCookie,
      body: { action: "SUBMIT" },
    });
    assert.equal(res.status, 403);
    assert.equal(res.json.error.code, "FORBIDDEN");
  });

  // 10. Creator can submit a Draft
  await test("Creator can submit a Draft", async () => {
    const res = await api(`/api/requests/${draftId}/transition`, {
      method: "PATCH",
      cookie: creatorCookie,
      body: { action: "SUBMIT" },
    });
    assert.equal(res.status, 200);
    assert.equal(res.json.data.status, "Submitted");
  });

  // 11. Creator cannot approve a Submitted request
  await test("Creator cannot approve a Submitted request (403 FORBIDDEN)", async () => {
    const res = await api(`/api/requests/${draftId}/transition`, {
      method: "PATCH",
      cookie: creatorCookie,
      body: { action: "APPROVE" },
    });
    assert.equal(res.status, 403);
    assert.equal(res.json.error.code, "FORBIDDEN");
  });

  // 12. Reviewer can approve a Submitted request
  await test("Reviewer can approve a Submitted request", async () => {
    const res = await api(`/api/requests/${draftId}/transition`, {
      method: "PATCH",
      cookie: reviewerCookie,
      body: { action: "APPROVE" },
    });
    assert.equal(res.status, 200);
    assert.equal(res.json.data.status, "Approved");
  });

  // 13. Approved request cannot be cancelled
  await test("Approved request cannot be cancelled (409 INVALID_TRANSITION)", async () => {
    const res = await api(`/api/requests/${draftId}/transition`, {
      method: "PATCH",
      cookie: creatorCookie,
      body: { action: "CANCEL" },
    });
    assert.equal(res.status, 409);
    assert.equal(res.json.error.code, "INVALID_TRANSITION");
  });

  // 14. Reviewer can reject a Submitted request, and Rejected cannot be approved
  await test("Reviewer can reject Submitted request; Rejected cannot be approved", async () => {
    const created = await api("/api/requests", {
      method: "POST",
      cookie: creatorCookie,
      body: {
        title: "Reject test item",
        description: "Created to verify rejection and terminal state rules.",
      },
    });
    assert.equal(created.status, 201);
    const id = created.json.data.id;

    const submitted = await api(`/api/requests/${id}/transition`, {
      method: "PATCH",
      cookie: creatorCookie,
      body: { action: "SUBMIT" },
    });
    assert.equal(submitted.status, 200);
    assert.equal(submitted.json.data.status, "Submitted");

    const rejected = await api(`/api/requests/${id}/transition`, {
      method: "PATCH",
      cookie: reviewerCookie,
      body: { action: "REJECT" },
    });
    assert.equal(rejected.status, 200);
    assert.equal(rejected.json.data.status, "Rejected");

    const approveAfterReject = await api(`/api/requests/${id}/transition`, {
      method: "PATCH",
      cookie: reviewerCookie,
      body: { action: "APPROVE" },
    });
    assert.equal(approveAfterReject.status, 409);
    assert.equal(approveAfterReject.json.error.code, "INVALID_TRANSITION");
  });

  // 15. Creator can cancel Draft and Submitted requests
  await test("Creator can cancel Draft and Submitted requests", async () => {
    const draft = await api("/api/requests", {
      method: "POST",
      cookie: creatorCookie,
      body: {
        title: "Cancel draft test",
        description: "Created to verify cancelling a Draft request.",
      },
    });
    const cancelDraft = await api(
      `/api/requests/${draft.json.data.id}/transition`,
      {
        method: "PATCH",
        cookie: creatorCookie,
        body: { action: "CANCEL" },
      }
    );
    assert.equal(cancelDraft.status, 200);
    assert.equal(cancelDraft.json.data.status, "Cancelled");

    const submitted = await api("/api/requests", {
      method: "POST",
      cookie: creatorCookie,
      body: {
        title: "Cancel submitted test",
        description: "Created to verify cancelling a Submitted request.",
      },
    });
    await api(`/api/requests/${submitted.json.data.id}/transition`, {
      method: "PATCH",
      cookie: creatorCookie,
      body: { action: "SUBMIT" },
    });
    const cancelSubmitted = await api(
      `/api/requests/${submitted.json.data.id}/transition`,
      {
        method: "PATCH",
        cookie: creatorCookie,
        body: { action: "CANCEL" },
      }
    );
    assert.equal(cancelSubmitted.status, 200);
    assert.equal(cancelSubmitted.json.data.status, "Cancelled");
  });

  // 16. Missing request returns 404 NOT_FOUND
  await test("Missing request returns 404 NOT_FOUND", async () => {
    const res = await api("/api/requests/does-not-exist", {
      cookie: creatorCookie,
    });
    assert.equal(res.status, 404);
    assert.equal(res.json.error.code, "NOT_FOUND");
  });

  console.log(`\nAll ${passed} API test cases passed.`);
}

main().catch((err) => {
  console.error("\nTEST FAILED:", err);
  process.exit(1);
});
