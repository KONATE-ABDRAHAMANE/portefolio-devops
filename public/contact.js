const form = document.getElementById("contact-form");
const submit = document.getElementById("submit");
const status = document.getElementById("form-status");

const endpoint = window.PORTFOLIO_CONFIG.contactEndpoint;

let mode = "email";

document.getElementById("challenge").hidden = true;

document.getElementById("sms-note").textContent =
    "Votre demande de rappel sera transmise par e-mail.";

status.textContent = "";
submit.disabled = false;

// Gestion des deux modes de contact
const tabs = document.querySelectorAll(".form-tab");

tabs.forEach(tab => {
    tab.addEventListener("click", () => {

        mode = tab.dataset.mode;

        tabs.forEach(t => {
            t.setAttribute("aria-pressed", t === tab);
        });

        const emailFields =
            document.getElementById("email-fields");

        const callbackFields =
            document.getElementById("callback-fields");

        emailFields.hidden = mode !== "email";
        emailFields.disabled = mode !== "email";

        callbackFields.hidden = mode !== "callback";
        callbackFields.disabled = mode !== "callback";

        submit.textContent = mode === "email"
            ? "Envoyer mon message"
            : "Demander un rappel";
    });
});

// Envoi vers Formspree
form.addEventListener("submit", async event => {

    event.preventDefault();

    submit.disabled = true;
    tabs.forEach(tab => tab.disabled = true);

    status.textContent = "Envoi en cours...";

    const data = new FormData(form);

    data.set("type_contact", mode === "email"
        ? "Message"
        : "Demande de rappel");

    // Protection anti-spam Formspree
    data.set("_gotcha", data.get("website") || "");
    data.delete("website");

    try {

        const response = await fetch(endpoint, {
            method: "POST",
            body: data,
            headers: {
                "Accept": "application/json"
            }
        });

        if (!response.ok) {
            throw new Error("Échec de l'envoi");
        }

        status.textContent = "Message envoyé avec succès !";

        sessionStorage.setItem(
            "ak-contact-receipt",
            JSON.stringify({
                ok: true,
                mode: mode,
                smsQueued: false
            })
        );

        form.reset();

        window.location.href = "merci.html";

    } catch (error) {

        status.textContent =
            "Envoi impossible. Veuillez réessayer.";

    } finally {

        submit.disabled = false;
        tabs.forEach(tab => tab.disabled = false);
    }
});