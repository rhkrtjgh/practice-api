const API_BASE = "https://apis.data.go.kr/B551505/whois/ip_address";
const SERVICE_KEY =
  "1c891a5cd6ee17891b7aa7c1394716e84e46bc46ee82df563fb644495aca9783";

function buildApiUrl(query) {
  const params = new URLSearchParams({
    serviceKey: SERVICE_KEY,
    query: query.trim(),
    answer: "json",
  });
  return `${API_BASE}?${params.toString()}`;
}

function getUserNetinfo(whois) {
  return whois?.korean?.user?.netinfo ?? null;
}

function buildResultRows(whois) {
  const netinfo = getUserNetinfo(whois);
  const rows = [{ label: "조회 IP", value: whois.query ?? "-" }];

  if (netinfo?.addr) {
    rows.push({ label: "주소", value: netinfo.addr });
  }

  if (netinfo?.orgName) {
    rows.push({ label: "기관명", value: netinfo.orgName });
  }

  if (netinfo?.zipCode) {
    rows.push({ label: "우편번호", value: netinfo.zipCode });
  }

  if (netinfo?.range) {
    rows.push({ label: "IP 대역", value: netinfo.range });
  }

  if (whois.registry) {
    rows.push({ label: "등록기관", value: whois.registry });
  }

  if (whois.countryCode) {
    rows.push({ label: "국가", value: whois.countryCode });
  }

  if (!netinfo?.addr) {
    rows.push({
      label: "안내",
      value: "user.netinfo.addr 정보가 없습니다.",
    });
  }

  return rows;
}

async function fetchWhois(query) {
  const response = await fetch(buildApiUrl(query));

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = await response.json();
  const result = data?.response?.result;
  const whois = data?.response?.whois;

  if (!result || result.result_code !== "10000") {
    const message =
      whois?.error?.error_msg ??
      result?.result_msg ??
      "조회에 실패했습니다.";
    throw new Error(message);
  }

  return buildResultRows(whois);
}

const ui = createSearchUI();
bindSearchForm(ui, fetchWhois);
