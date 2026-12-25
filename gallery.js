// Photo carousel. Photos come from gallery.json, newest first:
//   { "src": "images/x.jpg", "alt": "description", "caption": "optional", "link": "optional Instagram post URL",
//     "thumb": "optional small version" }
(async function () {
    const AUTOPLAY_MS = 5000;
    const root = document.querySelector(".carousel");
    const track = root.querySelector(".carousel-track");
    const thumbs = root.querySelector(".carousel-thumbs");
    const counter = root.querySelector(".carousel-counter");
    const caption = root.querySelector(".carousel-caption");
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let photos;
    try {
        const response = await fetch("gallery.json");
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        photos = await response.json();
    } catch (error) {
        console.error("Could not load gallery.json", error);
        caption.textContent = "Photos couldn't be loaded. Please try again later.";
        return;
    }
    if (!photos.length) return;

    let current = 0;
    let timer = null;

    photos.forEach((photo, i) => {
        const slide = document.createElement("div");
        slide.className = "carousel-slide";
        const img = document.createElement("img");
        img.loading = i === 0 ? "eager" : "lazy";
        img.src = photo.src;
        img.alt = photo.alt || `Tattoo ${i + 1}`;
        slide.append(img);
        track.append(slide);

        const thumb = document.createElement("button");
        thumb.type = "button";
        thumb.setAttribute("aria-label", `Show photo ${i + 1}`);
        const thumbImg = document.createElement("img");
        thumbImg.loading = "lazy";
        thumbImg.src = photo.thumb || photo.src;
        thumbImg.alt = "";
        thumb.append(thumbImg);
        thumb.addEventListener("click", () => { stopAutoplay(); goTo(i); });
        thumbs.append(thumb);
    });

    function update(index) {
        current = index;
        const photo = photos[index];
        counter.textContent = `${index + 1} / ${photos.length}`;
        caption.textContent = photo.caption || "";
        if (photo.link) {
            const link = document.createElement("a");
            link.href = photo.link;
            link.target = "_blank";
            link.rel = "noopener";
            link.textContent = "View on Instagram";
            caption.append(" ", link);
        }
        [...thumbs.children].forEach((thumb, i) => {
            if (i === index) thumb.setAttribute("aria-current", "true");
            else thumb.removeAttribute("aria-current");
        });
        // Scroll only the strip itself, never the page.
        const active = thumbs.children[index];
        thumbs.scrollLeft = active.offsetLeft - (thumbs.clientWidth - active.offsetWidth) / 2;
    }

    function goTo(index) {
        const target = (index + photos.length) % photos.length;
        // Slide between neighbours; jump for anything further away.
        const smooth = !reduceMotion && Math.abs(target - current) === 1;
        track.scrollTo({ left: target * track.clientWidth, behavior: smooth ? "smooth" : "instant" });
        update(target);
    }

    function stopAutoplay() {
        clearInterval(timer);
        timer = null;
    }

    // Keep the counter in step when someone swipes.
    let settle;
    track.addEventListener("scroll", () => {
        clearTimeout(settle);
        settle = setTimeout(() => {
            const index = Math.round(track.scrollLeft / track.clientWidth);
            if (index !== current) update(index);
        }, 120);
    });
    addEventListener("resize", () => {
        track.scrollTo({ left: current * track.clientWidth, behavior: "instant" });
    });

    root.querySelector(".carousel-prev").addEventListener("click", () => goTo(current - 1));
    root.querySelector(".carousel-next").addEventListener("click", () => goTo(current + 1));
    root.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        goTo(current + (event.key === "ArrowRight" ? 1 : -1));
    });
    // Any interaction hands control to the visitor for good.
    ["pointerdown", "keydown", "wheel", "focusin"].forEach((type) =>
        root.addEventListener(type, stopAutoplay, { passive: true }));

    root.classList.toggle("carousel-single", photos.length === 1);
    update(0);
    if (!reduceMotion && photos.length > 1) {
        timer = setInterval(() => { if (!document.hidden) goTo(current + 1); }, AUTOPLAY_MS);
    }
})();
