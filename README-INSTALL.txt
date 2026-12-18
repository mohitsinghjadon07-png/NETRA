NETRA UI upgrade pack

Included:
1. netra-dark-theme.css — dark slate overrides for the existing app.
2. NmapScanner.tsx — drop-in Nmap discovery page with Demo and Live modes.
3. nmap-scanner.css — styles for the scanner component.

Install:
- Copy the CSS files into src/styles/ (or your preferred styles folder).
- Import netra-dark-theme.css after your current global stylesheet in src/main.tsx:
  import './styles/netra-dark-theme.css';
- Import nmap-scanner.css in the page/component where you use NmapScanner.
- Copy NmapScanner.tsx into src/components/.
- Add a route/page for NmapScanner:
  import NmapScanner from './components/NmapScanner';
  Then render <NmapScanner /> in the page body.

Live API contract expected:
POST {VITE_API_BASE_URL}/api/network/scan
JSON body: {"target":"192.168.10.0/24"}
Expected JSON response:
{"devices":[{"ip":"192.168.10.101","hostname":"LAB-PC-01","mac":"00:11:22:33:44:55","os":"Windows"}]}

Demo mode works without a backend. Its device records are synthetic and are labelled as demo data.
Live mode requires a FastAPI + Nmap service running on a machine that can reach the authorized lab network. GitHub Pages is static hosting and cannot execute Nmap itself.

Important:
- Only scan networks for which you have explicit authorization.
- This pack does not change your existing 3D scene geometry. The current LabScene.tsx needs a separate scene-specific edit after checking the complete source file and its material setup.
