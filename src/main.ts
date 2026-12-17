const FilterType = {
  ExtensionId: 7,
  Target: 8,
  Text: 10,
  Platform: 23,
} as const;
type FilterType = (typeof FilterType)[keyof typeof FilterType];

const SortOrder = {
  Asc: 1,
  Desc: 0,
} as const;
type SortOrder = (typeof SortOrder)[keyof typeof SortOrder];

const SortBy = {
  Relevance: 0,
  UpdatedDate: 1,
  Name: 2,
  Publisher: 3,
  Installs: 4,
  Trend: 8,
  PublishedDate: 10,
  Rating: 12,
} as const;
type SortBy = (typeof SortBy)[keyof typeof SortBy];

const Flag = {
  ShowLatestVersion: 1 << 9,
  ShowStatistics: 1 << 8,
  ShowExtensionInstallationTargets: 1 << 6,
  ShowVersionProperties: 1 << 4,
  ShowExtensionCategoryAndTags: 1 << 2,
  ShowVersionHistoryDetails: 1 << 1,
  ShowVersionHistory: 1,
} as const;
type Flag = (typeof Flag)[keyof typeof Flag];

const VersionFileAssetType = {
  Manifest: "Microsoft.VisualStudio.Code.Manifest",
  Changelog: "Microsoft.VisualStudio.Services.Content.Changelog",
  Details: "Microsoft.VisualStudio.Services.Content.Details",
  License: "Microsoft.VisualStudio.Services.Content.License",
  DefaultIcon: "Microsoft.VisualStudio.Services.Icons.Default",
  SmallIcon: "Microsoft.VisualStudio.Services.Icons.Small",
  VsixManifest: "Microsoft.VisualStudio.Services.VsixManifest",
  VsixPackage: "Microsoft.VisualStudio.Services.VSIXPackage",
  VsixSignature: "Microsoft.VisualStudio.Services.VsixSignature",
} as const;
type VersionFileAssetType = (typeof VersionFileAssetType)[keyof typeof VersionFileAssetType];

const PropertyKey = {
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
  VsixSha256: "Microsoft.VisualStudio.Services.VsixSha256",
} as const;
type PropertyKey = (typeof PropertyKey)[keyof typeof PropertyKey];

interface RequestData {
  assetTypes?: string[] | null,
  filters: {
    criteria: {
      filterType: FilterType,
      value: string
    }[],
    direction: number,
    pageSize: number,
    pageNumber: number,
    sortBy: SortBy,
    sortOrder: SortOrder,
  }[],
  flags: number,
}

interface ResponseData {
  results: ResponseDataItem[];
}

interface ResponseDataItem {
  extensions: ExtensionInfo[];
  resultMetadata: MetaInfo[];
}

interface ExtensionInfo {
  displayName: string;
  extensionId: string;
  extensionName: string;
  flags: string;
  installTargets: { target: string, targetVersion: string }[];
  lastUpdated: string;
  publishedDate: string;
  publisher: {
    publisherId: string;
    publisherName: string;
    displayName: string;
    flags: string;
    domain: string;
    isDomainVerified: boolean;
  };
  releaseDate: string;
  shortDescription: string;
  tags?: string[];
  versions?: {
    version: string;
    flags: string;
    lastUpdated: string;
    targetPlatform?: string;
    files: {
      assetType: VersionFileAssetType;
      source: string;
    }[],
    assetUri: string;
    fallbackAssetUri: string;
    properties?: {
      key: PropertyKey,
      value: string,
    }[];
  }[];
  description: string;
  versionsTruncated: boolean;
  categories?: string[];
}

interface MetaInfo {
  metadataType: string;
  metadataItems: {
    name: string,
    count: number
  }[]
}

interface VersionRow {
  version: string;
  targetPlatforms: string[];
  lastUpdatedList: string[];
  codeEngine: string;
  isPreRelease: boolean;
}

import { proxy, hook, XhrRequestConfig } from 'ajax-hook';
import dayjs from 'dayjs/esm'
import utc from 'dayjs/esm/plugin/utc'
import timezone from 'dayjs/esm/plugin/timezone'

