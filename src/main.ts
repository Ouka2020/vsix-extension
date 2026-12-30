const FilterType = {
  Fullname: 7,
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
  ShowLatestVersion: 512,
  ShowStatistics: 256,
  ShowExtensionInstallationTargets: 64,
  ShowVersionProperties: 16,
  ShowExtensionCategoryAndTags: 4,
  ShowVersionHistoryDetails: 2,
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

interface TableInfo {
  publisherName: string;
  extensionName: string;
}

type TableCache = TableInfo & { rows: VersionRow[] };

import { hook } from 'ajax-hook';
import { debounce } from 'es-toolkit'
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

.version-history-loading {
  text-align: center;
  margin: 12px 0;
}
`)

let __isSendRequest = false;
let __tableInfo: TableInfo | null = null;
let __rows: VersionRow[] = [];
let __currentPage = 1;
let __pagination: HTMLDivElement | null = null;
let __prevButton: HTMLButtonElement | null = null;
let __nextButton: HTMLButtonElement | null = null;
let __pageInfo: HTMLSpanElement | null = null;
let __filters: HTMLDivElement | null = null;
let __loading: HTMLDivElement | null = null;
let __platformSelect: HTMLSelectElement | null = null;
let __codeEngineSelect: HTMLSelectElement | null = null;
let __releaseSelect: HTMLSelectElement | null = null;
let __platformFilter = '';
let __codeEngineFilter = '';
let __releaseFilter = '';
const PAGE_SIZE = 10;
const FILTER_ALL = '';
const CODE_ENGINE_EMPTY = '__empty__';
const RELEASE_FILTER_RELEASE = 'release';
const RELEASE_FILTER_PRE = 'pre';
const STORAGE_KEY_ROWS = 'vsix-version-history-table-rows';
const STORAGE_KEY_PUBLISHER_NAME = 'vsix-version-history-table-publisher-name';
const STORAGE_KEY_EXTENSION_NAME = 'vsix-version-history-table-extension-name';
const win = unsafeWindow ?? window;

// function debounce<T extends (...args: any[]) => void>(fn: T, delay = 300) {
//   let timer: ReturnType<typeof setTimeout> | undefined;
//   return (...args: Parameters<T>) => {
//     clearTimeout(timer);
//     timer = setTimeout(() => fn(...args), delay);
//   };
// }

// function throttle<T extends (...args: any[]) => void>(fn: T, interval = 300) {
//   let last = 0;
//   return (...args: Parameters<T>) => {
//     const now = Date.now();
//     if (now - last >= interval) {
//       last = now;
//       fn(...args);
//     }
//   };
// }

function findTable() {
  return document.querySelector<HTMLTableElement>("table.version-history-table");
}

function ensureLoading() {
  const table = findTable();
  if (!table || __loading?.isConnected) {
    return;
  }
  const div = document.createElement('div');
  div.className = 'version-history-loading element-hide';
  div.innerText = 'Loading...';
  table.insertAdjacentElement('beforebegin', div);
  __loading = div;
}

function setTableLoading(show: boolean) {
  const table = findTable();
  if (!table) {
    return;
  }
  ensureLoading();
  __loading?.classList.toggle('element-hide', !show);
  table.classList.toggle('element-hide', show);
}

function isMonitorItem(args: string[]): boolean {
  return args[0] === 'POST' && args[1] === '/_apis/public/gallery/extensionquery';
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

function createTd() {
  const td = document.createElement("td");
  td.className = 'version-history-container-column';
  return td;
}

function createTdText(text: string) {
  const td_new = createTd();
  td_new.innerText = text;
  return td_new;
}

function createDownloadLink(url: string) {
  const a = document.createElement("a");
  a.href = url;
  a.innerText = 'Download';
  return a;
}

function createTdLink(text: string[], url: string) {
  const td_new = createTd();
  if (text.length > 0) {
    text.forEach((t, index) => {
      if (index > 0) {
        const span = document.createElement("span");
        span.innerText = ", ";
        td_new.appendChild(span);
      }
      td_new.appendChild(createDownloadLink(`${url}?targetPlatform=${t}`));
    });
  } else {
    td_new.appendChild(createDownloadLink(url));
  }
  return td_new;
}

function createTdLinkDropdown(platforms: string[], url: string) {
  const td_new = createTd();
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
    td_new.appendChild(createDownloadLink(url));
  }
  return td_new;
}

function addSelectOption(select: HTMLSelectElement, value: string, label: string) {
  const option = document.createElement('option');
  option.value = value;
  option.innerText = label;
  select.appendChild(option);
}

function createFilterControl(label: string, onChange: (value: string) => void) {
  const labelEl = document.createElement('label');
  labelEl.innerText = label;
  const select = document.createElement('select');
  select.addEventListener('change', () => {
    onChange(select.value);
    __currentPage = 1;
    renderPage();
  });
  labelEl.appendChild(select);
  return { label: labelEl, select };
}

function setSelectOptions(select: HTMLSelectElement, options: [string, string][]) {
  select.innerHTML = '';
  for (const [value, label] of options) {
    addSelectOption(select, value, label);
  }
}

function ensureFilters() {
  const table = findTable();
  if (!table || __filters?.isConnected) {
    return;
  }

  const container = document.createElement('div');
  container.className = 'version-history-filters';

  const platform = createFilterControl('Platform: ', value => {
    __platformFilter = value;
  });
  const engine = createFilterControl('Code Engine: ', value => {
    __codeEngineFilter = value;
  });
  const release = createFilterControl('Version Type: ', value => {
    __releaseFilter = value;
  });
  __platformSelect = platform.select;
  __codeEngineSelect = engine.select;
  __releaseSelect = release.select;

  container.append(platform.label, engine.label, release.label);
  table.insertAdjacentElement('beforebegin', container);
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

  const platforms = new Set<string>();
  const engines = new Set<string>();
  for (const row of __rows) {
    row.targetPlatforms.forEach(p => platforms.add(p));
    engines.add(row.codeEngine);
  }

  setSelectOptions(__platformSelect, [
    [FILTER_ALL, 'All'],
    ...Array.from(platforms).sort().map((p): [string, string] => [p, p]),
  ]);
  setSelectOptions(__codeEngineSelect, [
    [FILTER_ALL, 'All'],
    ...Array.from(engines).sort().reverse().map((engine): [string, string] => engine === ''
      ? [CODE_ENGINE_EMPTY, 'Not specified']
      : [engine, engine]),
  ]);
  setSelectOptions(__releaseSelect, [
    [FILTER_ALL, 'All'],
    [RELEASE_FILTER_RELEASE, 'Release'],
    [RELEASE_FILTER_PRE, 'Pre-release'],
  ]);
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
  const table = findTable();
  if (!table || __pagination?.isConnected) {
    return;
  }

  const container = document.createElement("div");
  container.className = 'version-history-pagination';

  __prevButton = document.createElement("button");
  __prevButton.type = 'button';
  __prevButton.innerText = 'Prev';
  __prevButton.addEventListener('click', () => {
    if (__currentPage > 1) {
      __currentPage--;
      renderPage();
    }
  });

  __pageInfo = document.createElement("span");

  __nextButton = document.createElement("button");
  __nextButton.type = 'button';
  __nextButton.innerText = 'Next';
  __nextButton.addEventListener('click', () => {
    if (__currentPage < getTotalPages()) {
      __currentPage++;
      renderPage();
    }
  });

  container.append(__prevButton, __pageInfo, __nextButton);
  table.insertAdjacentElement('afterend', container);
  __pagination = container;
}

function renderPage() {
  const table = findTable();
  if (!table) {
    return;
  }
  ensurePagination();

  const rows = getFilteredRows();
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  __currentPage = Math.min(Math.max(1, __currentPage), totalPages);

  const tbody = table.querySelector("tbody");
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
    const url = __tableInfo
      ? downloadUrl(__tableInfo.publisherName, __tableInfo.extensionName, r.version)
      : '';
    if (__platformFilter === FILTER_ALL) {
      tr_new.appendChild(createTdLinkDropdown(r.targetPlatforms, url));
    } else {
      const platforms = r.targetPlatforms.filter(p => p === __platformFilter);
      tr_new.appendChild(createTdLink(platforms, url));
    }
  }
  table.appendChild(tbody_new);

  if (__pageInfo) {
    __pageInfo.innerText = `${__currentPage} / ${totalPages}`;
  }
  if (__prevButton) {
    __prevButton.disabled = __currentPage <= 1;
  }
  if (__nextButton) {
    __nextButton.disabled = __currentPage >= totalPages;
  }
}

function saveTableData(extInfo: ExtensionInfo) {
  __tableInfo = {
    publisherName: extInfo.publisher.publisherName,
    extensionName: extInfo.extensionName,
  };
  __rows = reduceData(extInfo);
  try {
    sessionStorage.setItem(STORAGE_KEY_ROWS, JSON.stringify(__rows));
    sessionStorage.setItem(STORAGE_KEY_PUBLISHER_NAME, __tableInfo.publisherName);
    sessionStorage.setItem(STORAGE_KEY_EXTENSION_NAME, __tableInfo.extensionName);
  } catch (e) {
    console.warn('sessionStorage save failed', e);
  }
}

function loadTableData(): TableCache | null {
  try {
    const rawRows = sessionStorage.getItem(STORAGE_KEY_ROWS);
    const publisherName = sessionStorage.getItem(STORAGE_KEY_PUBLISHER_NAME);
    const extensionName = sessionStorage.getItem(STORAGE_KEY_EXTENSION_NAME);
    if (!rawRows || publisherName === null || extensionName === null) {
      return null;
    }
    const rows = JSON.parse(rawRows);
    if (!Array.isArray(rows)) {
      return null;
    }
    return { publisherName, extensionName, rows: rows as VersionRow[] };
  } catch {
    return null;
  }
}

function prepareTableHeader() {
  const table = findTable();
  if (!table) {
    return;
  }
  const th = table.querySelector<HTMLTableCellElement>("thead > tr > th:nth-child(2)");
  if (th) {
    th.innerText = 'Code Engine';
  }
  const tr = table.querySelector<HTMLTableRowElement>("thead > tr");
  if (tr && !tr.querySelector('th[data-column="download"]')) {
    const thTarget = document.createElement("th");
    thTarget.className = 'version-history-container-column';
    thTarget.dataset.column = 'download';
    tr.appendChild(thTarget);
  }
}

function refreshTable() {
  if (!findTable()) {
    return;
  }

  __currentPage = 1;
  prepareTableHeader();
  populateFilters();
  renderPage();
}


function applyCached(cached: TableCache) {
  __tableInfo = {
    publisherName: cached.publisherName,
    extensionName: cached.extensionName,
  };
  __rows = cached.rows;
}

function matchesCachedExtension(itemName: string | null, cached: TableCache) {
  if (!itemName) {
    return false;
  }
  return itemName.toLowerCase() === `${cached.publisherName}.${cached.extensionName}`.toLowerCase();
}

function loadCache(criteria: RequestData["filters"][number]["criteria"]): boolean {
  const cached = loadTableData();
  if (!cached) {
    return false;
  }
  const fullname = criteria.find(c => c.filterType === FilterType.Fullname);
  if (!fullname || fullname.value !== `${cached.publisherName}.${cached.extensionName}`) {
    return false;
  }
  applyCached(cached);
  return true;
}

function handleResponseText(text: string) {
  const data: ResponseData = JSON.parse(text);
  const extInfo = data.results[0].extensions[0];
  if (extInfo) {
    saveTableData(extInfo);
    refreshTable();
  }
  setTableLoading(false);
}

hook({
  onload(xhr) {
    if (xhr.needModify && typeof xhr.response === 'string') {
      handleResponseText(xhr.responseText);
    }
    return false;
  },
  open(args: string[], xhr) {
    if (isMonitorItem(args)) {
      xhr.needModify = true;
      __isSendRequest = true;
    }
    return false;
  },
  send(args: string[], xhr) {
    if (!xhr.needModify) {
      return false;
    }

    console.log('[send]', xhr);

    const body: RequestData = JSON.parse(args[0]);
    if (loadCache(body.filters[0].criteria)) {
      return true;
    }

    body.flags = Flag.ShowVersionHistory | Flag.ShowVersionProperties;
    setTableLoading(true);
    xhr.send(JSON.stringify(body));
    return true;
  },
}, win);

let __selectedTab = '';

function bootstrap() {
  const selectedTab = document.querySelector<HTMLButtonElement>("ul > button[aria-selected='true']")?.innerText;
  if (!selectedTab || __selectedTab === selectedTab) {
    return;
  }

  console.debug('tabDiv mutation');

  __selectedTab = selectedTab;
  if (selectedTab === 'Version History') {
    if (__rows.length === 0) {
      const itemName = new URLSearchParams(location.search).get('itemName');
      const cached = loadTableData();
      if (cached && matchesCachedExtension(itemName, cached)) {
        applyCached(cached);
      } else if (!__isSendRequest && itemName) {
        const xhr = new win.XMLHttpRequest();
        xhr.open('POST', '/_apis/public/gallery/extensionquery');
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.setRequestHeader('Accept', 'application/json;api-version=7.2-preview.1');
        const body: RequestData = {
          filters: [
            {
              criteria: [
                {
                  filterType: FilterType.Fullname,
                  value: itemName,
                },
              ],
              direction: 2,
              pageSize: 100,
              pageNumber: 1,
              sortBy: SortBy.Relevance,
              sortOrder: SortOrder.Desc,
            },
          ],
          flags: Flag.ShowVersionHistory | Flag.ShowVersionProperties,
        };
        // 赋值 onload 触发 ajax-hook 事件代理，由 hook.onload 统一处理响应
        xhr.onload = () => { };
        setTableLoading(true);
        xhr.send(JSON.stringify(body));
      }
    }

    if (__rows.length > 0) {
      refreshTable();
    }
  }
}

const readyDetector = setInterval(() => {
  const tabDiv = document.querySelector<HTMLDivElement>("div.ux-section-details-tabs");
  if (!tabDiv) {
    return;
  }

  console.debug('DOM ready');

  new MutationObserver(debounce(bootstrap, 300)).observe(tabDiv, { childList: true, subtree: true });

  // 默认选中的就是 Version History 时不会产生 mutation，需主动执行一次
  bootstrap();

  clearInterval(readyDetector);
}, 600);
