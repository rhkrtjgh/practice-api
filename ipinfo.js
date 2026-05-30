const IPINFO_TOKEN = "f549e27115e1c7";
const API_BASE = "https://api.ipinfo.io/lite";

function buildApiUrl(ip) {
  const params = new URLSearchParams({ token: IPINFO_TOKEN });
  return `${API_BASE}/${encodeURIComponent(ip)}?${params.toString()}`;
}

function buildResultRows(data) {
  const rows = [{ label: "IP", value: data.ip ?? "-" }];

  if (data.country) {
    rows.push({ label: "국가", value: data.country });
  }

  if (data.country_code) {
    rows.push({ label: "국가 코드", value: data.country_code });
  }

  if (data.asn) {
    rows.push({ label: "ASN", value: data.asn });
  }

  if (data.as_name) {
    rows.push({ label: "AS 이름", value: data.as_name });
  }

  if (data.as_domain) {
    rows.push({ label: "AS 도메인", value: data.as_domain });
  }

  if (data.continent) {
    rows.push({ label: "대륙", value: data.continent });
  }

  if (data.continent_code) {
    rows.push({ label: "대륙 코드", value: data.continent_code });
  }

  return rows;
}

async function fetchIpInfo(ip) {
  const response = await fetch(buildApiUrl(ip));

  if (response.status === 429) {
    throw new Error(
      "IPinfo API 요청 한도에 도달했습니다. 잠시 후 다시 시도해 주세요."
    );
  }

  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const errorBody = await response.json();
      message = errorBody.error?.message ?? errorBody.message ?? message;
    } catch {
      // ignore JSON parse errors
    }
    throw new Error(message);
  }

  const data = await response.json();
  return buildResultRows(data);
}

const ui = createSearchUI();
bindSearchForm(ui, fetchIpInfo);
