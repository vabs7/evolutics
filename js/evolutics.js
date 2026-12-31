(function($) {
	"use strict";

	var langLabels = {
		en: { code: "EN", name: "English" },
		es: { code: "ES", name: "Spanish" },
		de: { code: "DE", name: "German" }
	};

	function setLangUI(lang) {
		var info = langLabels[lang] || langLabels.en;
		var $btn = $("#langDropdownBtn");
		if ($btn.length) {
			$btn.html('<span class="lang-flag-badge">' + info.code + '</span> ' + info.name + ' &nbsp;<span class="fa fa-angle-down"></span>');
		}
		$(".language.dropdown .dropdown-menu li").removeClass("active");
		$('.language.dropdown .dropdown-menu a[data-lang="' + lang + '"]').parent().addClass("active");
	}

	function setGoogleTranslateCookie(lang) {
		var val = (lang === "en") ? "/en/en" : "/en/" + lang;
		document.cookie = "googtrans=" + val + "; path=/";
		if (location.hostname && location.hostname !== "localhost") {
			document.cookie = "googtrans=" + val + "; domain=." + location.hostname + "; path=/";
		}
	}

	function applyLanguage(lang, triggerTranslate) {
		try {
			localStorage.setItem("evolutics_lang", lang);
		} catch (e) {}
		setLangUI(lang);
		setGoogleTranslateCookie(lang);

		if (!triggerTranslate) return;

		if (lang === "en") {
			var wasTranslated = document.documentElement.classList.contains("translated-ltr") ||
				document.documentElement.classList.contains("translated-rtl") ||
				document.querySelector(".goog-te-combo");
			if (wasTranslated) {
				window.location.reload();
			}
			return;
		}

		var existingCombo = document.querySelector(".goog-te-combo");
		if (existingCombo) {
			existingCombo.value = lang;
			existingCombo.dispatchEvent(new Event("change"));
		} else if (!document.getElementById("google-translate-script")) {
			window.googleTranslateElementInit = function() {
				if (window.google && window.google.translate) {
					new window.google.translate.TranslateElement({
						pageLanguage: "en",
						includedLanguages: "en,es,de",
						autoDisplay: false
					}, "google_translate_element");
					setTimeout(function() {
						var cb = document.querySelector(".goog-te-combo");
						if (cb) {
							cb.value = lang;
							cb.dispatchEvent(new Event("change"));
						}
					}, 450);
				}
			};
			var s = document.createElement("script");
			s.id = "google-translate-script";
			s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
			s.async = true;
			document.body.appendChild(s);
		}
	}

	$(document).ready(function() {
		// Language switcher state & explicit click toggle
		var savedLang = "en";
		try {
			savedLang = localStorage.getItem("evolutics_lang") || "en";
		} catch (e) {}
		if (!langLabels[savedLang]) savedLang = "en";
		setLangUI(savedLang);
		if (savedLang !== "en") {
			applyLanguage(savedLang, true);
		}

		$("#langDropdownBtn").on("click", function(e) {
			e.preventDefault();
			e.stopPropagation();
			var $dd = $(this).closest(".language.dropdown");
			var isOpen = $dd.hasClass("open");
			$dd.toggleClass("open", !isOpen);
			$(this).attr("aria-expanded", String(!isOpen));
		});

		$(document).on("click", function(e) {
			if (!$(e.target).closest(".language.dropdown").length) {
				$(".language.dropdown").removeClass("open");
				$("#langDropdownBtn").attr("aria-expanded", "false");
			}
		});

		$(".language.dropdown .dropdown-menu a[data-lang]").on("click", function(e) {
			e.preventDefault();
			e.stopPropagation();
			var lang = $(this).attr("data-lang");
			$(".language.dropdown").removeClass("open");
			$("#langDropdownBtn").attr("aria-expanded", "false");
			applyLanguage(lang, true);
		});

		// About Us: Vision / Mission / Values highlight card switcher
		if ($(".evolutics-vmv-card").length) {
			$(".evolutics-vmv-card").on("click", function(e) {
				e.preventDefault();
				var target = $(this).attr("data-vmv");
				$(".evolutics-vmv-card").removeClass("active-card");
				$(this).addClass("active-card");
				$(this).find("a").blur();
				$(".vmv-detail-panel").hide();
				$("#vmv-" + target).fadeIn(220);
			});
		}

		// Products Category filter
		if ($("[data-product-filter]").length) {
			function filterProducts(cat) {
				$("[data-product-filter]").parent().removeClass("active");
				$('[data-product-filter="' + cat + '"]').parent().addClass("active");
				if (cat === "all") {
					$(".product-cat-group").fadeIn(200);
				} else {
					$(".product-cat-group").hide();
					$('.product-cat-group[data-category="' + cat + '"]').fadeIn(220);
				}
			}

			$("[data-product-filter]").on("click", function(e) {
				e.preventDefault();
				var cat = $(this).attr("data-product-filter");
				filterProducts(cat);
			});

			if (window.location.hash && window.location.hash.indexOf("#cat-") === 0) {
				var hashCat = window.location.hash.replace("#cat-", "");
				if ($('[data-product-filter="' + hashCat + '"]').length) {
					filterProducts(hashCat);
				}
			}
		}

		// Populate product dropdowns (Request a Quote page + Get a Quote popup) & prefill from URL
		var catalog = window.EVOLUTICS_CATALOG;
		if (catalog && catalog.categories) {
			$('select[name="product"]').each(function() {
				var sel = this;
				var $sel = $(sel);
				if (sel.options.length <= 1) {
					for (var i = 0; i < catalog.categories.length; i++) {
						var cat = catalog.categories[i];
						var group = document.createElement("optgroup");
						group.label = cat.title;
						for (var s = 0; s < cat.subcategories.length; s++) {
							var items = cat.subcategories[s].items;
							for (var k = 0; k < items.length; k++) {
								var opt = document.createElement("option");
								opt.value = items[k].name;
								opt.textContent = items[k].name;
								group.appendChild(opt);
							}
						}
						sel.appendChild(group);
					}
					if ($.fn.selectmenu && $sel.selectmenu("instance")) {
						$sel.selectmenu("refresh");
					}
				}
			});
		}

		if (window.URLSearchParams) {
			var params = new URLSearchParams(window.location.search);
			var prefillProduct = params.get("product");
			if (prefillProduct) {
				var $rqSel = $("#quoteProductSelect");
				if ($rqSel.length) {
					var matched = false;
					$rqSel.find("option").each(function() {
						if ($(this).val() === prefillProduct) {
							matched = true;
							return false;
						}
					});
					if (matched) {
						$rqSel.val(prefillProduct);
						if ($.fn.selectmenu && $rqSel.selectmenu("instance")) {
							$rqSel.selectmenu("refresh");
						}
					}
				}
			}
		}
	});
})(window.jQuery);
