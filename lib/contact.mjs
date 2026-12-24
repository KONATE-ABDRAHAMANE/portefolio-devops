
const text = (value) =>
  typeof value === "string" ? value.trim() : "";

const within = (value, min, max) =>
  value.length >= min && value.length <= max;

const slots = {
  any: "Sans préférence",
  morning: "Matin",
  afternoon: "Après-midi",
  evening: "Fin de journée"
};

const e164 = /^\+[1-9]\d{7,14}$/;

function normalizePhone(value) {
  let phone = text(value).replace(/[\s().-]/g, "");

  if (/^0[1-9]\d{8}$/.test(phone)) {
    phone = "+33" + phone.slice(1);
  }

  if (phone.startsWith("00")) {
    phone = "+" + phone.slice(2);
  }

  return phone;
}

export function createHandler(
  env = process.env,
  requestFetch = globalThis.fetch
) {
  const allows = new Set(
    (env.ALLOWED_ORIGINS || "")
      .split(",")
      .map(s => s.trim())
      .filter(Boolean)
  );

  const emailEnabled = !!(
    env.RESEND_API_KEY &&
    env.RESEND_FROM &&
    env.CONTACT_EMAIL &&
    env.TURNSTILE_SECRET_KEY &&
    env.TURNSTILE_SITE_KEY &&
    allows.size
  );

  const smsEnabled =
    emailEnabled &&
    env.SMS_ENABLED === "true" &&
    /^AC[0-9a-f]{32}$/i.test(env.TWILIO_ACCOUNT_SID || "") &&
    !!env.TWILIO_AUTH_TOKEN &&
    e164.test(env.TWILIO_FROM || "") &&
    e164.test(env.CONTACT_PHONE || "");

  return async function handler(request) {
    const origin = request.headers.get("origin");
    const permitted = !!origin && allows.has(origin);

    const headers = {
      "Cache-Control": "no-store",
      "Vary": "Origin",
      "X-Content-Type-Options": "nosniff"
    };

    if (permitted) {
      Object.assign(headers, {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "600"
      });
    }

    const respond = (status, data) =>
      new Response(JSON.stringify(data), {
        status,
        headers: {
          ...headers,
          "Content-Type": "application/json; charset=utf-8"
        }
      });

    if (origin && !permitted) {
      return respond(403, {
        error: "Origine non autorisée."
      });
    }

    if (request.method === "OPTIONS") {
      return permitted
        ? new Response(null, { status: 204, headers })
        : respond(403, { error: "Origine non autorisée." });
    }

    if (request.method === "GET") {
      return respond(200, {
        siteKey: emailEnabled ? env.TURNSTILE_SITE_KEY : "",
        emailEnabled,
        smsEnabled
      });
    }

    if (request.method !== "POST") {
      return respond(405, {
        error: "Méthode non autorisée."
      });
    }

    if (!permitted) {
      return respond(403, {
        error: "Origine non autorisée."
      });
    }

    if (!emailEnabled) {
      return respond(503, {
        error: "Service de contact non configuré."
      });
    }

    if (
      !(request.headers.get("content-type") || "")
        .toLowerCase()
        .startsWith("application/json")
    ) {
      return respond(415, {
        error: "Format non accepté."
      });
    }

    let data;

    try {
      if (
        Number(request.headers.get("content-length")) > 12000
      ) {
        return respond(413, {
          error: "Message trop volumineux."
        });
      }

      const raw = await request.text();

      if (new TextEncoder().encode(raw).length > 12000) {
        return respond(413, {
          error: "Message trop volumineux."
        });
      }

      data = JSON.parse(raw);
    } catch {
      return respond(400, {
        error: "Requête invalide."
      });
    }

    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) {
      return respond(400, {
        error: "Requête invalide."
      });
    }

    const { mode, consent } = data;

    const name = text(data.name);
    const token = text(data.token);

    if (
      !["email", "callback"].includes(mode) ||
      consent !== true ||
      !within(name, 2, 80) ||
      text(data.website) ||
      !within(token, 1, 2048)
    ) {
      return respond(400, {
        error: "Vérifie les champs et la validation anti-spam."
      });
    }

    let subject;
    let body;
    let reply;

    let visitorPhone = "";

    if (mode === "email") {
      const email = text(data.email);
      const topic = text(data.subject);
      const message = text(data.message);

      if (
        !within(email, 3, 254) ||
        !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ||
        !within(topic, 2, 100) ||
        !within(message, 10, 2500)
      ) {
        return respond(400, {
          error: "Vérifie ton e-mail, ton objet et ton message."
        });
      }

      subject = "Portfolio : nouveau message";

      body = [
        "Nouveau message depuis le portfolio.",
        "",
        "Nom : " + name,
        "E-mail : " + email,
        "Objet : " + topic,
        "",
        message
      ].join("\n");

      reply = email;

    } else {
      visitorPhone = normalizePhone(data.phone);

      const context = text(data.context);

      if (
        !e164.test(visitorPhone) ||
        !Object.hasOwn(slots, data.slot) ||
        context.length > 1200
      ) {
        return respond(400, {
          error: "Indique un numéro valide et un créneau."
        });
      }

      // Consentement SMS spécifique au mode rappel
      if (smsEnabled && data.smsConsent !== true) {
        return respond(400, {
          error: "Le consentement SMS est obligatoire pour la confirmation."
        });
      }

      subject = "Portfolio : demande de rappel";

      body = [
        "Nouvelle demande de rappel depuis le portfolio.",
        "",
        "Nom : " + name,
        "Téléphone : " + visitorPhone,
        "Créneau : " + slots[data.slot],
        "",
        "Contexte : " + (
          context || "Non renseigné"
        )
      ].join("\n");
    }

    const call = (url, opts) =>
      requestFetch(url, {
        ...opts,
        signal: AbortSignal.timeout(10000)
      });

    // 1. Vérification Cloudflare Turnstile
    try {
      const verification = await call(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          body: new URLSearchParams({
            secret: env.TURNSTILE_SECRET_KEY,
            response: token
          })
        }
      );

      const challenge = await verification.json();

      if (
        !verification.ok ||
        !challenge.success ||
        challenge.hostname !== new URL(origin).hostname ||
        challenge.action !== "portfolio_contact"
      ) {
        return respond(400, {
          error: "Vérification anti-spam échouée. Réessaie."
        });
      }

    } catch {
      return respond(503, {
        error: "Vérification momentanément indisponible."
      });
    }

    // 2. Envoi de l'email via Resend
    try {
      const sent = await call(
        "https://api.resend.com/emails",
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + env.RESEND_API_KEY,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            from: env.RESEND_FROM,
            to: [env.CONTACT_EMAIL],
            subject,
            text: body,
            ...(reply ? { reply_to: reply } : {})
          })
        }
      );

      if (!sent.ok) {
        return respond(502, {
          error: "Le message n'a pas pu être transmis. Réessaie plus tard."
        });
      }

    } catch {
      return respond(502, {
        error: "Le service e-mail est momentanément indisponible."
      });
    }

    // 3. SMS uniquement pour les demandes de rappel
    let smsQueued = false;
    let visitorSmsQueued = false;

    async function sendTwilio(to, message) {
      const sent = await call(
        "https://api.twilio.com/2010-04-01/Accounts/" +
          env.TWILIO_ACCOUNT_SID +
          "/Messages.json",
        {
          method: "POST",
          headers: {
            Authorization:
              "Basic " +
              Buffer.from(
                env.TWILIO_ACCOUNT_SID +
                ":" +
                env.TWILIO_AUTH_TOKEN
              ).toString("base64")
          },
          body: new URLSearchParams({
            To: to,
            From: env.TWILIO_FROM,
            Body: message
          })
        }
      );

      return sent.ok;
    }

    if (mode === "callback" && smsEnabled) {

      // SMS 1 : notification personnelle
      try {
        smsQueued = await sendTwilio(
          env.CONTACT_PHONE,
          "Portfolio : nouvelle demande de rappel. Consulte ton e-mail."
        );
      } catch {
        smsQueued = false;
      }

      // SMS 2 : confirmation au visiteur
      if (data.smsConsent === true) {
        try {
          visitorSmsQueued = await sendTwilio(
            visitorPhone,
            "Bonjour, votre demande de rappel auprès d'Abdrahamane KONATE a bien été reçue. Vous serez recontacté prochainement."
          );
        } catch {
          visitorSmsQueued = false;
        }
      }
    }

    return respond(200, {
      ok: true,
      mode,
      smsQueued,
      visitorSmsQueued
    });
  };
}

