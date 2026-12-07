
/* ==========================================
   AM DIGITAL STUDIO
   PREMIUM WELCOME PAGE JAVASCRIPT
   Existing Features + New Interactions
========================================== */

document.addEventListener("DOMContentLoaded", () => {
    const body = document.body;
    const isWelcomePage = body.classList.contains("welcome-page");
    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    // --------------------------------------
    // PAGE LOADING
    // --------------------------------------

    body.classList.add("loaded", "page-loaded");

    window.addEventListener("load", () => {
        body.classList.add("page-ready");
    });

    // --------------------------------------
    // NAVIGATION
    // --------------------------------------

    const navbar = document.querySelector(".navbar");
    const menuToggle = document.querySelector(".menu-toggle");
    const navLinks = document.querySelector(".nav-links");
    const navItems = document.querySelectorAll(".nav-links a");

    if (menuToggle && navLinks) {
        menuToggle.setAttribute("aria-expanded", "false");

        menuToggle.addEventListener("click", () => {
            const isOpen = navLinks.classList.toggle("active");

            menuToggle.classList.toggle("active", isOpen);
            menuToggle.setAttribute("aria-expanded", String(isOpen));
        });
    }

    function closeMenu() {
        menuToggle?.classList.remove("active");
        navLinks?.classList.remove("active");
        menuToggle?.setAttribute("aria-expanded", "false");
    }

    navItems.forEach(link => {
        link.addEventListener("click", event => {
            const href = link.getAttribute("href");

            if (href?.startsWith("#")) {
                const target = document.querySelector(href);

                if (target) {
                    event.preventDefault();

                    target.scrollIntoView({
                        behavior: reducedMotion ? "auto" : "smooth",
                        block: "start"
                    });
                }
            }

            closeMenu();
        });
    });

    // --------------------------------------
    // SCROLL EFFECTS
    // --------------------------------------

    const progressBar = document.createElement("div");
    progressBar.className = "progress-bar";
    body.appendChild(progressBar);

    const topButton = document.createElement("button");
    topButton.type = "button";
    topButton.className = "back-to-top";
    topButton.setAttribute("aria-label", "Back to top");
    topButton.textContent = "↑";
    body.appendChild(topButton);

    let scrollTicking = false;

    function handleScroll() {
        if (scrollTicking) return;

        scrollTicking = true;

        requestAnimationFrame(() => {
            const scrollY = window.scrollY;

            navbar?.classList.toggle("sticky", scrollY > 80);

            if (navbar) {
                navbar.style.boxShadow = scrollY > 10
                    ? "0 10px 25px rgba(0,0,0,.08)"
                    : "none";
            }

            topButton.classList.toggle("show-top", scrollY > 500);

            const totalHeight =
                document.documentElement.scrollHeight -
                document.documentElement.clientHeight;

            const progress = totalHeight > 0
                ? (scrollY / totalHeight) * 100
                : 0;

            progressBar.style.width = `${progress}%`;

            scrollTicking = false;
        });
    }

    window.addEventListener("scroll", handleScroll, {
        passive: true
    });

    handleScroll();

    topButton.addEventListener("click", () => {
        window.scrollTo({
            top: 0,
            behavior: reducedMotion ? "auto" : "smooth"
        });
    });

    // --------------------------------------
    // SCROLL REVEAL
    // --------------------------------------

    const revealElements = document.querySelectorAll(
        ".service-card, .hero-content, .section-title, " +
        ".about-text, .contact-buttons, footer, " +
        ".welcome-copy, .welcome-features"
    );

    if ("IntersectionObserver" in window) {
        const revealObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("show");
                    revealObserver.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.12
        });

        revealElements.forEach(element => {
            revealObserver.observe(element);
        });
    } else {
        revealElements.forEach(element => {
            element.classList.add("show");
        });
    }

    // --------------------------------------
    // PREMIUM WELCOME PAGE ANIMATION
    // --------------------------------------

    if (isWelcomePage) {
        const hero = document.querySelector(".welcome-hero");
        const copy = document.querySelector(".welcome-copy");
        const visual = document.querySelector(".welcome-logo-visual");
        const features = document.querySelector(".welcome-features");

        requestAnimationFrame(() => {
            hero?.classList.add("welcome-active");
            copy?.classList.add("welcome-visible");
            visual?.classList.add("welcome-visible");
            features?.classList.add("welcome-visible");
        });

        // Mouse glow
        if (!reducedMotion && window.matchMedia("(pointer: fine)").matches) {
            document.addEventListener("pointermove", event => {
                body.style.setProperty("--mouse-x", `${event.clientX}px`);
                body.style.setProperty("--mouse-y", `${event.clientY}px`);
            }, {
                passive: true
            });
        }

        // Logo visual tilt
        if (visual && !reducedMotion &&
            window.matchMedia("(pointer: fine)").matches) {

            visual.addEventListener("pointermove", event => {
                const rect = visual.getBoundingClientRect();

                const x = (event.clientX - rect.left) / rect.width;
                const y = (event.clientY - rect.top) / rect.height;

                const rotateY = (x - 0.5) * 8;
                const rotateX = (0.5 - y) * 8;

                visual.style.setProperty(
                    "--tilt-x",
                    `${rotateX}deg`
                );

                visual.style.setProperty(
                    "--tilt-y",
                    `${rotateY}deg`
                );
            });

            visual.addEventListener("pointerleave", () => {
                visual.style.setProperty("--tilt-x", "0deg");
                visual.style.setProperty("--tilt-y", "0deg");
            });
        }

        // Floating sparkles
        const sparkles = document.querySelectorAll(
            ".welcome-sparkle"
        );

        sparkles.forEach((sparkle, index) => {
            sparkle.style.animationDelay = `${index * 0.35}s`;
        });
    }

    // --------------------------------------
    // BUTTON INTERACTIONS
    // --------------------------------------

    const buttons = document.querySelectorAll(
        ".primary-btn, .secondary-btn"
    );

    buttons.forEach(button => {
        button.addEventListener("pointerdown", () => {
            button.classList.add("button-pressed");
        });

        ["pointerup", "pointerleave", "pointercancel"].forEach(eventName => {
            button.addEventListener(eventName, () => {
                button.classList.remove("button-pressed");
            });
        });
    });

    // --------------------------------------
    // BUTTON RIPPLE
    // --------------------------------------

    document.addEventListener("click", event => {
        const button = event.target.closest(
            ".primary-btn, .secondary-btn"
        );

        if (!button || reducedMotion) return;

        const rect = button.getBoundingClientRect();
        const ripple = document.createElement("span");

        const size = Math.max(rect.width, rect.height);

        ripple.className = "ripple";
        ripple.style.width = `${size}px`;
        ripple.style.height = `${size}px`;
        ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
        ripple.style.top = `${event.clientY - rect.top - size / 2}px`;

        button.appendChild(ripple);

        setTimeout(() => ripple.remove(), 700);
    });

    // --------------------------------------
    // CURRENT YEAR
    // --------------------------------------

    document.querySelectorAll(".year").forEach(element => {
        element.textContent = new Date().getFullYear();
    });

    // --------------------------------------
    // IMAGE LAZY REVEAL
    // --------------------------------------

    if ("IntersectionObserver" in window) {
        const imageObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("image-visible");
                    imageObserver.unobserve(entry.target);
                }
            });
        });

        document.querySelectorAll("img").forEach(img => {
            imageObserver.observe(img);
        });

        const imageMutationObserver = new MutationObserver(mutations => {
            mutations.forEach(mutation => {
                mutation.addedNodes.forEach(node => {
                    if (node.nodeType !== Node.ELEMENT_NODE) return;

                    if (node.matches?.("img")) {
                        imageObserver.observe(node);
                    }

                    node.querySelectorAll?.("img").forEach(img => {
                        imageObserver.observe(img);
                    });
                });
            });
        });

        imageMutationObserver.observe(body, {
            childList: true,
            subtree: true
        });
    }

    // --------------------------------------
    // EMAIL POPUP
    // --------------------------------------

    const emailPopup = document.getElementById("emailPopup");
    const openEmailPopup = document.getElementById("openEmailPopup");
    const closeEmailPopup = document.getElementById("closeEmailPopup");

    function showEmailPopup() {
        if (!emailPopup) return;

        emailPopup.classList.add("active");
        body.style.overflow = "hidden";
    }

    function hideEmailPopup() {
        if (!emailPopup) return;

        emailPopup.classList.remove("active");
        body.style.overflow = "";
    }

    openEmailPopup?.addEventListener("click", showEmailPopup);
    closeEmailPopup?.addEventListener("click", hideEmailPopup);

    emailPopup?.addEventListener("click", event => {
        if (event.target === emailPopup) {
            hideEmailPopup();
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            hideEmailPopup();
        }
    });

    // --------------------------------------
    // SUPPORT EMAIL FORM - SUPABASE
    // --------------------------------------

    const emailForm = document.getElementById("emailForm");
    const emailStatus = document.getElementById("emailStatus");
    const sendEmailBtn = document.getElementById("sendEmailBtn");

    if (emailForm && emailStatus && sendEmailBtn) {
        emailForm.addEventListener("submit", async event => {
            event.preventDefault();

            if (sendEmailBtn.disabled) return;

            const getValue = id =>
                document.getElementById(id)?.value.trim() || "";

            const payload = {
                name: getValue("senderName"),
                email: getValue("senderEmail"),
                subject: getValue("emailSubject"),
                message: getValue("emailMessage")
            };

            if (Object.values(payload).some(value => !value)) {
                emailStatus.textContent = "Please complete all fields.";
                emailStatus.className = "email-status error";
                return;
            }

            sendEmailBtn.disabled = true;

            const buttonText = sendEmailBtn.querySelector("span");

            if (buttonText) {
                buttonText.textContent = "Sending...";
            }

            try {
                const response = await fetch(
                    "https://thsoottsbatrxszyolpe.supabase.co/functions/v1/send-support-message",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(payload)
                    }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.error || "Message sending failed"
                    );
                }

                emailStatus.textContent =
                    "✓ Message sent successfully!";

                emailStatus.className = "email-status success";
                emailForm.reset();

                if (buttonText) {
                    buttonText.textContent = "Sent ✓";
                }

                setTimeout(() => {
                    hideEmailPopup();
                    emailStatus.textContent = "";
                    sendEmailBtn.disabled = false;

                    if (buttonText) {
                        buttonText.textContent = "Send Message";
                    }
                }, 2000);

            } catch (error) {
                console.error("Support email failed:", error);

                emailStatus.textContent =
                    "✕ Failed to send message. Please try again.";

                emailStatus.className = "email-status error";
                sendEmailBtn.disabled = false;

                if (buttonText) {
                    buttonText.textContent = "Send Message";
                }
            }
        });
    }

    // --------------------------------------
    // PREMIUM SITE SEARCH
    // --------------------------------------

    const searchInput =
        document.getElementById("siteSearch") ||
        document.getElementById("siteSearchInput");

    const searchResults = document.getElementById("searchResults");

    if (searchInput && searchResults) {
        const searchItems = [
            ["Services", "Explore all AM Digital Studio services", "buy services", "fa-layer-group", "#services"],
            ["Video Editing", "Professional video editing services", "youtube shorts reels tiktok", "fa-video", "editing.html"],
            ["Web Development", "Business and portfolio websites", "website web design development", "fa-code", "web.html"],
            ["Logo Design", "Professional logo design", "branding", "fa-pen-nib", "logo.html"],
            ["Poster Design", "Modern professional poster designs", "graphic design promotion", "fa-image", "poster.html"],
            ["YouTube Thumbnail Design", "High CTR YouTube thumbnail designs", "thumbnail youtube", "fa-youtube", "thumbnail.html"],
            ["Fiverr Gig SEO", "Optimize your Fiverr gig", "fiverr seo ranking", "fa-chart-line", "seo.html"],
            ["About Us", "Learn about AM Digital Studio", "about company", "fa-users", "about.html"],
            ["YouTube Videos", "Watch AM Digital Studio videos", "watch playlists", "fa-play", "video.html"],
            ["Contact Us", "Get in touch with us", "contact message", "fa-envelope", "#contact"],
            ["Ratings And Reviews", "Customer reviews and Trustpilot feedback", "rating review trustpilot stars testimonials", "fa-star", "#reviews"],
            ["Email Us", "Send us an email message", "email mail message", "fa-envelope", "#emailPopup"],
            ["Free Digital Tools", "Explore free online digital tools", "tools image compressor qr code word counter", "fa-toolbox", "tools.html"],
            ["Portfolio", "Explore our work and projects", "projects samples designs", "fa-briefcase", "portfolio.html"],
            ["Online Store", "Explore digital products", "shop products store", "fa-store", "store.html"],
            ["Place an Order", "Order an AM Digital Studio service", "purchase buy order", "fa-shopping-cart", "order.html"],
            ["Track Order", "Track the progress of your order", "tracking tracking number", "fa-location-dot", "tracking.html"],
            ["My Orders", "View your previous orders", "customer orders", "fa-receipt", "my-orders.html"],
            ["Account Settings", "Manage your account and profile", "profile account settings picture", "fa-user-gear", "account-settings.html"],
            ["Privacy Policy", "Read our privacy policy", "privacy data policy", "fa-shield-halved", "policy.html"],
            ["Terms and Conditions", "Read our terms and conditions", "terms conditions rules", "fa-file-contract", "terms.html"],
            ["CV Design", "Professional CV design service", "resume cv", "fa-file-lines", "cv.html"]
        ].map(([title, description, keywords, icon, url]) => ({
            title, description, keywords, icon, url
        }));

        function escapeHTML(value) {
            return String(value).replace(/[&<>"']/g, character => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            })[character]);
        }

        function clearResults() {
            searchResults.innerHTML = "";
            searchResults.classList.remove("active");
        }

        function displayResults(query) {
            const searchTerm = query.trim().toLowerCase();

            if (!searchTerm) {
                clearResults();
                return;
            }

            const filtered = searchItems.filter(item => {
                const text = [
                    item.title,
                    item.description,
                    item.keywords
                ].join(" ").toLowerCase();

                return text.includes(searchTerm);
            });

            if (!filtered.length) {
                searchResults.innerHTML = `
                    <div class="search-no-result">
                        <i class="fas fa-search"></i>
                        <br>
                        No results found for
                        "<strong>${escapeHTML(query)}</strong>"
                    </div>
                `;

                searchResults.classList.add("active");
                return;
            }

            searchResults.innerHTML = filtered.map(item => `
                <a href="${escapeHTML(item.url)}" class="search-result">
                    <span class="search-result-icon">
                        <i class="fas ${escapeHTML(item.icon)}"></i>
                    </span>
                    <span class="search-result-text">
                        <span class="search-result-title">
                            ${escapeHTML(item.title)}
                        </span>
                        <span class="search-result-description">
                            ${escapeHTML(item.description)}
                        </span>
                    </span>
                </a>
            `).join("");

            searchResults.classList.add("active");
        }

        searchInput.addEventListener("input", () => {
            displayResults(searchInput.value);
        });

        searchResults.addEventListener("click", event => {
            const result = event.target.closest(".search-result");
            if (!result) return;

            const url = result.getAttribute("href");

            if (url === "#emailPopup") {
                event.preventDefault();
                showEmailPopup();
                searchInput.value = "";
                clearResults();
                return;
            }

            if (url?.startsWith("#")) {
                const target = document.querySelector(url);

                if (target) {
                    event.preventDefault();

                    target.scrollIntoView({
                        behavior: reducedMotion ? "auto" : "smooth",
                        block: "start"
                    });

                    searchInput.value = "";
                    clearResults();
                }
            }
        });

        searchInput.addEventListener("keydown", event => {
            if (event.key === "Escape") {
                clearResults();
                searchInput.blur();
            }
        });

        document.addEventListener("click", event => {
            if (!event.target.closest(".site-search")) {
                clearResults();
            }
        });
    }

    // --------------------------------------
    // CIRCUIT LAB COMING SOON
    // --------------------------------------

    const circuitLabButton =
        document.getElementById("circuitLabComingSoon");

    circuitLabButton?.addEventListener("click", event => {
        event.preventDefault();

        if (document.querySelector(".coming-soon-overlay")) return;

        const popup = document.createElement("div");

        popup.className = "coming-soon-overlay";

        popup.innerHTML = `
            <div class="coming-soon-box"
                 role="dialog"
                 aria-modal="true"
                 aria-labelledby="comingSoonTitle">

                <button class="coming-soon-close"
                        aria-label="Close popup">&times;</button>

                <div class="coming-soon-icon">⚡</div>

                <h2 id="comingSoonTitle">Coming Soon!</h2>

                <p>
                    Our Circuit Lab is currently under development.
                    We're working hard to bring you an amazing
                    interactive circuit design experience.
                </p>

                <span class="coming-soon-badge">
                    🚧 Currently in Development
                </span>

                <button class="coming-soon-ok">Got it</button>
            </div>
        `;

        body.appendChild(popup);

        const closePopup = () => {
            popup.remove();
            document.removeEventListener("keydown", handleEscape);
        };

        const handleEscape = event => {
            if (event.key === "Escape") closePopup();
        };

        popup.querySelector(".coming-soon-close")
            .addEventListener("click", closePopup);

        popup.querySelector(".coming-soon-ok")
            .addEventListener("click", closePopup);

        popup.addEventListener("click", event => {
            if (event.target === popup) closePopup();
        });

        document.addEventListener("keydown", handleEscape);
    });

    // --------------------------------------
    // CONSOLE BRANDING
    // --------------------------------------

    console.log(
        "%cAM Digital Studio",
        "font-size:24px;font-weight:bold;color:#1677ff;"
    );

    console.log(
        "%cCreativity Meets Technology",
        "font-size:14px;color:#00b8ff;"
    );

    console.log("%cWebsite Ready!", "color:green;font-weight:bold;");
});
