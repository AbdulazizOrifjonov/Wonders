import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { address, pass } from "../scripts/phone.ts";

const ip = (at: string, internal = false) => [{ address: at, family: "IPv4" as const, internal, netmask: "", mac: "", cidr: null }];
test("the phone gets the Wi-Fi address, never a virtual one", () => {
  assert.equal(address({ "vEthernet (WSL)": ip("172.20.0.1"), Ethernet: ip("192.168.1.5"), "Wi-Fi": ip("10.0.0.7") }), "10.0.0.7");
  assert.equal(address({ "VMware Network Adapter": ip("192.168.8.1"), Ethernet: ip("192.168.1.5") }), "192.168.1.5");
  assert.equal(address({ "Wi-Fi": ip("169.254.3.4"), Loopback: ip("127.0.0.1", true) }), undefined);
});
const open = (handler: http.RequestListener) => new Promise<http.Server>((done) => { const s = http.createServer(handler).listen(0, "127.0.0.1", () => done(s)); });
const port = (s: http.Server) => (s.address() as AddressInfo).port;
test("a request keeps its host and body, and an invented address of the visitor is replaced", async () => {
  const site = await open((req, res) => { let body = ""; req.on("data", (x) => (body += x)).on("end", () => { res.writeHead(201, { "x-site": "wonders" }); res.end(JSON.stringify({ host: req.headers.host, from: req.headers["x-forwarded-for"], proto: req.headers["x-forwarded-proto"], url: req.url, body })); }); });
  const door = await open(pass(port(site), "https"));
  const got = await fetch(`http://127.0.0.1:${port(door)}/api/tutor?x=1`, { method: "POST", body: "salom", headers: { "x-forwarded-for": "1.2.3.4" } });
  assert.equal(got.status, 201); assert.equal(got.headers.get("x-site"), "wonders");
  assert.deepEqual(await got.json(), { host: `127.0.0.1:${port(door)}`, from: "127.0.0.1", proto: "https", url: "/api/tutor?x=1", body: "salom" });
  site.closeAllConnections(); await new Promise((done) => site.close(done));
  const down = await fetch(`http://127.0.0.1:${port(door)}/`); assert.equal(down.status, 502); assert.match(await down.text(), /Wonders\.cmd/);
  door.closeAllConnections(); door.close();
});
