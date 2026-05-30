const API_BASE = "/api/ip2location";

function buildApiUrl(ip) {
  const params = new URLSearchParams({ ip });
  return `${API_BASE}?${params.toString()}`;
}

function buildResultRows(data) {
  const rows = [{ label: "IP", value: data.ip ?? "-" }];

  if (data.country_name) {
    rows.push({ label: "국가", value: data.country_name });
  }

  if (data.country_code) {
    rows.push({ label: "국가 코드", value: data.country_code });
  }

  if (data.region_name) {
    rows.push({ label: "지역", value: data.region_name });
  }

  if (data.city_name) {
    rows.push({ label: "도시", value: data.city_name });
  }

  if (data.zip_code) {
    rows.push({ label: "우편번호", value: data.zip_code });
  }

  if (data.latitude != null && data.longitude != null) {
    rows.push({
      label: "좌표",
      value: `${data.latitude}, ${data.longitude}`,
    });
  }

  if (data.time_zone) {
    rows.push({ label: "시간대", value: data.time_zone });
  }

  if (data.asn) {
    rows.push({ label: "ASN", value: data.asn });
  }

  if (data.as) {
    rows.push({ label: "AS 이름", value: data.as });
  }

  if (typeof data.is_proxy === "boolean") {
    rows.push({ label: "프록시", value: data.is_proxy ? "예" : "아니오" });
  }

  return rows;
}

async function fetchIp2Location(ip) {
  const response = await fetch(buildApiUrl(ip));
  const data = await parseApiResponse(response);

  if (response.status === 429) {
    throw new Error(
      "일일 조회 한도(1,000회)에 도달했습니다. 내일 다시 시도하거나 API 키를 등록해 주세요."
    );
  }

  if (!response.ok) {
    throw new Error(data.error?.message ?? `HTTP ${response.status}`);
  }

  if (data.error) {
    throw new Error(
      data.error.error_message ?? data.error.message ?? "조회에 실패했습니다."
    );
  }

  return buildResultRows(data);
}

const ui = createSearchUI();
bindSearchForm(ui, fetchIp2Location);
