
"use strict";

const form = document.getElementById("contact-form");
const submit = document.getElementById("submit");
const status = document.getElementById("form-status");

const endpoint = window.PORTFOLIO_CONFIG.contactEndpoint;

const tabs = document.querySelectorAll(".form-tab");

const emailFields = document.getElementById("email-fields");
const callbackFields = document.getElementById("callback-fields");

const challenge = document.getElementById("challenge");

const smsConsentLabel =
  document.getElementById("sms-consent-label");

const smsConsent =
  form.querySelector('[name="smsConsent"]');

const smsNote = document.getElementById("sms-note");

let mode = "email";
let config = null;
let widgetId = null;
let turnstileToken = "";

// Afficher un message
function setStatus(message) {
  status.textContent = message;
}

// Initialisation du CAPTCHA
function renderChallenge() {
  if (
    !config ||
    !window.turnstile ||
    !config.emailEnabled ||
    widgetId !== null
  ) {
    return;
  }

  challenge.hidden = false;

  widgetId = window.turnstile.render("#challenge", {
    sitekey: config.siteKey,
    action: "portfolio_contact",

    callback: (token) => {
      turnstileToken = token;
      submit.disabled = false;
      setStatus("Vérification réussie. Tu peux envoyer ta demande.");
    },

    "expired-callback": () => {
      turnstileToken = "";
      setStatus("La vérification a expiré. Recommence.");

    },

    "error-callback": () => {
      turnstileToken = "";
      setStatus("Erreur de vérification anti-spam.");
    }
  });
}

// Callback appelé par Cloudflare
window.onPortfolioTurnstileLoad = () => {
  renderChallenge();
};

// Configuration du backend
async function initializeContact() {
  try {
    const response = await fetch(endpoint, {
      method: "GET",
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Configuration indisponible");
    }

    config = await response.json();

    if (!config.emailEnabled) {
      throw new Error("Service de contact non configuré");
    }

    // Gestion des SMS
    if (config.smsEnabled) {
      smsConsentLabel.hidden = false;
      smsConsent.required = true;

      smsNote.textContent =
        "Une confirmation SMS sera envoyée après votre demande de rappel.";

    } else {
      smsConsentLabel.hidden = true;
      smsConsent.required = false;

      smsNote.textContent =
        "Le service SMS est momentanément indisponible. Votre demande sera transmise par e-mail.";
    }

    renderChallenge();

    setStatus("Service de contact prêt.");

  } catch (error) {
    console.error(error);

    setStatus(
      "Le service de contact est momentanément indisponible."
    );

    submit.disabled = true;
  }
}

// Changement de mode
tabs.forEach(tab => {
  tab.addEventListener("click", () => {

    mode = tab.dataset.mode;

    tabs.forEach(item => {
      item.setAttribute(
        "aria-pressed",
        String(item === tab)
      );
    });

    emailFields.hidden = mode !== "email";
    emailFields.disabled = mode !== "email";

    callbackFields.hidden = mode !== "callback";
    callbackFields.disabled = mode !== "callback";

    submit.textContent =
      mode === "email"
        ? "Envoyer mon message ↗"
        : "Demander un rappel ↗";

    smsConsent.required =
      mode === "callback" && !!config?.smsEnabled;

    setStatus(
      mode === "email"
        ? "Mode message par e-mail."
        : "Mode demande de rappel."
    );
  });
});

// Soumission
form.addEventListener("submit", async event => {

  event.preventDefault();

  if (!turnstileToken) {
    setStatus("Veuillez terminer la vérification anti-spam.");
    return;
  }

  if (!form.reportValidity()) {
    return;
  }

  submit.disabled = true;

  tabs.forEach(tab => {
    tab.disabled = true;
  });

  setStatus("Transmission de votre demande en cours...");

  const formData = new FormData(form);

  const data = {
    mode,
    name: formData.get("name"),
    consent: formData.get("consent") === "on",
    website: formData.get("website") || "",
    token: turnstileToken
  };

  if (mode === "email") {
    data.email = formData.get("email");
    data.subject = formData.get("subject");
    data.message = formData.get("message");

  } else {
    data.phone = formData.get("phone");
    data.slot = formData.get("slot");
    data.context = formData.get("context") || "";
    data.smsConsent = smsConsent.checked;
  }

  try {

    const response = await fetch(endpoint, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },

      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok || !result.ok) {
      throw new Error(
        result.error || "Échec de transmission."
      );
    }

    sessionStorage.setItem(
      "ak-contact-receipt",
      JSON.stringify({
        ok: true,
        mode,
        smsQueued: result.smsQueued === true,
        visitorSmsQueued: result.visitorSmsQueued === true
      })
    );

    form.reset();

    window.location.href = "merci.html";

  } catch (error) {

    console.error(error);

    setStatus(
      error.message || "Envoi impossible. Veuillez réessayer."
    );

    // Un jeton Turnstile ne doit pas être réutilisé.
    turnstileToken = "";

    if (
      window.turnstile &&
      widgetId !== null
    ) {
      window.turnstile.reset(widgetId);
    }

  } finally {

    submit.disabled = false;

    tabs.forEach(tab => {
      tab.disabled = false;
    });

  }
});

// Démarrage
initializeContact();
