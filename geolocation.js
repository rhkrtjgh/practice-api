const API_BASE = "/api/geolocation";

const FIELD_LABELS = {
  query: "조회 IP",
  country: "국가",
  code: "행정구역 코드",
  r1: "시·도",
  r2: "시·군·구",
  r3: "읍·면·동",
  fullAddress: "주소",
  zipCode: "우편번호",
  lat: "위도",
  lng: "경도",
  long: "경도",
  x: "X 좌표",
  y: "Y 좌표",
  net: "통신사",
  isp: "ISP",
  mobile: "모바일",
  proxy: "프록시",
};

function buildApiUrl(ip) {
  const params = new URLSearchParams({ ip });
  return `${API_BASE}?${params.toString()}`;
}

function buildResultRows(data) {
  const geo = data?.return?.geoLocation ?? data?.geoLocation;
  if (!geo) {
    return [{ label: "응답", value: JSON.stringify(data, null, 2) }];
  }

  const rows = [];
  for (const [key, value] of Object.entries(geo)) {
    if (value === null || value === undefined || value === "") {
      continue;
    }
    rows.push({
      label: FIELD_LABELS[key] ?? key,
      value: String(value),
    });
  }

  return rows;
}

async function fetchGeolocation(ip) {
  const response = await fetch(buildApiUrl(ip));
  const data = await parseApiResponse(response);

  if (!response.ok) {
    throw new Error(data.error?.message ?? `HTTP ${response.status}`);
  }

  if (data.returnCode !== undefined && Number(data.returnCode) !== 0) {
    throw new Error(data.message ?? "조회에 실패했습니다.");
  }

  const status = data?.return?.status;
  if (status && Number(status) !== 200 && Number(status) !== 0) {
    throw new Error(
      data?.return?.message ?? data?.return?.errorMessage ?? "조회에 실패했습니다."
    );
  }

  return buildResultRows(data);
}

const ui = createSearchUI();
bindSearchForm(ui, fetchGeolocation);
