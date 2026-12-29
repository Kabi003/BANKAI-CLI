# BANKAI 2.0 — Matrix Dashboard

A Windows-first Matrix-themed developer terminal built with Node.js and ANSI terminal rendering.

## Requirements
- Windows 10/11
- Node.js 18 or newer (Node.js 20 LTS+ recommended)
- npm
- Windows Terminal recommended; classic CMD is supported

## Install
Open CMD in the extracted project directory:
```cmd
npm install
npm run check
npm start
```

If Matrix animation causes display issues in an older terminal:
```cmd
set BANKAI_NO_ANIMATION=1
npm start
```

## Commands
All BANKAI 1.0 commands are retained:
- `help`, `clear`, `banner`, `exit`
- `sys`, `monitor`, `battery`, `disks`, `net`, `ping <host>`, `ip`
- `gs`, `gl`, `npm <args>`, `docker <args>`, `code [path]`, `serve`
- `pwd`, `ls`, `cd <path>`, `find <name>`
- `timer <seconds>`, `note add <text>`, `note list`
- `theme <matrix|amber|ice>`, `ai <question>`

BANKAI 2.0 additions:
- `dashboard` — redraw the dashboard
- `watch` — live CPU/RAM/disk/network monitor; Ctrl+C returns
- `apps` — top processes by CPU (PowerShell)
- `processes` — Windows task list
- Tab — command completion

## Screenshots

### BANKAI Dashboard
![BANKAI Dashboard](assets/dashboard.png)

### Command Execution
![Command Execution](assets/commands.png)
![Command Execution](assets/sys.png)
![Command Execution](assets/monitor.png)
![Command Execution](assets/battery.png)
![Command Execution](assets/disks.png)
![Command Execution](assets/net.png)
![Command Execution](assets/ip.png)

### Themes available
![Themes](assets/theme.png)


## Launch from any CMD window
The included `bankai.cmd` launches BANKAI from its current installation folder.
1. Move the project to a permanent location, e.g. `C:\Tools\BANKAI`.
2. Add `C:\Tools\BANKAI` to your Windows user PATH.
3. Open a NEW CMD window and run `bankai`.

## AI (optional)
For the current CMD session:
```cmd
set OPENAI_API_KEY=your_api_key_here
set BANKAI_AI_MODEL=gpt-4o-mini
npm start
```
Do not put API keys in source files or commit them.

## Data
Persistent history, notes and theme settings are stored in `%USERPROFILE%\.bankai`.

## Notes on monitoring
CPU, RAM, filesystem and network readings depend on Windows permissions and hardware drivers. GPU utilization may not be exposed by every driver, so it is not presented as a guaranteed metric.

## Security
Unknown commands are passed to `cmd.exe` using the current Windows account. Review commands before running them. BANKAI does not elevate privileges.
