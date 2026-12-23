# Speech checking on each kind of device

Two pages listen: “Check my chanting” in Practise (`app/chant-check`), for every reader, and the trial page `#/speech-test`, which is not linked and also measures speed. This file says how the listening model is set up on each device, and what is known and not known. The rules are in `app/coach/fit.ts`, `app/coach/speed.ts` and `app/chant-check/ear.svelte.ts`.

## What the model needs

- A download of about 200 MB, once: 187 MB for the model and 15 MB for the software that runs it.
- Close to 1 GB of memory while it runs. This comes from a stand-in file of the same size, not from the real model.
- The processor. The graphics chip is not used, because ONNX Runtime Web has no graphics version of this model's 8-bit arithmetic.

## The rule for each device

| Device | Setup |
|---|---|
| Windows, Mac, Linux or ChromeOS with Chrome or Edge | Times 1, 2, 4, 6, 8 and 12 threads, up to the number of cores, and keeps the fastest |
| The same with Safari or Firefox | The same, with stricter page headers that apply only to the speech page. If they do not take effect, one thread |
| Android phone or tablet, 8 GB of memory or more | Times the threads, as on a computer |
| Any device whose browser reports 4 GB | A warning, then one thread. The model is loaded only once, to spare memory |
| Any device whose browser reports 2 GB or less | "Not on this device" |
| Android with a browser that does not report memory, such as Firefox | A warning, then one thread |
| iPhone and iPad | A warning, then one thread, loaded only once |
| A device the app does not recognise | The same as an iPhone. Settings lets the reader say what it is |

If the device shuts the page down while the model starts, the page says "Not on this device" at the next visit and offers another try.

## In Practise

- The table above is for the trial page. “Check my chanting” follows the same limits of memory, but does not time the threads. It uses 4 from 8 cores, 2 from 3 cores, else 1, and falls back to 1 if several fail. If the trial page has timed this device, that result is used.
- Safari and Firefox use one thread there, because their stricter headers would break signing in.
- On a device with 2 GB or less, or a browser that cannot record, Practise does not mention listening.
- If the device closed the page while the model started, the page says so, and offers to try again or to practise without it.
- The model is let go a minute after the reader leaves the page, to give the memory back.

## Measured

Time to work through 8 seconds of sound, about one chanted half verse, with the real model in Chromium.

| Machine | 1 thread | 2 | 4 | Date |
|---|---|---|---|---|
| GitHub Linux machine, 4 cores | 1.69 s | 0.87 s | 0.81 s | 2026-12-22 |
| GitHub Windows machine, 4 cores | 2.37 s | 1.19 s | 1.22 s | 2026-12-22 |
| GitHub Mac with an Apple chip, 3 cores | 3.18 s | 1.63 s | not tried | 2026-12-22 |

The model also heard a public 4-second recording word for word on all three. GitHub's machines are rented servers, so these times say little about a laptop and nothing about a phone.

## Not measured

No real phone, tablet or home computer has run this yet. The memory limits above are judgement, not test results. Tests in this order would settle the most:

1. Google Pixel 10 XL and Mac Mini M2, both with Chrome.
2. A Windows laptop with 8 GB, with Edge or Chrome.
3. A Samsung Galaxy Tab, with Samsung Internet and with Chrome.
4. An iPad and an iPhone, with Safari.
5. An Android phone with 4 GB.

To test a device, open the speech page, press **Download the model**, then **Copy the timings**, and add a row above. The copied text holds the times, cores, memory and browser name, and nothing about the person.

## Why, with sources

- Several threads need a page with special headers. Chrome and Edge 137 and later, recent Chrome on Android, and Samsung Internet 31 know a kind that leaves sign-in pop-ups alone: [browser support](https://caniuse.com/wf-document-isolation-policy), [how it works](https://developer.chrome.com/blog/document-isolation-policy).
- Memory is reported only by Chrome and browsers built on it: [browser support](https://caniuse.com/wf-device-memory).
- iPhones and iPads get one thread and one load because of open reports about Safari: [shared memory that fails to start](https://bugs.webkit.org/show_bug.cgi?id=255103), [less memory after each reload](https://bugs.webkit.org/show_bug.cgi?id=269777) and [mixed results with this software on iOS 26.2](https://github.com/microsoft/onnxruntime/issues/26827). They may be out of date, which is why the page still offers a try.
