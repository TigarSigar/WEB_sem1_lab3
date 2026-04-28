$(function () {
    const THEME_KEY = "lab3-portfolio-theme";
    const $window = $(window);
    const $document = $(document);
    const $body = $("body");
    const $menuToggle = $("#menu-toggle");
    const $siteNav = $("#site-nav");
    const $themeToggle = $("#theme-toggle");
    const $sections = $("main section[id]");
    const $revealBlocks = $(".js-reveal");
    const $backToTop = $("#back-to-top");
    const $portfolioGrid = $("#portfolio-grid");
    const $portfolioStatus = $("#portfolio-status");
    const $modal = $("#feedback-modal");
    const $form = $("#feedback-form");
    const $formStatus = $("#form-status");
    const $inlineFormStatus = $("#inline-form-status");
    const $submitButton = $("#form-submit");
    const fallbackPortfolio = JSON.parse($("#portfolio-fallback").text());
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    let sliderIndex = 0;
    let sliderTimer = null;

    function getHeaderOffset() {
        return window.innerWidth <= 860 ? 0 : $(".site-header").outerHeight() + 32;
    }

    function syncMenuState() {
        if (window.innerWidth > 860) {
            $siteNav.show();
            $menuToggle.attr("aria-expanded", "false");
        } else if ($menuToggle.attr("aria-expanded") !== "true") {
            $siteNav.hide();
        }
    }

    function applyTheme(theme) {
        const normalizedTheme = theme === "light" ? "light" : "dark";
        const nextLabel = normalizedTheme === "dark" ? "Light" : "Dark";

        $body.attr("data-theme", normalizedTheme);
        $themeToggle.attr("aria-pressed", String(normalizedTheme === "light"));
        $themeToggle.text(nextLabel);
        window.localStorage.setItem(THEME_KEY, normalizedTheme);
    }

    function revealOnScroll() {
        const triggerPoint = $window.scrollTop() + $window.height() * 0.88;

        $revealBlocks.each(function () {
            const $block = $(this);

            if ($block.offset().top <= triggerPoint) {
                $block.addClass("is-visible");
            }
        });
    }

    function updateActiveNav() {
        const scrollPosition = $window.scrollTop() + getHeaderOffset() + 72;
        let activeId = "";

        $sections.each(function () {
            const $section = $(this);
            const top = $section.offset().top;
            const bottom = top + $section.outerHeight();

            if (scrollPosition >= top && scrollPosition < bottom) {
                activeId = $section.attr("id");
            }
        });

        $(".site-nav__link").each(function () {
            const $link = $(this);
            const targetId = ($link.attr("href") || "").replace("#", "");
            $link.toggleClass("is-active", activeId === targetId);
        });
    }

    function toggleBackToTop() {
        if ($window.scrollTop() > 420) {
            $backToTop.stop(true, true).fadeIn(180);
        } else {
            $backToTop.stop(true, true).fadeOut(180);
        }
    }

    function scrollToTarget(targetSelector) {
        const $target = $(targetSelector);

        if (!$target.length) {
            return;
        }

        $("html, body").stop(true).animate(
            {
                scrollTop: Math.max($target.offset().top - getHeaderOffset(), 0)
            },
            500
        );
    }

    function renderPortfolio(items, label) {
        $portfolioGrid.empty();

        items.forEach(function (item, index) {
            const classes = ["portfolio-card"];

            if (item.layout) {
                classes.push(item.layout);
            }

            const $card = $("<article>", { class: classes.join(" ") });
            const $image = $("<img>", {
                class: "portfolio-card__image",
                src: item.image,
                alt: item.title
            });
            const $overlay = $("<div>", { class: "portfolio-card__overlay" });
            const $title = $("<p>", { class: "portfolio-card__title", text: item.title });
            const $description = $("<p>", { class: "portfolio-card__description", text: item.description });

            $overlay.append($title, $description);
            $card.append($image, $overlay);
            $portfolioGrid.append($card);

            window.setTimeout(function () {
                $card.addClass("is-visible");
            }, 70 * index);
        });

        $portfolioStatus.text(label);
    }

    function loadPortfolio() {
        $.getJSON("data/portfolio.json")
            .done(function (items) {
                renderPortfolio(items, "Карточки загружены из data/portfolio.json.");
            })
            .fail(function () {
                renderPortfolio(fallbackPortfolio, "JSON недоступен из file://, поэтому показан резервный набор данных.");
            });
    }

    function updateSlider() {
        $(".skills-slider__track").css("transform", "translateX(-" + sliderIndex * 100 + "%)");
    }

    function moveSlider(direction) {
        const totalSlides = $(".skill-card").length;
        sliderIndex = (sliderIndex + direction + totalSlides) % totalSlides;
        updateSlider();
    }

    function stopSliderAutoplay() {
        if (sliderTimer) {
            window.clearInterval(sliderTimer);
            sliderTimer = null;
        }
    }

    function startSliderAutoplay() {
        stopSliderAutoplay();
        sliderTimer = window.setInterval(function () {
            moveSlider(1);
        }, 3600);
    }

    function openModal() {
        $body.addClass("is-locked");
        $modal.stop(true, true).fadeIn(200).attr("aria-hidden", "false");
    }

    function closeModal() {
        $modal.stop(true, true).fadeOut(200).attr("aria-hidden", "true");
        $body.removeClass("is-locked");
    }

    function setFieldError(name, message) {
        $('[data-error-for="' + name + '"]').text(message);
    }

    function validateField(name, value) {
        if (!value) {
            return "Поле обязательно для заполнения.";
        }

        if (name === "email" && !emailPattern.test(value)) {
            return "Укажи корректный email.";
        }

        if (name === "message" && value.length < 10) {
            return "Сообщение должно быть длиннее 10 символов.";
        }

        return "";
    }

    function validateForm() {
        const values = {
            name: $.trim($("#name").val()),
            email: $.trim($("#email").val()),
            message: $.trim($("#message").val())
        };

        let hasErrors = false;

        Object.keys(values).forEach(function (fieldName) {
            const errorText = validateField(fieldName, values[fieldName]);
            setFieldError(fieldName, errorText);
            if (errorText) {
                hasErrors = true;
            }
        });

        return {
            isValid: !hasErrors,
            values: values
        };
    }

    function simulateAjaxSubmit(payload) {
        const deferred = $.Deferred();

        window.setTimeout(function () {
            $.ajax({
                url: "data/mock-response.json",
                method: "GET",
                dataType: "json"
            })
                .done(function (response) {
                    deferred.resolve($.extend({}, response, { payload: payload }));
                })
                .fail(function () {
                    deferred.resolve({
                        status: "ok",
                        mode: "fallback",
                        payload: payload
                    });
                });
        }, 700);

        return deferred.promise();
    }

    $menuToggle.on("click", function () {
        const isExpanded = $(this).attr("aria-expanded") === "true";
        $(this).attr("aria-expanded", String(!isExpanded));
        $siteNav.stop(true, true).slideToggle(220);
    });

    $document.on("click", 'a[href^="#"]', function (event) {
        const targetSelector = $(this).attr("href");

        if (!targetSelector || targetSelector === "#") {
            return;
        }

        event.preventDefault();
        scrollToTarget(targetSelector);

        if (window.innerWidth <= 860 && $menuToggle.attr("aria-expanded") === "true") {
            $menuToggle.attr("aria-expanded", "false");
            $siteNav.stop(true, true).slideUp(220);
        }
    });

    $themeToggle.on("click", function () {
        const currentTheme = $body.attr("data-theme") === "light" ? "light" : "dark";
        applyTheme(currentTheme === "dark" ? "light" : "dark");
    });

    $("#skills-prev").on("click", function () {
        moveSlider(-1);
        startSliderAutoplay();
    });

    $("#skills-next").on("click", function () {
        moveSlider(1);
        startSliderAutoplay();
    });

    $("#skills-slider").on("mouseenter", stopSliderAutoplay).on("mouseleave", startSliderAutoplay);

    $("#open-modal").on("click", openModal);
    $("#modal-close").on("click", closeModal);

    $modal.on("click", function (event) {
        if ($(event.target).is(".modal")) {
            closeModal();
        }
    });

    $document.on("keydown", function (event) {
        if (event.key === "Escape" && $modal.is(":visible")) {
            closeModal();
        }
    });

    $form.find("input, textarea").on("input blur", function () {
        const $field = $(this);
        const fieldName = $field.attr("name");
        const value = $.trim($field.val());
        setFieldError(fieldName, validateField(fieldName, value));
    });

    $form.on("submit", function (event) {
        event.preventDefault();

        const validation = validateForm();

        if (!validation.isValid) {
            $formStatus.removeClass("is-success").addClass("is-error").text("Исправь ошибки в форме и попробуй ещё раз.");
            return;
        }

        $submitButton.prop("disabled", true);
        $formStatus.removeClass("is-success is-error").text("Отправляю через $.ajax()...");

        simulateAjaxSubmit(validation.values)
            .done(function () {
                $formStatus.removeClass("is-error").addClass("is-success").text("Сообщение отправлено. Спасибо!");
                $inlineFormStatus.text("Последняя отправка прошла успешно.");
                $form[0].reset();
                ["name", "email", "message"].forEach(function (fieldName) {
                    setFieldError(fieldName, "");
                });

                window.setTimeout(function () {
                    closeModal();
                }, 900);
            })
            .always(function () {
                $submitButton.prop("disabled", false);
            });
    });

    $backToTop.on("click", function () {
        $("html, body").stop(true).animate({ scrollTop: 0 }, 500);
    });

    $window.on("scroll", function () {
        revealOnScroll();
        updateActiveNav();
        toggleBackToTop();
    });

    $window.on("resize", function () {
        syncMenuState();
        updateActiveNav();
    });

    applyTheme(window.localStorage.getItem(THEME_KEY) || "dark");
    syncMenuState();
    revealOnScroll();
    updateActiveNav();
    toggleBackToTop();
    updateSlider();
    startSliderAutoplay();
    loadPortfolio();
});
