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
        shownCount: document.getElementById("evoShownCount"),
        totalCount: document.getElementById("evoTotalCount"),
        contextLabel: document.getElementById("evoContextLabel"),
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

    var totalProducts = 0;
    for (var i = 0; i < catalog.categories.length; i++) {
        totalProducts += catalog.categories[i].count;
    }

    var state = {
        categoryId: "all",
        subcategoryId: null,
        viewMode: "sections",
        expanded: {}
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
        if (state.categoryId === "all") {
            return catalog.categories;
        }
        var activeCat = findCategory(state.categoryId);
        if (!activeCat) {
            return catalog.categories;
        }
        if (!state.subcategoryId) {
            return [activeCat];
        }
        var sub = findSubcategory(activeCat, state.subcategoryId);
        if (!sub) {
            return [activeCat];
        }
        return [{
            id: activeCat.id,
            code: activeCat.code,
            title: activeCat.title,
            description: activeCat.description,
            tags: activeCat.tags,
            count: sub.items.length,
            subcategories: [sub]
        }];
    }

    function countVisibleItems(cats) {
        var sum = 0;
        for (var i = 0; i < cats.length; i++) {
            sum += cats[i].count;
        }
        return sum;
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

    function buildCasCell(casText) {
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
        copyBtn.setAttribute("aria-label", "Copy CAS No. " + casText);
        copyBtn.setAttribute("title", "Copy CAS No.");
        copyBtn.appendChild(el("span", "fa fa-clone"));
        copyBtn.addEventListener("click", function (e) {
            e.stopPropagation();
            copyText(casText, copyBtn);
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
        var allCount = el("span", "evo-cat-pill-count notranslate", String(totalProducts));
        allCount.setAttribute("translate", "no");
        allBtn.appendChild(allCount);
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

                var codeSpan = el("span", "evo-sidebar-code notranslate", cat.code);
                codeSpan.setAttribute("translate", "no");
                btn.appendChild(codeSpan);

                btn.appendChild(el("span", "evo-sidebar-title", cat.title));

                var countSpan = el("span", "evo-sidebar-count notranslate", String(cat.count));
                countSpan.setAttribute("translate", "no");
                btn.appendChild(countSpan);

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
                    allSubBtn.textContent = "All Sub-categories (" + cat.subcategories.length + ")";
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

    function renderToolbar(visibleCats, shownCount) {
        var activeCat = state.categoryId !== "all" ? findCategory(state.categoryId) : null;
        var activeSub = activeCat ? findSubcategory(activeCat, state.subcategoryId) : null;

        els.shownCount.textContent = String(shownCount);
        els.totalCount.textContent = String(totalProducts);

        els.contextLabel.innerHTML = "";
        if (activeSub) {
            els.contextLabel.appendChild(document.createTextNode(" in "));
            els.contextLabel.appendChild(el("strong", "evo-context-highlight", activeCat.title + " — " + activeSub.title));
        } else if (activeCat) {
            els.contextLabel.appendChild(document.createTextNode(" in "));
            els.contextLabel.appendChild(el("strong", "evo-context-highlight", activeCat.title));
        }

        els.viewSectionsBtn.classList.toggle("is-active", state.viewMode === "sections");
        els.viewTableBtn.classList.toggle("is-active", state.viewMode === "table");
        els.expandGroup.classList.toggle("is-disabled", state.viewMode !== "sections");

        // Active filter chips bar
        els.activeFilters.innerHTML = "";
        if (!activeCat) {
            els.activeFilters.style.display = "none";
        } else {
            els.activeFilters.style.display = "flex";
            els.activeFilters.appendChild(el("span", "evo-filter-label", "Active filters:"));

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

            var clearAll = el("button", "evo-clear-filters", "Clear all");
            clearAll.type = "button";
            clearAll.addEventListener("click", function () {
                state.categoryId = "all";
                state.subcategoryId = null;
                state.expanded = {};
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
        var thNum = el("th", "evo-col-num", "#");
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

            var tdNum = el("td", "evo-col-num notranslate", padNum(i + 1, 3));
            tdNum.setAttribute("translate", "no");
            tr.appendChild(tdNum);

            var tdName = el("td", "evo-col-name");
            tdName.appendChild(el("span", "evo-product-name", item.name));
            tr.appendChild(tdName);

            if (showCatColumn) {
                var tdCat = el("td", "evo-col-cat");
                var catWrap = el("div", "evo-table-cat-wrap");
                var badge = el("span", "evo-table-cat-badge notranslate", "CAT " + item.catCode);
                badge.setAttribute("translate", "no");
                catWrap.appendChild(badge);
                catWrap.appendChild(el("span", "evo-table-sub-label", item.subTitle));
                tdCat.appendChild(catWrap);
                tr.appendChild(tdCat);
            }

            tr.appendChild(buildCasCell(item.cas));
            tbody.appendChild(tr);
        }

        table.appendChild(tbody);
        wrap.appendChild(table);
        return wrap;
    }

    function renderSections(visibleCats) {
        els.catalogContent.innerHTML = "";

        for (var i = 0; i < visibleCats.length; i++) {
            (function (cat) {
                var isExpanded = Boolean(state.expanded[cat.id]);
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
                var badge = el("span", "evo-cat-badge notranslate", "CAT " + cat.code);
                badge.setAttribute("translate", "no");
                titleRow.appendChild(badge);
                titleRow.appendChild(el("h3", "evo-cat-title", cat.title));
                var prodCount = el("span", "evo-cat-count", cat.count + (cat.count === 1 ? " Product" : " Products"));
                titleRow.appendChild(prodCount);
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
                    state.expanded[cat.id] = !Boolean(state.expanded[cat.id]);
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
                        subHeader.appendChild(el("span", "evo-subcat-count", sub.items.length + (sub.items.length === 1 ? " item" : " items")));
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
        var shownCount = countVisibleItems(visibleCats);
        renderSidebar();
        renderToolbar(visibleCats, shownCount);
        if (state.viewMode === "table") {
            renderMasterTable(visibleCats);
        } else {
            renderSections(visibleCats);
        }
    }

    // Bind toolbar controls
    els.expandAllBtn.addEventListener("click", function () {
        if (state.viewMode !== "sections") {
            return;
        }
        var visible = getFilteredCategories();
        for (var i = 0; i < visible.length; i++) {
            state.expanded[visible[i].id] = true;
        }
        render();
    });

    els.collapseAllBtn.addEventListener("click", function () {
        if (state.viewMode !== "sections") {
            return;
        }
        state.expanded = {};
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
