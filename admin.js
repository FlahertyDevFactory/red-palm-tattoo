// Color editor. The admin key is a GitHub fine-grained token with "Contents: read and
// write" on this repository only; GitHub, not this page, decides whether a save is allowed.
(function () {
    const API = "https://api.github.com/repos/FlahertyDevFactory/red-palm-tattoo/contents/theme.css";
    const BRANCH = "main";
    const STORAGE = "red-palm-admin-key";
    const BACKGROUND = "#141414";

    const $ = (id) => document.getElementById(id);
    const signIn = $("sign-in"), editor = $("editor"), status = $("status"), preview = $("preview");
    const saveButton = editor.querySelector("button[type=submit]");
    let key = localStorage.getItem(STORAGE);

    async function github(options = {}) {
        const query = options.method ? "" : `?ref=${BRANCH}`;
        const response = await fetch(API + query, {
            ...options,
            cache: "no-store",
            headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${key}` },
        });
        if (!response.ok) {
            const error = new Error(`GitHub returned ${response.status}`);
            error.status = response.status;
            throw error;
        }
        return response.json();
    }

    function explain(error) {
        console.error(error);
        if (error.status === 401) return "That key is wrong or has expired.";
        if (error.status === 403 || error.status === 404) return "That key isn't allowed to change this site.";
        if (error.status === 409) return "The site changed while you were saving. Please save again.";
        return "Couldn't reach GitHub. Please try again.";
    }

    function luminance(hex) {
        const [r, g, b] = [1, 3, 5].map((i) => {
            const v = parseInt(hex.slice(i, i + 2), 16) / 255;
            return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    function contrast(a, b) {
        const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return (hi + 0.05) / (lo + 0.05);
    }

    function colors() {
        const button = $("button").value;
        return {
            "--accent": $("accent").value,
            "--button": button,
            // White text unless it would be hard to read on this button color.
            "--button-text": contrast(button, "#ffffff") >= 4.5
                || contrast(button, "#ffffff") >= contrast(button, "#000000") ? "#ffffff" : "#000000",
        };
    }

    function showPreview() {
        const frame = preview.contentDocument;
        if (frame && frame.documentElement) {
            Object.entries(colors()).forEach(([name, value]) => frame.documentElement.style.setProperty(name, value));
        }
        $("warning").textContent = contrast($("accent").value, BACKGROUND) < 3
            ? "The title will be hard to read on the dark background. Try a lighter color." : "";
    }

    async function open() {
        status.textContent = "Loading…";
        try {
            const css = atob((await github()).content);
            const read = (name) => css.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, "i"))[1];
            $("accent").value = read("--accent");
            $("button").value = read("--button");
            localStorage.setItem(STORAGE, key);
            signIn.hidden = true;
            editor.hidden = false;
            status.textContent = "";
            showPreview();
        } catch (error) {
            // Keep a stored key through a network blip, drop it only when GitHub rejects it.
            if (error.status === 401) localStorage.removeItem(STORAGE);
            signIn.hidden = false;
            status.textContent = explain(error);
        }
    }

    signIn.addEventListener("submit", (event) => {
        event.preventDefault();
        key = $("key").value.trim();
        $("key").value = "";
        open();
    });

    editor.addEventListener("input", () => { status.textContent = ""; showPreview(); });
    preview.addEventListener("load", showPreview);

    editor.addEventListener("submit", async (event) => {
        event.preventDefault();
        saveButton.disabled = true;
        status.textContent = "Saving…";
        const lines = Object.entries(colors()).map(([name, value]) => `    ${name}: ${value};\n`).join("");
        const css = `/* Written by admin.html. Colors must stay 6-digit hex. */\n:root {\n${lines}}\n`;
        try {
            const { sha } = await github();
            await github({
                method: "PUT",
                body: JSON.stringify({ message: "Update site colors", content: btoa(css), sha, branch: BRANCH }),
            });
            status.textContent = "Saved. The site will update in a few minutes.";
        } catch (error) {
            status.textContent = explain(error);
        } finally {
            saveButton.disabled = false;
        }
    });

    $("sign-out").addEventListener("click", () => {
        localStorage.removeItem(STORAGE);
        key = null;
        editor.hidden = true;
        signIn.hidden = false;
        status.textContent = "Signed out.";
    });

    if (key) open();
    else signIn.hidden = false;
})();