dayjs.extend(utc)
dayjs.extend(timezone)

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
`)

var __table: HTMLTableElement | null = null;
var __span: HTMLSpanElement | null = null;
var __pageLoaded = document.readyState === 'complete';
var __loading = false;
var __loadingQueued = false;
var __pageLoadCallbacks: (() => void)[] = [];
var __extInfo: ExtensionInfo | null = null;
var __rows: VersionRow[] = [];
var __currentPage = 1;
var __pagination: HTMLDivElement | null = null;
var __prevButton: HTMLButtonElement | null = null;
var __nextButton: HTMLButtonElement | null = null;
var __pageInfo: HTMLSpanElement | null = null;
var __filters: HTMLDivElement | null = null;
var __platformSelect: HTMLSelectElement | null = null;
var __codeEngineSelect: HTMLSelectElement | null = null;
var __releaseSelect: HTMLSelectElement | null = null;
var __platformFilter = '';
var __codeEngineFilter = '';
var __releaseFilter = '';
const PAGE_SIZE = 10;
const FILTER_ALL = '';
const CODE_ENGINE_EMPTY = '__empty__';
const RELEASE_FILTER_RELEASE = 'release';
const RELEASE_FILTER_PRE = 'pre';
const win = unsafeWindow ?? window;

function init() {
  const div = document.querySelector<HTMLDivElement>("div.version-history-top-container");
  __span = document.createElement("span");
  __span.className = 'element-hide';
  __span.innerText = 'Loading';
  __table = document.querySelector("table.version-history-table");
  div?.appendChild(__span);
}

function onPageLoaded(callback: () => void) {
  if (__pageLoaded) {
    callback();
  } else {
    __pageLoadCallbacks.push(callback);
  }
}

function flushPageLoadCallbacks() {
  while (__pageLoadCallbacks.length > 0) {
    __pageLoadCallbacks.shift()!();
  }
}

function applyLoading() {
  __span?.classList.toggle('element-hide', !__loading);
  __table?.classList.toggle('element-hide', __loading);
}

function toggleLoading(show: boolean) {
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

function isMonitorItem(config: XhrRequestConfig): boolean {
  return config.method === 'POST' && config.url === '/_apis/public/gallery/extensionquery';
}

function getCodeEngine(p: NonNullable<ExtensionInfo["versions"]>[number]["properties"]): string {
  return p?.find(item => item.key === PropertyKey.CodeEngine)?.value || '';
}

function toLocaleDateTimeString(date: string): string {
  return dayjs.utc(date).local().format('YYYY-MM-DD HH:mm:ss');
}

function downloadUrl(publisherName: string, extensionName: string, version: string): string {
  return `https://marketplace.visualstudio.com/_apis/public/gallery/publishers/${publisherName}/vsextensions/${extensionName}/${version}/vspackage`;
}

function reduceData(extInfo: ExtensionInfo): VersionRow[] {
  if (!extInfo.versions) {
    return [];
  }

  return Array.from(
    extInfo.versions.reduce((m, i) => {
      const e = m.get(i.version) ?? { version: i.version, targetPlatforms: [], lastUpdatedList: [], codeEngine: '', isPreRelease: false };
      if (i.targetPlatform) {
        e.targetPlatforms.push(i.targetPlatform);
      }
      e.lastUpdatedList.push(i.lastUpdated);
      e.codeEngine = getCodeEngine(i.properties);
      if (i.properties?.some(item => item.key === PropertyKey.PreRelease)) {
        e.isPreRelease = true;
      }
      return m.set(i.version, e);
    }, new Map()).values()
  );
}

function createTr() {
  const tr_new = document.createElement("tr");
  tr_new.className = 'version-history-container-row';
  return tr_new;
}

function createTdText(text: string) {
  const td_new = document.createElement("td");
  td_new.className = 'version-history-container-column';
  td_new.innerText = text;
  return td_new;
}

function createTdLink(text: string[], url: string) {
  const td_new = document.createElement("td");
  td_new.className = 'version-history-container-column';
  if (text.length > 0) {
    text.forEach((t, index) => {
      if (index > 0) {
        const span = document.createElement("span");
        span.innerText = ", ";
        td_new.appendChild(span);
      }

      const a = document.createElement("a");
      a.href = `${url}?targetPlatform=${t}`;
      a.innerText = 'Download';
      td_new.appendChild(a);
    });
  } else {
    const a = document.createElement("a");
    a.href = url;
    a.innerText = 'Download';
    td_new.appendChild(a);
  }
  return td_new;
}

function createTdLinkDropdown(platforms: string[], url: string) {
  const td_new = document.createElement("td");
  td_new.className = 'version-history-container-column';
  if (platforms.length > 0) {
    const select = document.createElement("select");
    addSelectOption(select, '', 'Download');
    platforms.forEach(p => addSelectOption(select, p, p));
    select.addEventListener('change', () => {
      const platform = select.value;
      if (!platform) {
        return;
      }
      select.value = '';
      win.location.href = `${url}?targetPlatform=${platform}`;
    });
    td_new.appendChild(select);
  } else {
    const a = document.createElement("a");
    a.href = url;
    a.innerText = 'Download';
    td_new.appendChild(a);
  }
  return td_new;
}

function addSelectOption(select: HTMLSelectElement, value: string, label: string) {
  const option = document.createElement('option');
  option.value = value;
  option.innerText = label;
  select.appendChild(option);
}

