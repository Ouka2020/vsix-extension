// ==UserScript==
// @name         VSIX Version History Enhancer
// @namespace    Ouka2020
// @version      1.0.0
// @author       Ouka2020
// @description  Enhance VS Code Marketplace extension version history: display Code Engine, pre-release markers, and target platform download links, with platform, Code Engine, and version type filtering and pagination.
// @match        *://marketplace.visualstudio.com/items*
// @require      https://registry.npmmirror.com/ajax-hook/3.0.3/files/dist/ajaxhook.min.js
// @require      https://registry.npmmirror.com/dayjs/1.11.23/files/dayjs.min.js
// @require      https://registry.npmmirror.com/dayjs/1.11.23/files/plugin/utc.js
// @require      https://registry.npmmirror.com/dayjs/1.11.23/files/plugin/timezone.js
// @tag          vscode
// @tag          marketplace
// @tag          version-history
// @tag          extension
// @grant        GM_addStyle
// @grant        unsafeWindow
// @run-at       document-start
// ==/UserScript==

(function(ajax_hook, dayjs_esm, dayjs_esm_plugin_utc, dayjs_esm_plugin_timezone) {
	"use strict";
	var __create = Object.create;
	var __defProp = Object.defineProperty;
	var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
	var __getOwnPropNames = Object.getOwnPropertyNames;
	var __getProtoOf = Object.getPrototypeOf;
	var __hasOwnProp = Object.prototype.hasOwnProperty;
	var __copyProps = (to, from, except, desc) => {
		if (from && typeof from === "object" || typeof from === "function") {
			for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) {
				desc = __getOwnPropDesc(from, key);
				__defProp(to, key, {
					get: desc && desc.get && !desc.configurable ? desc.get : () => from[key],
					enumerable: !desc || desc.enumerable
				});
			}
		}
		return to;
	};
	var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
		value: mod,
		enumerable: true
	}) : target, mod));
	dayjs_esm = __toESM(dayjs_esm);
	dayjs_esm_plugin_utc = __toESM(dayjs_esm_plugin_utc);
	dayjs_esm_plugin_timezone = __toESM(dayjs_esm_plugin_timezone);
	var Flag = {
		ShowLatestVersion: 512,
		ShowStatistics: 256,
		ShowExtensionInstallationTargets: 64,
		ShowVersionProperties: 16,
		ShowExtensionCategoryAndTags: 4,
		ShowVersionHistoryDetails: 2,
		ShowVersionHistory: 1
	};
	var PropertyKey = {
		Getstarted: "Microsoft.VisualStudio.Services.Links.Getstarted",
		Support: "Microsoft.VisualStudio.Services.Links.Support",
		Learn: "Microsoft.VisualStudio.Services.Links.Learn",
		Source: "Microsoft.VisualStudio.Services.Links.Source",
		GitHub: "Microsoft.VisualStudio.Services.Links.GitHub",
		CodeEngine: "Microsoft.VisualStudio.Code.Engine",
		GitHubFlavoredMarkdown: "Microsoft.VisualStudio.Services.GitHubFlavoredMarkdown",
		ExtensionDependencies: "Microsoft.VisualStudio.Code.ExtensionDependencies",
		ExtensionPack: "Microsoft.VisualStudio.Code.ExtensionPack",
		LocalizedLanguages: "Microsoft.VisualStudio.Code.LocalizedLanguages",
		ExtensionKind: "Microsoft.VisualStudio.Code.ExtensionKind",
		PreRelease: "Microsoft.VisualStudio.Code.PreRelease",
		Pricing: "Microsoft.VisualStudio.Services.Content.Pricing",
		EnabledApiProposals: "Microsoft.VisualStudio.Code.EnabledApiProposals",
		ExecutesCode: "Microsoft.VisualStudio.Code.ExecutesCode",
		VsixSha256: "Microsoft.VisualStudio.Services.VsixSha256"
	};
	dayjs_esm.default.extend(dayjs_esm_plugin_utc.default);
	dayjs_esm.default.extend(dayjs_esm_plugin_timezone.default);
	GM_addStyle(`
.version-history-table {
  width: 100% !important;
}

.vh-redirection-message-bar-container {
  width: 100% !important;
}

.version-history-container-column {
  text-align: center !important;
  width: 25% !important;
 }

 .element-hide {
  display: none !important;
 }

.version-history-pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: 12px;
}

.version-history-pagination button {
  cursor: pointer;
}

.version-history-filters {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-bottom: 12px;
  width: 100%;
}

.version-history-filters select {
  margin-left: 4px;
}
`);
	var __table = null;
	var __span = null;
	var __pageLoaded = document.readyState === "complete";
	var __loading = false;
	var __loadingQueued = false;
	var __pageLoadCallbacks = [];
	var __extInfo = null;
	var __rows = [];
	var __currentPage = 1;
	var __pagination = null;
	var __prevButton = null;
	var __nextButton = null;
	var __pageInfo = null;
	var __filters = null;
	var __platformSelect = null;
	var __codeEngineSelect = null;
	var __releaseSelect = null;
	var __platformFilter = "";
	var __codeEngineFilter = "";
	var __releaseFilter = "";
	var PAGE_SIZE = 10;
	var FILTER_ALL = "";
	var CODE_ENGINE_EMPTY = "__empty__";
	var RELEASE_FILTER_RELEASE = "release";
	var RELEASE_FILTER_PRE = "pre";
	var win = unsafeWindow ?? window;
	function init() {
		const div = document.querySelector("div.version-history-top-container");
		__span = document.createElement("span");
		__span.className = "element-hide";
		__span.innerText = "Loading";
		__table = document.querySelector("table.version-history-table");
		div?.appendChild(__span);
	}
	function onPageLoaded(callback) {
		if (__pageLoaded) callback();
		else __pageLoadCallbacks.push(callback);
	}
	function flushPageLoadCallbacks() {
		while (__pageLoadCallbacks.length > 0) __pageLoadCallbacks.shift()();
	}
	function applyLoading() {
		__span?.classList.toggle("element-hide", !__loading);
		__table?.classList.toggle("element-hide", __loading);
	}
	function toggleLoading(show) {
		__loading = show;
		if (__pageLoaded) {
			applyLoading();
			return;
		}
		if (!__loadingQueued) {
			__loadingQueued = true;
			onPageLoaded(() => {
				__loadingQueued = false;
				applyLoading();
			});
		}
	}
	function isMonitorItem(config) {
		return config.method === "POST" && config.url === "/_apis/public/gallery/extensionquery";
	}
	function getCodeEngine(p) {
		return p?.find((item) => item.key === PropertyKey.CodeEngine)?.value || "";
	}
	function toLocaleDateTimeString(date) {
		return dayjs_esm.default.utc(date).local().format("YYYY-MM-DD HH:mm:ss");
	}
	function downloadUrl(publisherName, extensionName, version) {
		return `https://marketplace.visualstudio.com/_apis/public/gallery/publishers/${publisherName}/vsextensions/${extensionName}/${version}/vspackage`;
	}
	function reduceData(extInfo) {
		if (!extInfo.versions) return [];
		return Array.from(extInfo.versions.reduce((m, i) => {
			const e = m.get(i.version) ?? {
				version: i.version,
				targetPlatforms: [],
				lastUpdatedList: [],
				codeEngine: "",
				isPreRelease: false
			};
			if (i.targetPlatform) e.targetPlatforms.push(i.targetPlatform);
			e.lastUpdatedList.push(i.lastUpdated);
			e.codeEngine = getCodeEngine(i.properties);
			if (i.properties?.some((item) => item.key === PropertyKey.PreRelease)) e.isPreRelease = true;
			return m.set(i.version, e);
		}, new Map()).values());
	}
	function createTr() {
		const tr_new = document.createElement("tr");
		tr_new.className = "version-history-container-row";
		return tr_new;
	}
	function createTdText(text) {
		const td_new = document.createElement("td");
		td_new.className = "version-history-container-column";
		td_new.innerText = text;
		return td_new;
	}
	function createTdLink(text, url) {
		const td_new = document.createElement("td");
		td_new.className = "version-history-container-column";
		if (text.length > 0) text.forEach((t, index) => {
			if (index > 0) {
				const span = document.createElement("span");
				span.innerText = ", ";
				td_new.appendChild(span);
			}
			const a = document.createElement("a");
			a.href = `${url}?targetPlatform=${t}`;
			a.innerText = "Download";
			td_new.appendChild(a);
		});
		else {
			const a = document.createElement("a");
			a.href = url;
			a.innerText = "Download";
			td_new.appendChild(a);
		}
		return td_new;
	}
	function createTdLinkDropdown(platforms, url) {
		const td_new = document.createElement("td");
		td_new.className = "version-history-container-column";
		if (platforms.length > 0) {
			const select = document.createElement("select");
			addSelectOption(select, "", "Download");
			platforms.forEach((p) => addSelectOption(select, p, p));
			select.addEventListener("change", () => {
				const platform = select.value;
				if (!platform) return;
				select.value = "";
				win.location.href = `${url}?targetPlatform=${platform}`;
			});
			td_new.appendChild(select);
		} else {
			const a = document.createElement("a");
			a.href = url;
			a.innerText = "Download";
			td_new.appendChild(a);
		}
		return td_new;
	}
	function addSelectOption(select, value, label) {
		const option = document.createElement("option");
		option.value = value;
		option.innerText = label;
		select.appendChild(option);
	}
	function ensureFilters() {
		if (!__table || __filters?.isConnected) return;
		const container = document.createElement("div");
		container.className = "version-history-filters";
		const platformLabel = document.createElement("label");
		platformLabel.innerText = "Platform: ";
		const platformSelect = document.createElement("select");
		__platformSelect = platformSelect;
		platformSelect.addEventListener("change", () => {
			__platformFilter = platformSelect.value;
			__currentPage = 1;
			renderPage();
		});
		platformLabel.appendChild(platformSelect);
		const engineLabel = document.createElement("label");
		engineLabel.innerText = "Code Engine: ";
		const engineSelect = document.createElement("select");
		__codeEngineSelect = engineSelect;
		engineSelect.addEventListener("change", () => {
			__codeEngineFilter = engineSelect.value;
			__currentPage = 1;
			renderPage();
		});
		engineLabel.appendChild(engineSelect);
		const releaseLabel = document.createElement("label");
		releaseLabel.innerText = "Version Type: ";
		const releaseSelect = document.createElement("select");
		__releaseSelect = releaseSelect;
		releaseSelect.addEventListener("change", () => {
			__releaseFilter = releaseSelect.value;
			__currentPage = 1;
			renderPage();
		});
		releaseLabel.appendChild(releaseSelect);
		container.append(platformLabel, engineLabel, releaseLabel);
		__table.insertAdjacentElement("beforebegin", container);
		__filters = container;
	}
	function populateFilters() {
		ensureFilters();
		if (!__platformSelect || !__codeEngineSelect || !__releaseSelect) return;
		__platformFilter = FILTER_ALL;
		__codeEngineFilter = FILTER_ALL;
		__releaseFilter = FILTER_ALL;
		const platformSelect = __platformSelect;
		const codeEngineSelect = __codeEngineSelect;
		const releaseSelect = __releaseSelect;
		platformSelect.innerHTML = "";
		codeEngineSelect.innerHTML = "";
		releaseSelect.innerHTML = "";
		addSelectOption(platformSelect, FILTER_ALL, "All");
		addSelectOption(codeEngineSelect, FILTER_ALL, "All");
		addSelectOption(releaseSelect, FILTER_ALL, "All");
		addSelectOption(releaseSelect, RELEASE_FILTER_RELEASE, "Release");
		addSelectOption(releaseSelect, RELEASE_FILTER_PRE, "Pre-release");
		const platforms = new Set();
		const engines = new Set();
		for (const row of __rows) {
			row.targetPlatforms.forEach((p) => platforms.add(p));
			engines.add(row.codeEngine);
		}
		Array.from(platforms).sort().forEach((p) => addSelectOption(platformSelect, p, p));
		Array.from(engines).sort().reverse().forEach((engine) => {
			if (engine === "") addSelectOption(codeEngineSelect, CODE_ENGINE_EMPTY, "Not specified");
			else addSelectOption(codeEngineSelect, engine, engine);
		});
	}
	function getFilteredRows() {
		return __rows.filter((row) => {
			if (__platformFilter !== FILTER_ALL && row.targetPlatforms.indexOf(__platformFilter) === -1) return false;
			if (__codeEngineFilter !== FILTER_ALL) {
				if ((row.codeEngine === "" ? CODE_ENGINE_EMPTY : row.codeEngine) !== __codeEngineFilter) return false;
			}
			if (__releaseFilter === RELEASE_FILTER_RELEASE && row.isPreRelease) return false;
			if (__releaseFilter === RELEASE_FILTER_PRE && !row.isPreRelease) return false;
			return true;
		});
	}
	function getTotalPages() {
		return Math.max(1, Math.ceil(getFilteredRows().length / PAGE_SIZE));
	}
	function ensurePagination() {
		if (!__table || __pagination?.isConnected) return;
		const container = document.createElement("div");
		container.className = "version-history-pagination";
		__prevButton = document.createElement("button");
		__prevButton.type = "button";
		__prevButton.innerText = "上一页";
		__prevButton.addEventListener("click", () => {
			if (__currentPage > 1) {
				__currentPage--;
				renderPage();
			}
		});
		__pageInfo = document.createElement("span");
		__nextButton = document.createElement("button");
		__nextButton.type = "button";
		__nextButton.innerText = "下一页";
		__nextButton.addEventListener("click", () => {
			if (__currentPage < getTotalPages()) {
				__currentPage++;
				renderPage();
			}
		});
		container.append(__prevButton, __pageInfo, __nextButton);
		__table.insertAdjacentElement("afterend", container);
		__pagination = container;
	}
	function renderPage() {
		if (!__table) return;
		ensurePagination();
		const rows = getFilteredRows();
		const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
		__currentPage = Math.min(Math.max(1, __currentPage), totalPages);
		const tbody = __table.querySelector("tbody");
		if (tbody) tbody.remove();
		const tbody_new = document.createElement("tbody");
		tbody_new.className = "version-history-table-body";
		const start = (__currentPage - 1) * PAGE_SIZE;
		for (const r of rows.slice(start, start + PAGE_SIZE)) {
			const tr_new = createTr();
			tbody_new.appendChild(tr_new);
			tr_new.appendChild(createTdText(r.isPreRelease ? `${r.version}(pre)` : r.version));
			tr_new.appendChild(createTdText(r.codeEngine));
			tr_new.appendChild(createTdText(toLocaleDateTimeString(r.lastUpdatedList[0])));
			const url = __extInfo ? downloadUrl(__extInfo.publisher.publisherName, __extInfo.extensionName, r.version) : "";
			if (__platformFilter === FILTER_ALL) tr_new.appendChild(createTdLinkDropdown(r.targetPlatforms, url));
			else {
				const platforms = r.targetPlatforms.filter((p) => p === __platformFilter);
				tr_new.appendChild(createTdLink(platforms, url));
			}
		}
		__table.appendChild(tbody_new);
		if (__pageInfo) __pageInfo.innerText = `第 ${__currentPage} / ${totalPages} 页`;
		if (__prevButton) __prevButton.disabled = __currentPage <= 1;
		if (__nextButton) __nextButton.disabled = __currentPage >= totalPages;
	}
	function updateTable(extInfo) {
		onPageLoaded(() => {
			if (!__table) return;
			__extInfo = extInfo;
			__rows = reduceData(extInfo);
			__currentPage = 1;
			const th = __table.querySelector("thead > tr > th:nth-child(2)");
			if (th) th.innerText = "Code Engine";
			const tr = __table.querySelector("thead > tr");
			if (tr && !tr.querySelector("th[data-column=\"download\"]")) {
				const thTarget = document.createElement("th");
				thTarget.className = "version-history-container-column";
				thTarget.dataset.column = "download";
				tr.appendChild(thTarget);
			}
			populateFilters();
			renderPage();
		});
	}
	var PAGE_DEFAULT_FLAGS = 2151;
	(0, ajax_hook.proxy)({
		onRequest(config, handler) {
			if (isMonitorItem(config)) {
				if (typeof config.body === "string") {
					const body = JSON.parse(config.body);
					if (body.flags === PAGE_DEFAULT_FLAGS) {
						toggleLoading(true);
						body.flags = Flag.ShowVersionHistory | Flag.ShowVersionProperties;
						config.body = JSON.stringify(body);
					}
				} else console.log("request body is not string");
			}
			handler.next(config);
		},
		onResponse(response, handler) {
			if (isMonitorItem(response.config)) {
				if (typeof response.response === "string") {
					if (JSON.parse(response.config.body).flags === (Flag.ShowVersionHistory | Flag.ShowVersionProperties)) {
						const data = JSON.parse(response.response);
						if (data.results[0].extensions[0]) updateTable(data.results[0].extensions[0]);
						toggleLoading(false);
					}
				} else console.log("response body is not string");
			}
			handler.next(response);
		}
	}, win);
	function handlePageLoad() {
		init();
		__pageLoaded = true;
		console.log("page loaded");
		flushPageLoadCallbacks();
	}
	if (__pageLoaded) handlePageLoad();
	else win.addEventListener("load", handlePageLoad, {
		once: true,
		capture: true
	});
})(ah, dayjs, dayjs_plugin_utc, dayjs_plugin_timezone);
