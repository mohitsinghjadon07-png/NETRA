import React, { useState } from "react";

type Device = {
  ip: string; hostname: string; mac: string; os: string; status: "Online";
};

const demoDevices: Device[] = Array.from({ length: 20 }, (_, i) => ({
  ip: `192.168.10.${101 + i}`,
  hostname: `LAB-PC-${String(i + 1).padStart(2, "0")}`,
  mac: `02:1A:2B:${(i + 16).toString(16).padStart(2, "0").toUpperCase()}:10:${(i + 40).toString(16).padStart(2, "0").toUpperCase()}`,
  os: i % 3 === 0 ? "Ubuntu / Linux (sample)" : "Windows (sample)",
  status: "Online"
}));

type Props = {
  apiBaseUrl?: string;
  onDevicesFound?: (devices: Device[]) => void;
};

export default function NmapScanner({ apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "", onDevicesFound }: Props) {
  const [target, setTarget] = useState("192.168.10.0/24");
  const [mode, setMode] = useState<"Demo" | "Live">("Demo");
  const [devices, setDevices] = useState<Device[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Ready. Choose Demo or Live mode.");
  const [error, setError] = useState("");

  async function scan() {
    const valid = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\/(?:3[0-2]|[12]?\d))?$/.test(target.trim());
    if (!valid) { setError("Enter a valid IPv4 address or CIDR subnet."); return; }
    setError(""); setBusy(true); setDevices([]);
    try {
      if (mode === "Demo") {
        await new Promise(resolve => setTimeout(resolve, 900));
        setDevices(demoDevices);
        onDevicesFound?.(demoDevices);
        setMessage("Demo scan complete. These are synthetic sample records, not live network discoveries.");
      } else {
        if (!apiBaseUrl) throw new Error("Live scanner is not configured. Set VITE_API_BASE_URL to your authorized local NETRA FastAPI service.");
        const response = await fetch(`${apiBaseUrl.replace(/\/$/, "")}/api/network/scan`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ target: target.trim() })
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.detail || "The scanner returned an error.");
        const hosts = Array.isArray(body.devices) ? body.devices : Array.isArray(body.hosts) ? body.hosts : [];
        const found: Device[] = hosts.map((h: any) => ({
          ip: h.ip || h.ip_address || "Unknown",
          hostname: h.hostname || h.name || "Unknown host",
          mac: h.mac || h.mac_address || "Not reported",
          os: h.os || "Not fingerprinted", status: "Online"
        }));
        setDevices(found); onDevicesFound?.(found);
        setMessage(`Live scan complete. ${found.length} host(s) returned by your backend.`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Scan failed.");
      setMessage("Scan did not complete.");
    } finally { setBusy(false); }
  }

  return <section className="netra-nmap card">
    <header className="netra-nmap-head">
      <div><span className="netra-nmap-eyebrow">AUTHORIZED NETWORK RECONNAISSANCE</span><h2>Nmap network discovery</h2>
      <p>Discover reachable hosts on a network you own or are authorized to assess.</p></div>
      <span className="netra-nmap-mode">{mode.toUpperCase()} MODE</span>
    </header>
    <div className="netra-nmap-controls">
      <label>Target network<input value={target} onChange={e => setTarget(e.target.value)} placeholder="192.168.1.0/24" /></label>
      <label>Scan source<select value={mode} onChange={e => {setMode(e.target.value as "Demo" | "Live");setDevices([]);setError("");}}>
        <option>Demo</option><option>Live</option></select></label>
      <button onClick={scan} disabled={busy}>{busy ? "Scanning…" : mode === "Demo" ? "Run demo scan" : "Run live Nmap scan"}</button>
    </div>
    <div className="netra-nmap-terminal"><div>● ● ● <b>NETRA / NMAP OUTPUT</b></div>
      <p>$ nmap -sn {target}</p><p>{message}</p>{error && <p className="netra-nmap-error">{error}</p>}
    </div>
    <p className="netra-nmap-note">Only scan networks for which you have explicit permission. Demo records are fictional. Live Nmap must run on a backend located inside, or with authorized reachability to, the target network. A GitHub Pages site cannot run Nmap on a visitor's device.</p>
    <div className="netra-nmap-table-wrap"><table><thead><tr><th>HOSTNAME</th><th>IP ADDRESS</th><th>MAC ADDRESS</th><th>OS</th><th>STATUS</th></tr></thead>
      <tbody>{devices.map((d,i)=><tr key={`${d.ip}-${i}`}><td>{d.hostname}</td><td>{d.ip}</td><td>{d.mac}</td><td>{d.os}</td><td><span className="netra-nmap-online">● Online</span></td></tr>)}</tbody></table>
      {!devices.length && <div className="netra-nmap-empty">No results yet. Run a demo scan to preview the workflow.</div>}
    </div>
  </section>;
}