function ensureFilters() {
  if (!__table || __filters?.isConnected) {
    return;
  }

  const container = document.createElement('div');
  container.className = 'version-history-filters';

  const platformLabel = document.createElement('label');
  platformLabel.innerText = 'Platform: ';
  const platformSelect = document.createElement('select');
  __platformSelect = platformSelect;
  platformSelect.addEventListener('change', () => {
    __platformFilter = platformSelect.value;
    __currentPage = 1;
    renderPage();
  });
  platformLabel.appendChild(platformSelect);

  const engineLabel = document.createElement('label');
  engineLabel.innerText = 'Code Engine: ';
  const engineSelect = document.createElement('select');
  __codeEngineSelect = engineSelect;
  engineSelect.addEventListener('change', () => {
    __codeEngineFilter = engineSelect.value;
    __currentPage = 1;
    renderPage();
  });
  engineLabel.appendChild(engineSelect);

  const releaseLabel = document.createElement('label');
  releaseLabel.innerText = 'Version Type: ';
  const releaseSelect = document.createElement('select');
  __releaseSelect = releaseSelect;
  releaseSelect.addEventListener('change', () => {
    __releaseFilter = releaseSelect.value;
    __currentPage = 1;
    renderPage();
  });
  releaseLabel.appendChild(releaseSelect);

  container.append(platformLabel, engineLabel, releaseLabel);
  __table.insertAdjacentElement('beforebegin', container);
  __filters = container;
}

function populateFilters() {
  ensureFilters();
  if (!__platformSelect || !__codeEngineSelect || !__releaseSelect) {
    return;
  }

  __platformFilter = FILTER_ALL;
  __codeEngineFilter = FILTER_ALL;
  __releaseFilter = FILTER_ALL;

  const platformSelect = __platformSelect;
  const codeEngineSelect = __codeEngineSelect;
  const releaseSelect = __releaseSelect;
  platformSelect.innerHTML = '';
  codeEngineSelect.innerHTML = '';
  releaseSelect.innerHTML = '';
  addSelectOption(platformSelect, FILTER_ALL, 'All');
  addSelectOption(codeEngineSelect, FILTER_ALL, 'All');
  addSelectOption(releaseSelect, FILTER_ALL, 'All');
  addSelectOption(releaseSelect, RELEASE_FILTER_RELEASE, 'Release');
  addSelectOption(releaseSelect, RELEASE_FILTER_PRE, 'Pre-release');

  const platforms = new Set<string>();
  const engines = new Set<string>();
  for (const row of __rows) {
    row.targetPlatforms.forEach(p => platforms.add(p));
    engines.add(row.codeEngine);
  }

  Array.from(platforms).sort().forEach(p => addSelectOption(platformSelect, p, p));
  Array.from(engines).sort().reverse().forEach(engine => {
    if (engine === '') {
      addSelectOption(codeEngineSelect, CODE_ENGINE_EMPTY, 'Not specified');
    } else {
      addSelectOption(codeEngineSelect, engine, engine);
    }
  });
}

function getFilteredRows(): VersionRow[] {
  return __rows.filter(row => {
    if (__platformFilter !== FILTER_ALL && row.targetPlatforms.indexOf(__platformFilter) === -1) {
      return false;
    }
    if (__codeEngineFilter !== FILTER_ALL) {
      const engine = row.codeEngine === '' ? CODE_ENGINE_EMPTY : row.codeEngine;
      if (engine !== __codeEngineFilter) {
        return false;
      }
    }
    if (__releaseFilter === RELEASE_FILTER_RELEASE && row.isPreRelease) {
      return false;
    }
    if (__releaseFilter === RELEASE_FILTER_PRE && !row.isPreRelease) {
      return false;
    }
    return true;
  });
}

function getTotalPages() {
  return Math.max(1, Math.ceil(getFilteredRows().length / PAGE_SIZE));
}

function ensurePagination() {
  if (!__table || __pagination?.isConnected) {
    return;
  }

  const container = document.createElement("div");
  container.className = 'version-history-pagination';

  __prevButton = document.createElement("button");
  __prevButton.type = 'button';
  __prevButton.innerText = '上一页';
  __prevButton.addEventListener('click', () => {
    if (__currentPage > 1) {
      __currentPage--;
      renderPage();
    }
  });

  __pageInfo = document.createElement("span");

  __nextButton = document.createElement("button");
  __nextButton.type = 'button';
  __nextButton.innerText = '下一页';
  __nextButton.addEventListener('click', () => {
    if (__currentPage < getTotalPages()) {
      __currentPage++;
      renderPage();
    }
  });

  container.append(__prevButton, __pageInfo, __nextButton);
  __table.insertAdjacentElement('afterend', container);
  __pagination = container;
}

