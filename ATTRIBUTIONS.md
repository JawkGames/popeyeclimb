# Popeye Climb

E. C. Segar, Thimble Theatre (1929). Only the US public-domain early comic-strip sailor is used. Original logo, enemies and levels. Trademark rights and copyright outside the US may vary. No endorsement implied.
An independent tribute to classic building-climbing arcade games; no code, artwork, sound or names from any other game are used.

Phaser 4.2.1 (MIT, lib/LICENSE.md). Lilita One from Google Fonts (assets/OFL.txt).
Platform modules and translation system adapted from JawkGames/popeyecube and JawkGames/popeyesnake.

## Artwork
assets/src (hero, items) were generated with OpenAI image generation for JawkGames/popeyecube and reused here. Buildings, windows, shutters, roofs, background and cover are drawn in code (js/art.js).

## Audio (assets/audio, .ogg + .mp3)
Effects from Wyzowl SFX Kit (https://github.com/wyzowl/sfx-kit), CC0 1.0, via JawkGames/popeyecube.

|File|Source|Use|
|---|---|---|
| pump | pops/pop-large-in | climbing step / slip (quiet) |
| pickup | notifications/notification-success-sparkle | spinach |
| treat | notifications/notification-success-ding-ding | gold anchor coin |
| warp | bounce-spin-zoom/move-zoom-in | seagull arrives |
| die | notifications/notification-failure-fall | lose a life |
| crash | impacts/impact-heavy-hard | object smashed / pirate knocked |
| squash | impacts/impact-medium-firm | shutter slams |
| wobble | notifications/notification-failure-wobble | object falls / pirate appears |
| clear | notifications/notification-success-fanfare | stage clear |
| gameover | notifications/notification-failure-low | game over |
| life | notifications/notification-success-flourish | extra life |
| click | interface/click-button-medium | buttons |
| gem, victory | money-coin-drop, celebration-fireworks | (spare) |

Music: Harbor Run (harbor) — original instrumental made for Popeye Tank, CC0 1.0.
