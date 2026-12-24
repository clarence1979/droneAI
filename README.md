# Tello Drone Simulator

Free to use, with no login: **[drone.teachingtools.dev](https://drone.teachingtools.dev/)**

> The live app now runs from [`ACCE-Free/drone-simulator`](https://github.com/clarence1979/ACCE-Free/tree/main/drone-simulator). Make changes there: changes in this repo do not go live.

---

# Tello AI Drone Simulator

A DJI Tello flight simulator with voice control and natural-language command
parsing, built as a single self-contained HTML file. Three.js, the GLTF loader,
all icons, styles and logic are inlined. No build step, no package manager, no
accounts.

---

## Two ways to run it

Both work. Which one you want depends on whether the machine has internet.

### 1. Hosted (GitHub Pages) — easiest for students

Push this repo, enable Pages, and share the URL:

```
https://<your-username>.github.io/<repo-name>/
```

Pages serves over `https://`, which is a trusted origin, so Chrome will show
the microphone prompt and voice commands work immediately. Students click a
link. Nothing to install.

**Setup, once:** repo **Settings → Pages → Source: GitHub Actions**. The
included workflow (`.github/workflows/deploy.yml`) publishes on every push to
`main`. First deploy takes about a minute.

### 2. Local server — for offline or isolated networks

Do **not** double-click `index.html`. Chrome refuses microphone access to
`file://` pages because an opaque origin has nothing to attach the permission
to; you will get a misleading "check your internet connection" error. The app
now detects this and tells you so directly.

In the folder containing `index.html`:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>. `localhost` counts as a trusted origin, so
the mic prompt appears normally.

On Windows, `START-SIMULATOR.bat` does this for you in one double-click.

For a Raspberry Pi that should always serve it, a systemd unit is more reliable
than remembering to launch anything:

```ini
# /etc/systemd/system/dronesim.service
[Unit]
Description=Tello Drone Simulator
After=network.target

[Service]
WorkingDirectory=/opt/dronesim
ExecStart=/usr/bin/python3 -m http.server 8000
Restart=always
User=pi

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now dronesim
```

---

## Voice recognition: check the dot

Under the **Start Listening** button there is a status indicator. It matters,
because Chrome has two completely different speech backends:

| Dot | Meaning |
|---|---|
| 🟢 Green | On-device recognition. Audio never leaves the machine. **Works with no internet.** |
| ⚪ Grey | Cloud recognition. Chrome streams your audio to Google. **Needs internet.** |
| 🟠 Orange | Blocked, or a language pack is still downloading. Read the message. |

Chrome 139+ supports on-device recognition via SODA. The app probes for it on
startup and installs the `en-US` pack automatically if the browser offers it
(that one-time download needs internet; everything after is local).

**If the dot is grey on an isolated network, voice will not work.** Check
`chrome://components` for "SODA en-US Models" on that machine. Two known
gotchas:

- On-device support was disabled by a regression until Chrome `142.0.7403.0`.
- Chromium forks such as Brave expose the API surface while the backing engine
  is compiled out, so feature detection passes but no install ever completes.

Firefox does not enable `SpeechRecognition` by default. Use Chrome or Edge.

---

## What reaches the network

Almost nothing, by design. The exceptions are all opt-in:

| Feature | Network | Notes |
|---|---|---|
| Simulator, physics, 3D scenes | None | Fully inlined |
| Voice — on-device | None | After the one-time SODA pack install |
| Voice — cloud fallback | Google | Chrome's default backend |
| AI: Ollama | `localhost:11434` | Local machine only |
| AI: OpenAI / Anthropic / Gemini | Yes | Needs an API key |
| AI: WebLLM | Yes, first load | Runtime pulled from `esm.run`, then model weights cached |

WebLLM is the only external import in the file (`index.html`, in
`ensureWebLLM()`). It cannot be inlined — the runtime and weights are
gigabytes. It fails with a clear message on an offline network rather than
hanging.

---

## Offline support (service worker)

`sw.js` caches the simulator on first visit. After that the page works with the
network disconnected — reload, close the tab, come back tomorrow, it still runs.

Feedback is deliberately visible, because "did this actually cache?" is the
question you need answered before isolating a machine:

| Toast | Meaning |
|---|---|
| 🟢 "Saved for offline use" | Cached. Safe to disconnect this device. |
| 🟠 "A newer version is ready" | New deploy downloaded. Reload when convenient — it will not interrupt you mid-flight. |
| 🟠 "Offline and not cached" | This device never completed a first load. It needs internet once. |

### ⚠️ Bump the version on every deploy

At the top of `sw.js`:

```js
const VERSION = 'v1';   // -> 'v2', 'v3', ...
```

If you edit `index.html` and don't bump this, devices that already cached the
old build keep serving it and your changes will look like they never shipped.
This is the single most common way service workers waste an afternoon.

Service workers require a trusted origin, so this works on GitHub Pages and on
`http://localhost`, and is skipped automatically on `file://`.

AI provider calls (OpenAI, Anthropic, Gemini, Ollama, WebLLM) are never cached —
they always go to the network.

---

## Repo notes

- `.nojekyll` stops GitHub Pages running Jekyll over the file.
- `.gitattributes` marks `index.html` as `-diff`, because textual diffs on a
  3.3 MB single-file bundle are unreadable. Drop that flag if you'd rather see
  them.
- 3.3 MB is comfortably under GitHub's 50 MB warning and 100 MB hard limit. No
  Git LFS needed.
- `sw.js` is intentionally *not* inlined. A service worker has to be a separate
  file at a real URL — the browser fetches it by path to establish its scope, so
  there is no way to embed it in the HTML. It is the one unavoidable second file.
