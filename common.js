const SAVED_IP_KEY = "whois-saved-ip";

const IP_EXAMPLES = [
  { ip: "125.182.30.238", label: "전주" },
  { ip: "122.202.221.50", label: "제주도" },
  { ip: "106.101.196.157", label: "서울" },
  { ip: "61.255.255.27", label: "통영" },
  { ip: "110.93.150.165", label: "서울" },
  { ip: "223.39.241.215", label: "서울" },
];

function createSearchUI() {
  const ui = {
    form: document.getElementById("searchForm"),
    ipInput: document.getElementById("ipInput"),
    copyBtn: document.getElementById("copyIpBtn"),
    fetchBtn: document.getElementById("fetchBtn"),
    statusEl: document.getElementById("status"),
    resultBlock: document.getElementById("resultBlock"),
  };

  setupIpInput(ui);
  setupIpExamples(ui);
  return ui;
}

function getSavedIp() {
  return localStorage.getItem(SAVED_IP_KEY) ?? "";
}

function saveIp(ip) {
  localStorage.setItem(SAVED_IP_KEY, ip.trim());
}

function setupIpInput(ui) {
  const savedIp = getSavedIp();
  if (savedIp) {
    ui.ipInput.value = savedIp;
  }

  ui.copyBtn.addEventListener("click", async () => {
    const ip = ui.ipInput.value.trim();
    if (!ip) {
      setStatus(ui.statusEl, "저장할 IP를 입력해 주세요.", "is-error");
      ui.ipInput.focus();
      return;
    }

    saveIp(ip);

    try {
      await navigator.clipboard.writeText(ip);
      setStatus(
        ui.statusEl,
        "IP를 저장했습니다. 다른 메뉴에서도 자동으로 입력됩니다."
      );
    } catch {
      setStatus(
        ui.statusEl,
        "IP를 저장했습니다. 다른 메뉴에서도 자동으로 입력됩니다."
      );
    }
  });
}

function setupIpExamples(ui) {
  const container = document.getElementById("ipExamples");
  if (!container) {
    return;
  }

  container.innerHTML = `
    <p class="ip-examples__title">예시 IP (클릭하면 입력)</p>
    <ul class="ip-examples__list">
      ${IP_EXAMPLES.map(
        ({ ip, label }) => `
          <li>
            <button type="button" class="ip-example-btn" data-ip="${ip}">
              <span class="ip-example-btn__ip">${ip}</span>
              <span class="ip-example-btn__label">${label}</span>
            </button>
          </li>
        `
      ).join("")}
    </ul>
  `;

  container.addEventListener("click", (event) => {
    const button = event.target.closest("[data-ip]");
    if (!button) {
      return;
    }

    ui.ipInput.value = button.dataset.ip;
    ui.ipInput.focus();
    setStatus(ui.statusEl, `${button.dataset.ip} 가 입력창에 붙여넣기 되었습니다.`);
  });
}

function setStatus(statusEl, message, type = "") {
  statusEl.textContent = message;
  statusEl.className = "status";
  if (type) {
    statusEl.classList.add(type);
  }
}

function hideResult(resultBlock) {
  resultBlock.classList.add("hidden");
  resultBlock.innerHTML = "";
}

function renderResult(resultBlock, rows) {
  resultBlock.innerHTML = rows
    .map(
      ({ label, value }) => `
        <div>
          <dt>${label}</dt>
          <dd>${value}</dd>
        </div>
      `
    )
    .join("");
  resultBlock.classList.remove("hidden");
}

async function parseApiResponse(response) {
  const text = await response.text();

  try {
    return JSON.parse(text);
  } catch {
    if (response.status === 404) {
      throw new Error(
        "API 경로를 찾을 수 없습니다. 터미널에서 npm run dev 로 서버를 다시 실행해 주세요."
      );
    }

    throw new Error(text || `HTTP ${response.status}`);
  }
}

function bindSearchForm(ui, onSearch) {
  ui.form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const query = ui.ipInput.value.trim();
    if (!query) {
      setStatus(ui.statusEl, "IP 주소를 입력해 주세요.", "is-error");
      ui.ipInput.focus();
      return;
    }

    hideResult(ui.resultBlock);
    setStatus(ui.statusEl, "조회 중…", "is-loading");
    ui.fetchBtn.disabled = true;

    try {
      const rows = await onSearch(query);
      renderResult(ui.resultBlock, rows);
      setStatus(ui.statusEl, "조회가 완료되었습니다.");
    } catch (error) {
      setStatus(
        ui.statusEl,
        error.message || "조회 중 오류가 발생했습니다.",
        "is-error"
      );
    } finally {
      ui.fetchBtn.disabled = false;
    }
  });
}
