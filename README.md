<p align="center">
  <a href="https://raveneibu.github.io/#project-choco-editor">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/banner-dark.png">
      <source media="(prefers-color-scheme: light)" srcset=".github/banner-light.png">
      <img src=".github/banner-dark.png" width="100%" alt="Choco Editor: unofficial Web MIDI browser editor for the M-VAVE Chocolate footswitch">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://raveneibu.github.io/"><img src="https://img.shields.io/badge/SIG--01-Audio_%26_MIDI-50FF60?style=flat-square&labelColor=0A0604" alt="SIG-01"></a>
  <img src="https://img.shields.io/badge/platform-Web_Browser-3B2318?style=flat-square&labelColor=0A0604" alt="Platform">
  <img src="https://img.shields.io/badge/stack-HTML_%C2%B7_Web_MIDI-3B2318?style=flat-square&labelColor=0A0604" alt="Stack">
  <img src="https://img.shields.io/github/license/RavenEibu/choco-editor?style=flat-square&labelColor=0A0604&color=3B2318" alt="License">
  <a href="https://raveneibu.github.io/choco-editor/"><img src="https://img.shields.io/badge/live-open_web_app-50FF60?style=flat-square&labelColor=0A0604" alt="Live Web App"></a>
</p>

# Choco Editor

An unofficial, free web page to change what the footswitches of the **M-VAVE Chocolate** MIDI pedal do.
No installation, no account, no server: everything runs in your browser and nothing is sent over the internet.

> **Unofficial.** Not made by, affiliated with or endorsed by M-VAVE. Use it at your own risk. See the
> [license](LICENSE) (GPL-3.0-or-later): the software is provided as is, without any warranty.

## How to use it

1. Open the page (the hosted link, or `index.html` served locally, see below) in **Chrome, Edge or Firefox on a computer**.
   Safari and phones/tablets do not support what this page needs (Web MIDI with SysEx).
2. Plug the pedal into the computer with a USB cable and switch it on. Close the Chocolate phone app (CubeSuite) if it is open.
3. Press **Allow access** and accept the permission requests from the browser (it asks twice: that is normal).
4. Press **Read the pedal**. The page reads it twice and compares both readings.
5. Pick a mode, then choose what each button does. The **effect picker** under every button fills in the MIDI numbers for
   popular devices (Line 6 Helix / HX, Neural DSP Quad Cortex, HeadRush Prime).
6. Press **Review changes**, then **Save to the pedal**. The page waits two seconds, reads the pedal again and only says
   “Saved and checked” if the pedal holds exactly what you chose.

The **Help** tab inside the page explains every term in plain language.

## What it can do

- Read and show the full configuration of the pedal.
- Choose the pedal mode (12 modes known), with the 7-segment display of the replica or the list.
- Edit **Advanced custom mode**: up to 16 MIDI messages (CC or PC, any channel) per button, with press/release or short/long behavior.
- Edit **Custom keyboard mode** (one computer key per button) and **Custom control** (one CC per button, expression pedal CC and channel).
- Save named **presets**, import/export them as small text (TOML) files, and switch between them.
- Automatic **backups** before every write (kept in the browser, last 20), restore any of them, or open a `.bin` backup file.
- Live monitor of the MIDI messages the pedal sends, and a write test.

## Safety

- Reading never changes the pedal. Nothing is written until you press **Save to the pedal**.
- Only the values you changed are written, only in memory areas that are understood. A software gate refuses any write that was not previewed and approved.
- A backup is stored before each write and the result is verified by reading the pedal again.
- This page does **not** update the pedal’s firmware.

Tested with the M-VAVE Chocolate (USB `4353:4b4d`, shows up as “SINCO”), firmware 031. The Chocolate Plus is recognized by the
code, but was not tested on real hardware.

## Running it yourself

It is a single file: `index.html`. Web MIDI needs a secure context, so open it from `https://` or `http://localhost`,
not by double-clicking it (some browsers refuse MIDI access from `file://`). To serve it locally:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

then open <http://localhost:8765/index.html>.

### Hosting on GitHub Pages

Push this folder to a GitHub repository, then in *Settings → Pages* choose the branch and the root folder. GitHub gives you an
`https://` address that works for everybody, with no installation.

## Tests

```bash
node tests/simulator.js
```

Runs the page’s core code (protocol, safety gate, write/verify logic) against a simulated pedal. It needs Node.js only.
The core was also compared, byte for byte, with the reference command-line tool (`chocolate-cli`) it is based on.

## Protocol notes

See [PROTOCOL.md](PROTOCOL.md) for the SysEx messages and the memory map, and for what is still unknown.

## Credits

Based on the reverse-engineering work and code of `chocolate-cli` (GPL-3.0). Written with the help of AI (Claude, by Anthropic).
MIDI values in the effect picker come from the public manuals of each maker (linked in the page): check your own device’s manual,
because they can change with firmware updates.

---

<p align="center">
  <a href="https://ko-fi.com/raveneibu"><img src="https://img.shields.io/badge/Ko--fi-Support_in_USD-FF9830?style=for-the-badge&logo=ko-fi&logoColor=FFF0DD&labelColor=0A0604" alt="Support on Ko-fi (USD)"></a>
  &nbsp;
  <a href="https://cafecito.app/raveneibu"><img src="https://img.shields.io/badge/Cafecito-Argentina_(ARS)-50FF60?style=for-the-badge&logo=buymeacoffee&logoColor=FFF0DD&labelColor=0A0604" alt="Apoyar en Cafecito (ARS)"></a>
</p>

<p align="center">
  Built by <strong>Agustín Arce Martínez</strong> (<code>@RavenEibu</code>) &nbsp;·&nbsp; <a href="https://raveneibu.github.io/"><strong>Portfolio &amp; CV</strong></a>
</p>
