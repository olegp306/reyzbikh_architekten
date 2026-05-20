export type PriceTableQuery = {
  year?: number;
  bgfM2?: number;
};

type ApiPriceRow = {
  id: string;
  year: number;
  bgfFrom: number;
  bgfTo: number;
  wohnflaecheApprox: string;
  lp13NetEur: number;
  lp4NetEur: number;
  totalNetEur: number;
  vat19Eur: number;
  totalGrossEur: number;
};

type ApiPriceTableResponse = {
  items: ApiPriceRow[];
  meta?: {
    total: number;
    limit: number;
    offset: number;
  };
};

export type PriceTableRow = {
  id: string;
  bgfRange: string;
  wohnflaecheApprox: string;
  lp13Net: string;
  lp4Net: string;
  totalNet: string;
  totalGross: string;
};

export type PriceTableViewModel = {
  rows: PriceTableRow[];
  total: number;
  minNet: string;
  maxGross: string;
};

function formatEur(value: number | undefined): string {
  if (value === undefined) {
    return "-";
  }

  return `${new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 }).format(value)} EUR`;
}

function createPriceTablePath(query: PriceTableQuery = {}): string {
  const params = new URLSearchParams();

  if (query.year !== undefined) {
    params.set("year", String(query.year));
  }

  if (query.bgfM2 !== undefined) {
    params.set("bgfM2", String(query.bgfM2));
  }

  const queryString = params.toString();
  return queryString ? `/api/price-table?${queryString}` : "/api/price-table";
}

export function createPriceTableViewModelFromApi(response: ApiPriceTableResponse): PriceTableViewModel {
  const rows = response.items.map((priceRow) => ({
    id: priceRow.id,
    bgfRange: `${priceRow.bgfFrom}-${priceRow.bgfTo} m2`,
    wohnflaecheApprox: `${priceRow.wohnflaecheApprox} m2`,
    lp13Net: formatEur(priceRow.lp13NetEur),
    lp4Net: formatEur(priceRow.lp4NetEur),
    totalNet: formatEur(priceRow.totalNetEur),
    totalGross: formatEur(priceRow.totalGrossEur)
  }));
  const netValues = response.items.map((priceRow) => priceRow.totalNetEur);
  const grossValues = response.items.map((priceRow) => priceRow.totalGrossEur);

  return {
    rows,
    total: response.meta?.total ?? response.items.length,
    minNet: netValues.length > 0 ? formatEur(Math.min(...netValues)) : "-",
    maxGross: grossValues.length > 0 ? formatEur(Math.max(...grossValues)) : "-"
  };
}

export async function loadPriceTableViewModel(query?: PriceTableQuery): Promise<PriceTableViewModel> {
  const response = await fetch(createPriceTablePath(query));

  if (!response.ok) {
    throw new Error(`CRM API request failed: ${response.status} ${response.statusText}`);
  }

  return createPriceTableViewModelFromApi((await response.json()) as ApiPriceTableResponse);
}
