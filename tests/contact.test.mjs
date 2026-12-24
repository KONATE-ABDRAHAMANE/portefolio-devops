
import { test } from "node:test";
import assert from "node:assert/strict";

import { createHandler } from "../lib/contact.mjs";

const origin = "https://test.example";

const env = {
  ALLOWED_ORIGINS: origin,

  RESEND_API_KEY: "test-secret",
  RESEND_FROM: "sender@example.test",
  CONTACT_EMAIL: "owner@example.test",

  TURNSTILE_SITE_KEY: "public-key",
  TURNSTILE_SECRET_KEY: "test-turnstile",

  SMS_ENABLED: "true",

  TWILIO_ACCOUNT_SID: "AC" + "a".repeat(32),
  TWILIO_AUTH_TOKEN: "test-twilio",
  TWILIO_FROM: "+12025550100",
  CONTACT_PHONE: "+33612345678"
};

const base = {
  name: "Test Visitor",
  token: "valid-token",
  consent: true,
  website: ""
};

const email = {
  ...base,
  mode: "email",
  email: "visitor@example.test",
  subject: "Projet",
  message: "Bonjour, voici une demande de contact."
};

const callback = {
  ...base,
  mode: "callback",
  phone: "06 00 00 00 00",
  slot: "morning",
  context: "Une offre de stage",
  smsConsent: true
};

function setup(overrides = {}, options = {}) {
  const calls = [];

  const handler = createHandler(
    { ...env, ...overrides },

    async (url, opts) => {
      calls.push({ url, opts });

      if (url.includes("cloudflare")) {
        return Response.json({
          success: !options.badCaptcha,
          hostname: "test.example",
          action: "portfolio_contact"
        });
      }

      if (url.includes("resend")) {
        return Response.json(
          {},
          { status: options.badMail ? 500 : 200 }
        );
      }

      if (url.includes("twilio")) {
        return Response.json(
          {},
          { status: options.badSms ? 500 : 201 }
        );
      }

      throw Error("Unexpected URL: " + url);
    }
  );

  const post = (body, src = origin) =>
    handler(
      new Request(origin + "/api/contact", {
        method: "POST",
        headers: {
          origin: src,
          "content-type": "application/json"
        },
        body: JSON.stringify(body)
      })
    );

  return { calls, handler, post };
}

// 1. Configuration publique
test("Public config ne divulgue aucun secret", async () => {
  const { handler } = setup();

  const response = await handler(
    new Request(origin + "/api/contact")
  );

  assert.deepEqual(
    await response.json(),
    {
      siteKey: "public-key",
      emailEnabled: true,
      smsEnabled: true
    }
  );
});

// 2. Origine non autorisée
test("Origine non autorisée", async () => {
  const { calls, post } = setup();

  const response = await post(
    email,
    "https://evil.example"
  );

  assert.equal(response.status, 403);
  assert.equal(calls.length, 0);
});

// 3. Message email
test("Email transmis sans SMS", async () => {
  const { calls, post } = setup();

  const response = await post(email);

  assert.deepEqual(
    await response.json(),
    {
      ok: true,
      mode: "email",
      smsQueued: false,
      visitorSmsQueued: false
    }
  );

  assert.equal(calls.length, 2);

  const payload = JSON.parse(
    calls[1].opts.body
  );

  assert.deepEqual(
    payload.to,
    [env.CONTACT_EMAIL]
  );

  assert.equal(
    payload.reply_to,
    email.email
  );
});

// 4. Demande de rappel : deux SMS
test("Rappel : notification propriétaire et confirmation visiteur", async () => {
  const { calls, post } = setup();

  const response = await post(callback);

  assert.deepEqual(
    await response.json(),
    {
      ok: true,
      mode: "callback",
      smsQueued: true,
      visitorSmsQueued: true
    }
  );

  // Turnstile + Resend + 2 SMS Twilio
  assert.equal(calls.length, 4);

  const ownerSms = calls[2].opts.body;
  const visitorSms = calls[3].opts.body;

  assert.equal(
    ownerSms.get("To"),
    env.CONTACT_PHONE
  );

  assert.match(
    ownerSms.get("Body"),
    /nouvelle demande de rappel/i
  );

  assert.equal(
    visitorSms.get("To"),
    "+33600000000"
  );

  assert.match(
    visitorSms.get("Body"),
    /demande de rappel/i
  );
});

// 5. Consentement SMS obligatoire
test("Rappel refusé si consentement SMS absent", async () => {
  const { calls, post } = setup();

  const response = await post({
    ...callback,
    smsConsent: false
  });

  assert.equal(response.status, 400);
  assert.equal(calls.length, 0);
});

// 6. SMS désactivés
test("SMS désactivés : email uniquement", async () => {
  const { calls, post } = setup({
    SMS_ENABLED: "false"
  });

  const response = await post(callback);

  assert.deepEqual(
    await response.json(),
    {
      ok: true,
      mode: "callback",
      smsQueued: false,
      visitorSmsQueued: false
    }
  );

  assert.equal(calls.length, 2);
});

// 7. SMS refusés par Twilio
test("Échec SMS : email conservé", async () => {
  const { calls, post } = setup(
    {},
    { badSms: true }
  );

  const response = await post(callback);

  assert.deepEqual(
    await response.json(),
    {
      ok: true,
      mode: "callback",
      smsQueued: false,
      visitorSmsQueued: false
    }
  );

  assert.equal(calls.length, 4);
});

// 8. Email refusé
test("Email refusé : aucun SMS envoyé", async () => {
  const { calls, post } = setup(
    {},
    { badMail: true }
  );

  const response = await post(callback);

  assert.equal(response.status, 502);
  assert.equal(calls.length, 2);
});

// 9. CAPTCHA refusé
test("CAPTCHA refusé : aucun email ni SMS", async () => {
  const { calls, post } = setup(
    {},
    { badCaptcha: true }
  );

  const response = await post(email);

  assert.equal(response.status, 400);
  assert.equal(calls.length, 1);
});

// 10. Données invalides
test("Champs invalides : aucun appel extérieur", async () => {
  const { calls, post } = setup();

  const invalid = [
    { ...email, token: "" },
    { ...email, consent: false },
    { ...callback, phone: "123" },
    { ...email, website: "spam" },
    { ...callback, slot: "__proto__" },
    { ...callback, smsConsent: false }
  ];

  for (const payload of invalid) {
    const response = await post(payload);

    assert.equal(response.status, 400);
  }

  assert.equal(calls.length, 0);
});

// 11. Service non configuré
test("Service non configuré : échec explicite", async () => {
  const { post } = setup({
    RESEND_API_KEY: ""
  });

  const response = await post(email);

  assert.equal(response.status, 503);
});

// 12. Méthode HTTP incorrecte
test("Méthode GET sur POST non autorisée", async () => {
  const { handler } = setup();

  const response = await handler(
    new Request(origin + "/api/contact", {
      method: "DELETE",
      headers: { origin }
    })
  );

  assert.equal(response.status, 405);
});