function renderPage() {
  if (!__table) {
    return;
  }
  ensurePagination();

  const rows = getFilteredRows();
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  __currentPage = Math.min(Math.max(1, __currentPage), totalPages);

  const tbody = __table.querySelector("tbody");
  if (tbody) {
    tbody.remove();
  }
  const tbody_new = document.createElement("tbody");
  tbody_new.className = 'version-history-table-body';

  const start = (__currentPage - 1) * PAGE_SIZE;
  for (const r of rows.slice(start, start + PAGE_SIZE)) {
    const tr_new = createTr();
    tbody_new.appendChild(tr_new);
    tr_new.appendChild(createTdText(r.isPreRelease ? `${r.version}(pre)` : r.version));
    tr_new.appendChild(createTdText(r.codeEngine));
    tr_new.appendChild(createTdText(toLocaleDateTimeString(r.lastUpdatedList[0])));
    const url = __extInfo
      ? downloadUrl(__extInfo.publisher.publisherName, __extInfo.extensionName, r.version)
      : '';
    if (__platformFilter === FILTER_ALL) {
      tr_new.appendChild(createTdLinkDropdown(r.targetPlatforms, url));
    } else {
      const platforms = r.targetPlatforms.filter(p => p === __platformFilter);
      tr_new.appendChild(createTdLink(platforms, url));
    }
  }
  __table.appendChild(tbody_new);

  if (__pageInfo) {
    __pageInfo.innerText = `第 ${__currentPage} / ${totalPages} 页`;
  }
  if (__prevButton) {
    __prevButton.disabled = __currentPage <= 1;
  }
  if (__nextButton) {
    __nextButton.disabled = __currentPage >= totalPages;
  }
}

function updateTable(extInfo: ExtensionInfo) {
  onPageLoaded(() => {
    if (!__table) {
      return;
    }
    __extInfo = extInfo;
    __rows = reduceData(extInfo);
    __currentPage = 1;

    const th = __table.querySelector<HTMLTableCellElement>("thead > tr > th:nth-child(2)");
    if (th) {
      th.innerText = 'Code Engine';
    }
    const tr = __table.querySelector<HTMLTableRowElement>("thead > tr");
    if (tr && !tr.querySelector('th[data-column="download"]')) {
      const thTarget = document.createElement("th");
      thTarget.className = 'version-history-container-column';
      thTarget.dataset.column = 'download';
      tr.appendChild(thTarget);
    }

    populateFilters();
    renderPage();
  });
}

const tableObserver = new MutationObserver(() => {
  renderPage();
});

// 页面默认请求带的 flags，命中后改写为仅拉取版本历史与属性
const PAGE_DEFAULT_FLAGS = 2151;

// proxy({
//   onRequest(config: XhrRequestConfig, handler) {
//     if (isMonitorItem(config)) {
//       if (typeof config.body === 'string') {
//         const body: RequestData = JSON.parse(config.body);
//         if (body.flags === PAGE_DEFAULT_FLAGS) {
//           toggleLoading(true);
//           body.flags = Flag.ShowVersionHistory | Flag.ShowVersionProperties;
//           config.body = JSON.stringify(body);
//           tableObserver.disconnect();
//         }
//       } else {
//         console.log('request body is not string');
//       }
//     }
//     handler.next(config);
//   },
//   onResponse(response, handler) {
//     if (isMonitorItem(response.config)) {
//       if (typeof response.response === 'string') {
//         const body: RequestData = JSON.parse(response.config.body);
//         if (body.flags === (Flag.ShowVersionHistory | Flag.ShowVersionProperties)) {
//           const data: ResponseData = JSON.parse(response.response);
//           if (data.results[0].extensions[0]) {
//             updateTable(data.results[0].extensions[0]);
//             tableObserver.observe(__table!, { childList: true });
//           }
//           toggleLoading(false);
//         }
//       } else {
//         console.log('response body is not string');
//       }
//     }
//     handler.next(response);
//   }
// }, win);

hook({
  ontimeout(xhr, ev) {
    console.log('timeout', xhr, ev);
    return false;
  },
  onload(xhr, ev) {
    console.log('load', xhr, ev);
    return false;
  },
  open(args, xhr) {
    console.log('open', args, xhr);
    return false;
  },
  onloadstart(xhr, ev) {
    console.log('loadstart', xhr, ev);
    return false;
  },
  onloadend(xhr, ev) {
    console.log('loadend', xhr, ev);
    return false;
  },
  onerror(xhr, ev) {
    console.log('error', xhr, ev);
    return false;
  },
  onabort(xhr, ev) {
    console.log('abort', xhr, ev);
    return false;
  },
}, win);

// function handlePageLoad() {
//   init();
//   __pageLoaded = true;
//   console.log('page loaded');
//   flushPageLoadCallbacks();
// }

// if (__pageLoaded) {
//   handlePageLoad();
// } else {
//   win.addEventListener('load', handlePageLoad, { once: true, capture: true });
// }

