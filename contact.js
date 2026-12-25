// Sends the contact form through Web3Forms without leaving the page.
(function () {
    const form = document.getElementById("contact-form");
    const status = document.getElementById("form-status");
    const button = form.querySelector("button[type=submit]");

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (form.elements.access_key.value === "YOUR_ACCESS_KEY") {
            status.textContent = "This form isn't connected yet, so your message was not sent.";
            return;
        }
        button.disabled = true;
        status.textContent = "Sending…";
        try {
            const response = await fetch(form.action, {
                method: "POST",
                headers: { Accept: "application/json" },
                body: new FormData(form),
            });
            const result = await response.json();
            if (!response.ok || !result.success) throw new Error(result.message || `HTTP ${response.status}`);
            form.reset();
            status.textContent = "Thanks! Your message was sent.";
        } catch (error) {
            console.error("Contact form failed", error);
            status.textContent = "Sorry, your message didn't send. Please try again.";
        } finally {
            button.disabled = false;
        }
    });
})();
