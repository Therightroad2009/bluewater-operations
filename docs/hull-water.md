# Foredeck: gradual change from wet to dry (0.27.0, 2026-12-29)

Alcon asked why only the after part of the foredeck is wet. At speed the spray is thrown up at the stem and the ship runs on beneath it, so it lands farther aft; the deck also rises about 0.3 m towards the bow, so water drains aft. That stays. New is `mist` in `game/ship/deckwater.js`: fine spray and creeping damp around the wet part, so that the dampness falls over about 6 m (.86 at 38 m ahead of midships, .77 at 40, .35 at 42, .10 at 44, 0 at 46) instead of about 2 m.

# Water on the sides, anchor pockets, guns, waterline (0.19.0, 2026-12-28)

All of this is only seen. Ship movement, sea, hull forces and helmsman are number for number the same as in 0.18.0 (`node tests/run.js physics`).

## Water running down the hull (game/ship/hullfilm.js, shown by shipmat.js)
- Before, seven fixed openings each had a fixed set of streaks below them, 2.8 m apart, which looked like evenly spaced lines.
- Now a small calculation on the graphics card covers both sides, 1024 x 192 cells of 11 x 13 cm. Each cell knows how much water runs there, how damp the paint is and how much of the water is white.
- It is fed by the sea standing against that place, splashes of the bow (`WETSHIP.hits`), the mooring openings, the anchor pockets and rain.
- Thick water runs faster than a thin film, and some lanes are faster than others, so a sheet breaks up into tongues and threads that differ after every wave. It leaves damp paint, which dries in soft patches.
- Farther than 900 m it is not worked out. EST: speeds, thinning and drying are chosen by eye.

## Anchor pockets (game/ship/anchors.js)
- The mouth in the model: centre 44.14 m forward of midships, 3.47 to 4.71 m above the design waterline, leaning aft at the bottom.
- A wave that reaches it throws water out again (harder when hull and sea close faster), fills it, and then pours out over the lower lip in one to three seconds. Foam and wetness inside follow the same values.
- In a sea that does not reach 3.5 m at the bow the pocket stays dry. EST: amounts, speeds and times.

## Guns
The pools that lie on flat decks were also drawn on the slanting faces of the gun housings; their sharp edges looked like camouflage paint. Slanting and upright faces now carry a thin film with threads that run down, and dry evenly.

## Waterline
Measured mean sea level at the hull against the design waterline, in nine combinations (sea 0 at 0, 14 and 27 kn; sea 2 at 14; sea 4 at 0 and 27; sea 5 at 20 from the side; sea 6 at 14 from ahead and from astern):
0.00 to 0.07 m. So the ship floats where she should. The black boot topping reached 0.55 m above that line and was therefore in sight 67 to 100 % of the time. Its upper edge is now 0.10 m above it (`WL_` in shipmat.js).
In sea state 4 to 6 the plating below is still bared in wave troughs and when the bow lifts, 18 to 32 % of the time half a metre deep; that is real movement of the ship. EST: the height of the paint edge on the real ship is not known.

## Paint below the waterline (0.21.0)

Alcon's wish: red anti-fouling paint below the waterline, parted from the grey hull by a thin black stripe. The stripe reaches from 0.10 m above to 0.28 m below the design waterline (`WL_`, `BT_` in shipmat.js), everything below is red. Signs of use, all calculated at any distance: lanes of the roller, long streaks along the flow, older and darker coats, chalky places, slime under the waterline, scratches down to the primer, prints of the docking blocks on the flat bottom. EST: shade, width of the stripe and all wear; no photograph of this ship in dock is known.

## Water climbing the hull (0.22.0)

Alcon found the wetness too strong and too early. Reasons: a throw of the bow wetted the plating at once up to its greatest height, about a second before the water was there; the edge of the wetness lay up to 0.5 m above the sea; and wet paint mirrored the sky too much.
Now each height is wetted when the thrown water reaches it (time from its own start speed, `climb` in `wetship.js`), the edge lies at or below the sea level at the hull, wetness grows over about a quarter to half a second, and wet hull paint darkens and shines less. EST: strengths by eye.
