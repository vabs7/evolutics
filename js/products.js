/* Evolutics Product Catalog Interactive UI (products.html only) */
(function () {
    "use strict";

    var catalog = window.EVOLUTICS_CATALOG;
    if (!catalog || !catalog.categories) {
        return;
    }

    var els = {
        sidebarNav: document.getElementById("evoCategoryNav"),
        sidebarToggle: document.getElementById("evoMobileCatToggle"),
        sidebarBody: document.getElementById("evoSidebarScroll"),
        searchInput: document.getElementById("evoProductSearch"),
        searchClear: document.getElementById("evoSearchClear"),
        expandAllBtn: document.getElementById("evoExpandAllBtn"),
        collapseAllBtn: document.getElementById("evoCollapseAllBtn"),
        expandGroup: document.getElementById("evoExpandCollapseGroup"),
        viewSectionsBtn: document.getElementById("evoViewSectionsBtn"),
        viewTableBtn: document.getElementById("evoViewTableBtn"),
        activeFilters: document.getElementById("evoActiveFilters"),
        catalogContent: document.getElementById("evoCatalogContent"),
        catalogNote: document.getElementById("evoCatalogNote")
    };

    if (!els.sidebarNav || !els.catalogContent) {
        return;
    }

    var state = {
        categoryId: "all",
        subcategoryId: null,
        searchQuery: "",
        viewMode: "sections",
        expanded: {},
        searchExpanded: {}
    };

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) {
            node.className = className;
        }
        if (text !== undefined && text !== null) {
            node.textContent = text;
        }
        return node;
    }

    function padNum(num, width) {
        var s = String(num);
        while (s.length < width) {
            s = "0" + s;
        }
        return s;
    }

    function findCategory(catId) {
        for (var i = 0; i < catalog.categories.length; i++) {
            if (catalog.categories[i].id === catId) {
                return catalog.categories[i];
            }
        }
        return null;
    }

    function findSubcategory(cat, subId) {
        if (!cat || !subId) {
            return null;
        }
        for (var i = 0; i < cat.subcategories.length; i++) {
            if (cat.subcategories[i].id === subId) {
                return cat.subcategories[i];
            }
        }
        return null;
    }

    function getFilteredCategories() {
        var baseCats = catalog.categories;
        if (state.categoryId !== "all") {
            var activeCat = findCategory(state.categoryId);
            if (activeCat) {
                if (!state.subcategoryId) {
                    baseCats = [activeCat];
                } else {
                    var sub = findSubcategory(activeCat, state.subcategoryId);
                    baseCats = sub ? [{
                        id: activeCat.id,
                        title: activeCat.title,
                        description: activeCat.description,
                        tags: activeCat.tags,
                        subcategories: [sub]
                    }] : [activeCat];
                }
            }
        }

        var query = state.searchQuery.trim().toLowerCase();
        if (!query) {
            return baseCats;
        }

        var terms = query.split(/\s+/);
        var filtered = [];
        for (var i = 0; i < baseCats.length; i++) {
            var cat = baseCats[i];
            var matchedSubs = [];
            for (var s = 0; s < cat.subcategories.length; s++) {
                var subItem = cat.subcategories[s];
                var matchedItems = [];
                for (var k = 0; k < subItem.items.length; k++) {
                    var p = subItem.items[k];
                    var haystack = (p.name + " " + p.cas).toLowerCase();
                    var allMatch = true;
                    for (var t = 0; t < terms.length; t++) {
                        if (haystack.indexOf(terms[t]) === -1) {
                            allMatch = false;
                            break;
                        }
                    }
                    if (allMatch) {
                        matchedItems.push(p);
                    }
                }
                if (matchedItems.length > 0) {
                    matchedSubs.push({
                        id: subItem.id,
                        title: subItem.title,
                        items: matchedItems
                    });
                }
            }
            if (matchedSubs.length > 0) {
                filtered.push({
                    id: cat.id,
                    title: cat.title,
                    description: cat.description,
                    tags: cat.tags,
                    subcategories: matchedSubs
                });
            }
        }
        return filtered;
    }

    function copyText(text, btn) {
        function markCopied() {
            var icon = btn.querySelector(".fa");
            if (icon) {
                icon.className = "fa fa-check";
            }
            btn.classList.add("is-copied");
            btn.setAttribute("title", "Copied!");
            window.setTimeout(function () {
                if (icon) {
                    icon.className = "fa fa-clone";
                }
                btn.classList.remove("is-copied");
                btn.setAttribute("title", "Copy CAS No.");
            }, 1400);
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(markCopied, function () {
                fallbackCopy(text, markCopied);
            });
        } else {
            fallbackCopy(text, markCopied);
        }
    }

    function fallbackCopy(text, onDone) {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        try {
            document.execCommand("copy");
            onDone();
        } catch (e) {
            /* ignore */
        }
        document.body.removeChild(ta);
    }

    function buildCasCell(casText, productName) {
        var td = el("td", "evo-col-cas");
        var isRequestOnly = !casText || casText.toLowerCase().indexOf("available") !== -1;

        if (isRequestOnly) {
            td.appendChild(el("span", "evo-cas-muted", casText || "Available on request"));
            return td;
        }

        var pill = el("span", "evo-cas-pill notranslate");
        pill.setAttribute("translate", "no");
        pill.appendChild(el("span", "evo-cas-code", casText));

        var copyBtn = el("button", "evo-cas-copy");
        copyBtn.type = "button";
        copyBtn.setAttribute("aria-label", "Copy CAS No. " + casText + " and go to Request a Quote");
        copyBtn.setAttribute("title", "Copy CAS No. & Request a Quote");
        copyBtn.appendChild(el("span", "fa fa-clone"));
        copyBtn.addEventListener("click", function (e) {
            e.stopPropagation();
            if (navigator.clipboard && navigator.clipboard.writeText) {
                try {
                    navigator.clipboard.writeText(casText).catch(function () {});
                } catch (err) {
                    /* ignore */
                }
            }
            fallbackCopy(casText, function () {});
            var targetUrl = "request-quote.html";
            if (productName) {
                targetUrl += "?product=" + encodeURIComponent(productName);
            }
            window.location.href = targetUrl;
        });
        pill.appendChild(copyBtn);
        td.appendChild(pill);
        return td;
    }

    function renderSidebar() {
        els.sidebarNav.innerHTML = "";

        var allBtn = el("button", "evo-cat-all-btn" + (state.categoryId === "all" ? " is-active" : ""));
        allBtn.type = "button";
        allBtn.appendChild(el("span", "evo-cat-all-label", "All Products"));
        allBtn.addEventListener("click", function () {
            state.categoryId = "all";
            state.subcategoryId = null;
            state.expanded = {};
            render();
        });
        els.sidebarNav.appendChild(allBtn);

        var divider = el("div", "evo-sidebar-divider");
        els.sidebarNav.appendChild(divider);

        var list = el("ul", "evo-sidebar-list");
        for (var i = 0; i < catalog.categories.length; i++) {
            (function (cat) {
                var isSelected = state.categoryId === cat.id;
                var li = el("li", "evo-sidebar-item" + (isSelected ? " is-selected" : ""));

                var btn = el("button", "evo-sidebar-cat-btn");
                btn.type = "button";

                btn.appendChild(el("span", "evo-sidebar-title", cat.title));

                btn.addEventListener("click", function () {
                    state.categoryId = cat.id;
                    state.subcategoryId = null;
                    state.expanded[cat.id] = true;
                    render();
                });
                li.appendChild(btn);

                if (isSelected && cat.subcategories.length > 0) {
                    var subWrap = el("div", "evo-sidebar-subwrap");

                    var allSubBtn = el("button", "evo-sidebar-sub-all" + (!state.subcategoryId ? " is-active" : ""));
                    allSubBtn.type = "button";
                    allSubBtn.textContent = "All Sub-categories";
                    allSubBtn.addEventListener("click", function () {
                        state.subcategoryId = null;
                        state.expanded[cat.id] = true;
                        render();
                    });
                    subWrap.appendChild(allSubBtn);

                    var subList = el("ul", "evo-sidebar-sublist");
                    for (var j = 0; j < cat.subcategories.length; j++) {
                        (function (sub) {
                            var subActive = state.subcategoryId === sub.id;
                            var subLi = el("li", subActive ? "is-active" : "");
                            var subBtn = el("button", "evo-sidebar-sub-btn" + (subActive ? " is-active" : ""));
                            subBtn.type = "button";
                            subBtn.textContent = sub.title;
                            subBtn.addEventListener("click", function () {
                                state.subcategoryId = sub.id;
                                state.expanded[cat.id] = true;
                                render();
                            });
                            subLi.appendChild(subBtn);
                            subList.appendChild(subLi);
                        })(cat.subcategories[j]);
                    }
                    subWrap.appendChild(subList);
                    li.appendChild(subWrap);
                }

                list.appendChild(li);
            })(catalog.categories[i]);
        }
        els.sidebarNav.appendChild(list);
    }

    function clearSearchInput() {
        state.searchQuery = "";
        state.searchExpanded = {};
        if (els.searchInput) {
            els.searchInput.value = "";
        }
    }

    function renderToolbar() {
        var activeCat = state.categoryId !== "all" ? findCategory(state.categoryId) : null;
        var activeSub = activeCat ? findSubcategory(activeCat, state.subcategoryId) : null;
        var trimmedSearch = state.searchQuery.trim();

        if (els.searchClear) {
            els.searchClear.style.display = state.searchQuery.length > 0 ? "inline-flex" : "none";
        }

        els.viewSectionsBtn.classList.toggle("is-active", state.viewMode === "sections");
        els.viewTableBtn.classList.toggle("is-active", state.viewMode === "table");
        els.expandGroup.classList.toggle("is-disabled", state.viewMode !== "sections");

        // Active filter chips bar
        els.activeFilters.innerHTML = "";
        if (!activeCat && !trimmedSearch) {
            els.activeFilters.style.display = "none";
        } else {
            els.activeFilters.style.display = "flex";
            els.activeFilters.appendChild(el("span", "evo-filter-label", "Active filters:"));

            if (activeCat) {
                var catChip = el("span", "evo-filter-chip");
                catChip.appendChild(document.createTextNode("Category: " + activeCat.title));
                var catClose = el("button", "evo-chip-remove");
                catClose.type = "button";
                catClose.setAttribute("aria-label", "Remove category filter");
                catClose.appendChild(el("span", "fa fa-times"));
                catClose.addEventListener("click", function () {
                    state.categoryId = "all";
                    state.subcategoryId = null;
                    state.expanded = {};
                    render();
                });
                catChip.appendChild(catClose);
                els.activeFilters.appendChild(catChip);
            }

            if (activeSub) {
                var subChip = el("span", "evo-filter-chip");
                subChip.appendChild(document.createTextNode("Sub-category: " + activeSub.title));
                var subClose = el("button", "evo-chip-remove");
                subClose.type = "button";
                subClose.setAttribute("aria-label", "Remove sub-category filter");
                subClose.appendChild(el("span", "fa fa-times"));
                subClose.addEventListener("click", function () {
                    state.subcategoryId = null;
                    render();
                });
                subChip.appendChild(subClose);
                els.activeFilters.appendChild(subChip);
            }

            if (trimmedSearch) {
                var searchChip = el("span", "evo-filter-chip");
                searchChip.appendChild(document.createTextNode("Search: \"" + trimmedSearch + "\""));
                var searchClose = el("button", "evo-chip-remove");
                searchClose.type = "button";
                searchClose.setAttribute("aria-label", "Clear search query");
                searchClose.appendChild(el("span", "fa fa-times"));
                searchClose.addEventListener("click", function () {
                    clearSearchInput();
                    render();
                });
                searchChip.appendChild(searchClose);
                els.activeFilters.appendChild(searchChip);
            }

            var clearAll = el("button", "evo-clear-filters", "Clear all");
            clearAll.type = "button";
            clearAll.addEventListener("click", function () {
                state.categoryId = "all";
                state.subcategoryId = null;
                state.expanded = {};
                clearSearchInput();
                render();
            });
            els.activeFilters.appendChild(clearAll);
        }
    }

    function buildTable(items, showCatColumn) {
        var wrap = el("div", "evo-table-responsive");
        var table = el("table", "evo-product-table");

        var thead = document.createElement("thead");
        var headTr = document.createElement("tr");
        var thNum = el("th", "evo-col-num", "");
        thNum.setAttribute("scope", "col");
        headTr.appendChild(thNum);

        var thName = el("th", "evo-col-name", "Chemical / Product Name");
        thName.setAttribute("scope", "col");
        headTr.appendChild(thName);

        if (showCatColumn) {
            var thCat = el("th", "evo-col-cat", "Category");
            thCat.setAttribute("scope", "col");
            headTr.appendChild(thCat);
        }

        var thCas = el("th", "evo-col-cas", "CAS No.");
        thCas.setAttribute("scope", "col");
        headTr.appendChild(thCas);

        thead.appendChild(headTr);
        table.appendChild(thead);

        var tbody = document.createElement("tbody");
        for (var i = 0; i < items.length; i++) {
            var item = items[i];
            var tr = document.createElement("tr");

            var tdNum = el("td", "evo-col-num", "");
            tr.appendChild(tdNum);

            var tdName = el("td", "evo-col-name");
            tdName.appendChild(el("span", "evo-product-name", item.name));
            tr.appendChild(tdName);

            if (showCatColumn) {
                var tdCat = el("td", "evo-col-cat");
                var catWrap = el("div", "evo-table-cat-wrap");
                catWrap.appendChild(el("span", "evo-table-cat-name", item.catTitle));
                catWrap.appendChild(el("span", "evo-table-sub-label", item.subTitle));
                tdCat.appendChild(catWrap);
                tr.appendChild(tdCat);
            }

            tr.appendChild(buildCasCell(item.cas, item.name));
            tbody.appendChild(tr);
        }

        table.appendChild(tbody);
        wrap.appendChild(table);
        return wrap;
    }

    function renderEmptyState() {
        els.catalogContent.innerHTML = "";
        var box = el("div", "evo-empty-state");
        var iconWrap = el("div", "evo-empty-icon");
        iconWrap.appendChild(el("span", "fa fa-search"));
        box.appendChild(iconWrap);
        box.appendChild(el("h3", null, "No matching products found"));
        var msg = state.searchQuery.trim()
            ? "No chemicals or CAS numbers matched \"" + state.searchQuery.trim() + "\"."
            : "No products match the selected filter.";
        box.appendChild(el("p", null, msg));
        var resetBtn = el("button", "evo-empty-reset", "Reset Search & Filters");
        resetBtn.type = "button";
        resetBtn.addEventListener("click", function () {
            state.categoryId = "all";
            state.subcategoryId = null;
            state.expanded = {};
            clearSearchInput();
            render();
        });
        box.appendChild(resetBtn);
        els.catalogContent.appendChild(box);
    }

    function renderSections(visibleCats) {
        if (visibleCats.length === 0) {
            renderEmptyState();
            return;
        }
        els.catalogContent.innerHTML = "";
        var hasSearch = state.searchQuery.trim().length > 0;

        for (var i = 0; i < visibleCats.length; i++) {
            (function (cat) {
                var isExpanded = hasSearch ? (state.searchExpanded[cat.id] !== false) : Boolean(state.expanded[cat.id]);
                var card = el("article", "evo-cat-card" + (isExpanded ? " is-expanded" : ""));
                card.id = cat.id;

                var headerBtn = el("button", "evo-cat-card-header");
                headerBtn.type = "button";
                headerBtn.setAttribute("aria-expanded", isExpanded ? "true" : "false");

                var chev = el("span", "evo-cat-chevron");
                chev.appendChild(el("span", "fa " + (isExpanded ? "fa-chevron-down" : "fa-chevron-right")));
                headerBtn.appendChild(chev);

                var headerBody = el("div", "evo-cat-header-main");

                var titleRow = el("div", "evo-cat-title-row");
                titleRow.appendChild(el("h3", "evo-cat-title", cat.title));
                headerBody.appendChild(titleRow);

                headerBody.appendChild(el("p", "evo-cat-desc", cat.description));

                if (cat.tags && cat.tags.length) {
                    var tagsRow = el("div", "evo-cat-tags");
                    for (var t = 0; t < cat.tags.length; t++) {
                        tagsRow.appendChild(el("span", "evo-cat-tag", cat.tags[t]));
                    }
                    headerBody.appendChild(tagsRow);
                }

                headerBtn.appendChild(headerBody);
                headerBtn.addEventListener("click", function () {
                    if (hasSearch) {
                        state.searchExpanded[cat.id] = !(state.searchExpanded[cat.id] !== false);
                    } else {
                        state.expanded[cat.id] = !Boolean(state.expanded[cat.id]);
                    }
                    render();
                });
                card.appendChild(headerBtn);

                if (isExpanded) {
                    var cardBody = el("div", "evo-cat-card-body");
                    for (var s = 0; s < cat.subcategories.length; s++) {
                        var sub = cat.subcategories[s];
                        var subBlock = el("div", "evo-subcat-block");

                        var subHeader = el("div", "evo-subcat-header");
                        var subTitleWrap = el("div", "evo-subcat-title-wrap");
                        subTitleWrap.appendChild(el("span", "evo-subcat-dot"));
                        subTitleWrap.appendChild(el("h4", "evo-subcat-title", sub.title));
                        subHeader.appendChild(subTitleWrap);
                        subBlock.appendChild(subHeader);

                        subBlock.appendChild(buildTable(sub.items, false));
                        cardBody.appendChild(subBlock);
                    }
                    card.appendChild(cardBody);
                }

                els.catalogContent.appendChild(card);
            })(visibleCats[i]);
        }
    }

    function renderMasterTable(visibleCats) {
        if (visibleCats.length === 0) {
            renderEmptyState();
            return;
        }
        els.catalogContent.innerHTML = "";
        var flatItems = [];
        for (var i = 0; i < visibleCats.length; i++) {
            var cat = visibleCats[i];
            for (var s = 0; s < cat.subcategories.length; s++) {
                var sub = cat.subcategories[s];
                for (var k = 0; k < sub.items.length; k++) {
                    var item = sub.items[k];
                    flatItems.push({
                        name: item.name,
                        cas: item.cas,
                        catCode: cat.code,
                        catTitle: cat.title,
                        subTitle: sub.title
                    });
                }
            }
        }
        var masterCard = el("div", "evo-master-card");
        masterCard.appendChild(buildTable(flatItems, true));
        els.catalogContent.appendChild(masterCard);
    }

    function render() {
        var visibleCats = getFilteredCategories();
        renderSidebar();
        renderToolbar();
        if (state.viewMode === "table") {
            renderMasterTable(visibleCats);
        } else {
            renderSections(visibleCats);
        }
    }

    // Bind toolbar controls
    if (els.searchInput) {
        els.searchInput.addEventListener("input", function () {
            state.searchQuery = els.searchInput.value || "";
            state.searchExpanded = {};
            render();
        });
    }

    if (els.searchClear) {
        els.searchClear.addEventListener("click", function () {
            clearSearchInput();
            render();
            if (els.searchInput) {
                els.searchInput.focus();
            }
        });
    }

    els.expandAllBtn.addEventListener("click", function () {
        if (state.viewMode !== "sections") {
            return;
        }
        var visible = getFilteredCategories();
        var hasSearch = state.searchQuery.trim().length > 0;
        for (var i = 0; i < visible.length; i++) {
            if (hasSearch) {
                state.searchExpanded[visible[i].id] = true;
            } else {
                state.expanded[visible[i].id] = true;
            }
        }
        render();
    });

    els.collapseAllBtn.addEventListener("click", function () {
        if (state.viewMode !== "sections") {
            return;
        }
        var hasSearch = state.searchQuery.trim().length > 0;
        if (hasSearch) {
            var visible = getFilteredCategories();
            for (var i = 0; i < visible.length; i++) {
                state.searchExpanded[visible[i].id] = false;
            }
        } else {
            state.expanded = {};
        }
        render();
    });

    els.viewSectionsBtn.addEventListener("click", function () {
        if (state.viewMode === "sections") {
            return;
        }
        state.viewMode = "sections";
        render();
    });

    els.viewTableBtn.addEventListener("click", function () {
        if (state.viewMode === "table") {
            return;
        }
        state.viewMode = "table";
        render();
    });

    if (els.sidebarToggle && els.sidebarBody) {
        els.sidebarToggle.addEventListener("click", function () {
            var collapsed = els.sidebarBody.classList.toggle("is-mobile-collapsed");
            els.sidebarToggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
            var icon = els.sidebarToggle.querySelector(".fa");
            if (icon) {
                icon.className = "fa " + (collapsed ? "fa-chevron-down" : "fa-chevron-up");
            }
        });
    }

    if (els.catalogNote && catalog.note) {
        els.catalogNote.textContent = catalog.note;
    }

    // Support direct hash links like products.html#cat-01
    if (window.location.hash) {
        var h = window.location.hash.replace(/^#/, "");
        var hashedCat = findCategory(h);
        if (hashedCat) {
            state.categoryId = hashedCat.id;
            state.expanded[hashedCat.id] = true;
        }
    }

    render();
})();
