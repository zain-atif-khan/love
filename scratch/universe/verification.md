# Section 7 · Universe of Memories

[Watch the silent desktop recording](./universe.mp4) · [Photo credits](../../public/universe/SOURCES.md)

## Journey

The sticky section spans 3,300vh including the viewport itself. Pinned travel increased from 1,340vh to 3,200vh (2.39×). ScrollTrigger follows the inner story scroller. The preceding rose's height change is measured at entry, and progress reverses with normal scrolling.

| Scroll distance | Scene | Desktop | Landscape |
|---|---|---|---|
| 0–300vh | Opening dedication and text dissolution | [View](./desktop0.jpg) | [View](./mobile0.jpg) |
| 300–780vh | The day we met | [View](./desktop3.jpg) | [View](./mobile3.jpg) |
| 780–1,260vh | Our first conversation | [View](./desktop4.jpg) | [View](./mobile4.jpg) |
| 1,260–1,740vh | The first time we laughed together | [View](./desktop5.jpg) | [View](./mobile5.jpg) |
| 1,740–2,220vh | The moment I knew | [View](./desktop6.jpg) | [View](./mobile6.jpg) |
| 2,220–2,700vh | My favourite memory of us | [View](./desktop7.jpg) | [View](./mobile7.jpg) |
| 2,700–3,200vh | Pullback, constellation, heartbeat, closing line and exit | [View](./desktop9.jpg) | [View](./mobile9.jpg) |

Each 480vh segment includes a curved camera approach over 158vh, photo formation from 106–202vh, text reveal from 183–218vh, a stable 190vh reading window, then dissolution and contraction from 408–476vh. The recording advances at 50vh/s, giving each completed memory 3.8 seconds. The live site waits wherever the viewer stops.

The five principal stars move into a 1,000-point heart. The heart draws its connections before the pulse. The sentence appears after the pulse, stays fully visible for 122vh, then dissolves as the viewer continues.

## Verification

The production build was opened in headless Chrome on a Windows laptop with an NVIDIA GeForce RTX 3050 Laptop GPU. The existing stage controls advanced to the settled rose. Tests scrolled the actual story container through Section 7 and into the next section, then reversed to the heart, third memory, first memory and opening. The stage remained at the viewport top through the pinned range. Revisited opening, first and third screenshots matched byte for byte. Forward and reverse heart screenshots had structural similarity above 0.99999 in both profiles.

| Chrome profile | Mean animation callbacks/s | Median interval | 95th percentile interval |
|---|---:|---:|---:|
| [1280 × 720 desktop](./desktop.json) | 130.8 | 7.0 ms | 13.9 ms |
| [844 × 390 landscape, touch emulation, DPR 2](./mobile.json) | 142.1 | 7.0 ms | 7.2 ms |

These are browser requestAnimationFrame intervals over 240 scripted scroll steps after the assets were warm. Each run recorded 239 starfield draws across 239 changed offsets before the final scheduled update. Both profiles used the laptop GPU. Physical phone performance and cold network loading were not measured.

The MP4 uses Chrome page captures at deterministic scroll offsets, holding the unchanged frames during reading. It is silent. The website's existing music is unchanged. The five fictional memories use locally stored photographs by Katerina Holmes under the Pexels License. The original album configuration contained placeholders only.
