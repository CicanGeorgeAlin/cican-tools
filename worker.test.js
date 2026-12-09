import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

function makeRequest(path = "/api/audit", options = {}) {
  return new Request("https://sitepilot.example" + path, options);
}

function makeEnv({ allowed = true, apiKey } = {}) {
  return {
    SITEPILOT_LIMITER: {
      limit: async () => ({ success: allowed })
    },
    PAGESPEED_API_KEY: apiKey,
    ASSETS: {
      fetch: async () => new Response("static asset")
    }
  };
}

test("rejects non-POST audit requests", async () => {
  const response = await worker.fetch(makeRequest("/api/audit"), makeEnv());
  assert.equal(response.status, 405);
});

test("rejects cross-origin audit requests", async () => {
  const request = makeRequest("/api/audit", {
    method: "POST",
    headers: { Origin: "https://attacker.example", "Content-Type": "application/json" },
    body: JSON.stringify({ url: "https://example.com" })
  });
  const response = await worker.fetch(request, makeEnv());
  assert.equal(response.status, 403);
});

test("fails closed if the rate-limit binding is missing", async () => {
  const response = await worker.fetch(
    makeRequest("/api/audit", {
      method: "POST",
      headers: { Origin: "https://sitepilot.example", "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://example.com" })
    }),
    { ASSETS: { fetch: async () => new Response("static") } }
  );
  assert.equal(response.status, 503);
});

test("returns 429 when the rate-limit binding denies a request", async () => {
  const response = await worker.fetch(
    makeRequest("/api/audit", {
      method: "POST",
      headers: { Origin: "https://sitepilot.example", "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://example.com" })
    }),
    makeEnv({ allowed: false })
  );
  assert.equal(response.status, 429);
});

test("rejects private and malformed target URLs before calling Google", async () => {
  const originalFetch = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    throw new Error("Google should not be called for invalid targets");
  };
  try {
    for (const target of [
      "http://127.0.0.1/",
      "http://192.168.1.10/",
      "http://localhost/",
      "ftp://example.com/",
      "https://user:pass@example.com/",
      "https://example.com:8443/"
    ]) {
      const response = await worker.fetch(
        makeRequest("/api/audit", {
          method: "POST",
          headers: { Origin: "https://sitepilot.example", "Content-Type": "application/json" },
          body: JSON.stringify({ url: target })
        }),
        makeEnv()
      );
      assert.equal(response.status, 400, target);
    }
    assert.equal(called, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("returns Lighthouse scores without requiring an API key", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl;
  globalThis.fetch = async (input) => {
    requestedUrl = new URL(String(input));
    return new Response(JSON.stringify({
      lighthouseResult: {
        categories: {
          performance: { score: 0.91 },
          accessibility: { score: 0.88 },
          "best-practices": { score: 0.95 },
          seo: { score: 0.99 }
        },
        audits: {
          "first-contentful-paint": { displayValue: "1.2 s", numericValue: 1200 },
          "largest-contentful-paint": { displayValue: "2.1 s", numericValue: 2100 }
        }
      }
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const response = await worker.fetch(
      makeRequest("/api/audit", {
        method: "POST",
        headers: { Origin: "https://sitepilot.example", "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://example.com/" })
      }),
      makeEnv()
    );
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.deepEqual(data.scores, {
      performance: 91,
      accessibility: 88,
      bestPractices: 95,
      seo: 99
    });
    assert.equal(data.metrics["first-contentful-paint"].displayValue, "1.2 s");
    assert.equal(requestedUrl.searchParams.has("key"), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("returns a clear setup message when Google PageSpeed quota is exhausted", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    error: { message: "Quota exceeded for quota metric 'Queries' and limit 'Queries per day'." }
  }), { status: 429, headers: { "Content-Type": "application/json" } });
  try {
    const response = await worker.fetch(
      makeRequest("/api/audit", {
        method: "POST",
        headers: { Origin: "https://sitepilot.example", "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://example.com/" })
      }),
      makeEnv()
    );
    assert.equal(response.status, 429);
    const data = await response.json();
    assert.match(data.error, /project-specific PageSpeed API key/i);
    assert.match(data.error, /PAGESPEED_API_KEY/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("uses a configured API key without exposing it in the response", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl;
  globalThis.fetch = async (input) => {
    requestedUrl = new URL(String(input));
    return new Response(JSON.stringify({ lighthouseResult: { categories: {}, audits: {} } }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  };
  try {
    const response = await worker.fetch(
      makeRequest("/api/audit", {
        method: "POST",
        headers: { Origin: "https://sitepilot.example", "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://example.com/" })
      }),
      makeEnv({ apiKey: "test-secret-key" })
    );
    assert.equal(response.status, 200);
    assert.equal(requestedUrl.searchParams.get("key"), "test-secret-key");
    const responseText = await response.text();
    assert.equal(responseText.includes("test-secret-key"), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("serves static assets through the ASSETS binding", async () => {
  const response = await worker.fetch(makeRequest("/"), makeEnv());
  assert.equal(await response.text(), "static asset");
});
