# Real-device test checklist (for the maintainer)

Everything in CI and `verify.py` runs in headless Chromium with software
rendering. That proves the code is correct; it does NOT prove a real phone
GPU, touch, tilt, speakers or battery behave. Run this on a real phone
before claiming "works on mobile" anywhere. Takes ~10 minutes.

## Setup

1. Deploy any demo (or run `npm run build && npx vite preview --host` and
   open the LAN URL on the phone). Use the production build, not dev.
2. Note phone model, OS version, browser + version. Test in the phone's
   default browser first (Safari on iPhone, Chrome on Android).

## Checks — report pass/fail + one line each

- [ ] **Loader**: curtain lifts within ~3 s on Wi-Fi; content readable
      immediately after. No stuck percentage.
- [ ] **Scroll story**: swipe through all chapters. Object visibly changes
      pose each chapter; text never hidden behind the object.
- [ ] **Smoothness**: scroll feels fluid, no visible stutter or jank.
      If the browser has an FPS meter (Chrome: chrome://flags or DevTools
      remote), note the number; otherwise say smooth / slight stutter / bad.
- [ ] **Touch**: drag on the hero — object reacts; page still scrolls
      normally (no scroll trap).
- [ ] **Tilt**: tap the tilt toggle, allow motion permission if asked,
      tilt the phone — object/light shifts. Note if permission was denied
      or never asked (iOS asks; Android usually does not).
- [ ] **Sound**: tap sound on — pad audible, not harsh; scroll a chapter —
      whoosh; tap off — silence. Note speaker quality honestly.
- [ ] **Heat/battery**: leave the hero open 3 minutes. Phone warm?
      Battery drop %? Any auto-dim?
- [ ] **Rotate**: landscape and back — layout adapts, no overflow,
      no stretched canvas.
- [ ] **Reduced motion**: enable OS reduce-motion, reload — content shows
      without the loader/intro animation.
- [ ] **Form**: submit the contact form (endpoint or mailto) — message
      actually arrives.
- [ ] **Slow network**: throttle to 4G (or real mobile data) — poster/
      loader behaviour acceptable, no blank white page.

## Report back in this shape

```
Device: <model, OS, browser>
Demo/URL tested: <...>
Loader: pass/fail — <note>
Scroll/FPS: <smooth|stutter|bad, fps if known>
Touch: ...  Tilt: ...  Sound: ...
Heat after 3 min: <cool|warm|hot, battery -x%>
Rotate / reduced motion / form / 4G: ...
Screenshots: hero + one chapter (attach)
```

Any fail becomes a GitHub issue with the device line as the title prefix.
