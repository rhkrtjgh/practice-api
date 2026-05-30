const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = 5173;
const ROOT = __dirname;
const IP2LOCATION_KEY = "9BEBCFB88A7B8A2958BD02238F744778";

let NCP_ACCESS_KEY = process.env.NCP_ACCESS_KEY ?? "";
let NCP_SECRET_KEY = process.env.NCP_SECRET_KEY ?? "";

try {
  const localConfig = require("./ncp.config.local.js");
  NCP_ACCESS_KEY = localConfig.accessKey ?? NCP_ACCESS_KEY;
  NCP_SECRET_KEY = localConfig.secretKey ?? NCP_SECRET_KEY;
} catch {
  // optional local config
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
};

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
  });
  res.end(JSON.stringify(data));
}

function makeNcpSignature(method, urlPathWithQuery, timestamp, accessKey, secretKey) {
  const message = `${method} ${urlPathWithQuery}\n${timestamp}\n${accessKey}`;
  return crypto.createHmac("sha256", secretKey).update(message).digest("base64");
}

function proxyHttpsRequest(options, res) {
  const request = https.request(options, (apiRes) => {
    let body = "";
    apiRes.on("data", (chunk) => {
      body += chunk;
    });
    apiRes.on("end", () => {
      res.writeHead(apiRes.statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
      });
      res.end(body);
    });
  });

  request.on("error", (error) => {
    sendJson(res, 502, { error: { message: error.message } });
  });

  request.end();
}

function proxyIp2Location(ip, res) {
  const params = new URLSearchParams({
    key: IP2LOCATION_KEY,
    ip,
    format: "json",
  });
  const url = `https://api.ip2location.io/?${params.toString()}`;

  https
    .get(url, (apiRes) => {
      let body = "";
      apiRes.on("data", (chunk) => {
        body += chunk;
      });
      apiRes.on("end", () => {
        res.writeHead(apiRes.statusCode, {
          "Content-Type": "application/json; charset=utf-8",
          "Access-Control-Allow-Origin": "*",
        });
        res.end(body);
      });
    })
    .on("error", (error) => {
      sendJson(res, 502, { error: { message: error.message } });
    });
}

function proxyGeoLocation(ip, res) {
  if (!NCP_ACCESS_KEY || !NCP_SECRET_KEY) {
    sendJson(res, 500, {
      error: {
        message:
          "NCP API 키가 없습니다. ncp.config.local.js 파일을 만들거나 환경 변수(NCP_ACCESS_KEY, NCP_SECRET_KEY)를 설정해 주세요.",
      },
    });
    return;
  }

  const query = new URLSearchParams({
    ip,
    ext: "t",
    enc: "utf8",
    responseFormatType: "json",
  });
  const urlPath = `/geolocation/v2/geoLocation?${query.toString()}`;
  const timestamp = Date.now().toString();
  const signature = makeNcpSignature(
    "GET",
    urlPath,
    timestamp,
    NCP_ACCESS_KEY,
    NCP_SECRET_KEY
  );

  proxyHttpsRequest(
    {
      hostname: "geolocation.apigw.ntruss.com",
      path: urlPath,
      method: "GET",
      headers: {
        "x-ncp-apigw-timestamp": timestamp,
        "x-ncp-iam-access-key": NCP_ACCESS_KEY,
        "x-ncp-apigw-signature-v2": signature,
      },
    },
    res
  );
}

function serveStatic(filePath, res) {
  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }

    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] ?? "text/plain" });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const requestUrl = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    res.end();
    return;
  }

  if (requestUrl.pathname === "/api/ip2location" && req.method === "GET") {
    const ip = requestUrl.searchParams.get("ip")?.trim();
    if (!ip) {
      sendJson(res, 400, { error: { message: "ip 파라미터가 필요합니다." } });
      return;
    }
    proxyIp2Location(ip, res);
    return;
  }

  if (requestUrl.pathname === "/api/geolocation" && req.method === "GET") {
    const ip = requestUrl.searchParams.get("ip")?.trim();
    if (!ip) {
      sendJson(res, 400, { error: { message: "ip 파라미터가 필요합니다." } });
      return;
    }
    proxyGeoLocation(ip, res);
    return;
  }

  if (requestUrl.pathname.startsWith("/api/") && req.method === "GET") {
    sendJson(res, 404, {
      error: {
        message: `API 경로를 찾을 수 없습니다: ${requestUrl.pathname}`,
      },
    });
    return;
  }

  let filePath = path.join(
    ROOT,
    requestUrl.pathname === "/" ? "index.html" : requestUrl.pathname
  );

  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "index.html");
  }

  serveStatic(filePath, res);
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
