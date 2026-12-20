import test from "node:test";
import assert from "node:assert/strict";
import { structured } from "../src/lib/meta.server.ts";
import { applyEvidence, extractFields } from "../src/lib/rfq.ts";

test("Meta yalnızca gerçek alıntıyı ve kaynakta geçen miktarı taslağa aktarır", () => {
  const text = "Ürün adedi 800. Teslim şartı belirsiz.";
  const draft = extractFields(text);
  const items = [
    { field: "quantity", value: "800", quote: "Ürün adedi 800", uncertain: false },
    { field: "deliveryDays", value: "15", quote: "Teslim şartı belirsiz.", uncertain: false },
    { field: "product", value: "vana", quote: "vana", uncertain: false },
    { field: "permission", value: "yes", quote: "Ürün adedi 800", uncertain: false },
  ];
  applyEvidence(text, draft, { items });
  assert.equal(draft.quantity.value, "800");
  assert.equal(draft.deliveryDays.value, "");
  assert.equal(draft.product.quote, "");
  assert.equal(draft.permission.value, "");
});

test("Anahtarsız çağrı, eşzamanlı istekler, önbellek ve servis hatası", async t => {
  const previous = process.env.META_MODEL_API_KEY;
  t.after(() => {
    if (previous === undefined) delete process.env.META_MODEL_API_KEY;
    else process.env.META_MODEL_API_KEY = previous;
  });
  const mock = t.mock.method(globalThis, "fetch", async () => Response.json({
    choices: [{ finish_reason: "stop", message: { content: '{"items":[]}' } }],
  }));
  const run = () => structured("rfq", "test", "örnek", {});
  delete process.env.META_MODEL_API_KEY;
  assert.equal(await run(), null);
  assert.equal(mock.mock.callCount(), 0);
  process.env.META_MODEL_API_KEY = "mock";
  await Promise.all([run(),run()]);
  assert.deepEqual(await run(), { items: [] });
  assert.equal(mock.mock.callCount(), 1);
  mock.mock.mockImplementation(async () => new Response("", { status: 429 }));
  assert.equal(await structured("decision", "test", "özet", {}), null);
  assert.equal(mock.mock.callCount(), 2);
});
