# Bow spray, falls of the bow, drainage, clean edges (0.13.0, 2026-12-28)

The motion of the ship and the sea are not touched: the physics test gives the same digits for both. Only spray and the water on deck changed.

## Spray (game/ship/bowspray.js)
- Force `f` at each of 18 places on both sides, 16 to 50 m forward of midships: the steady push of the hull plus the blow `j`, the speed at which hull and water close in on each other.
  The blow counts most at the stem. Before, a stem that dropped straight into a wave threw almost nothing, because its sides hardly push outward.
- Height: the water leaves with a speed that grows with the force and climbs with its square. Very hard blows gain less and less and never pass 19 m above the design waterline
  (before: a ceiling at 10.3 m that most blows reached). In sea state 8 the measured heights run from 1 to about 15 m. Calm sea: nothing.
- A blow goes on throwing water for about a third of a second; heavy blows close the gaps between the tongues and push the water ahead of the stem.
- Slower fall: spray of the bow has its own drag and pull (`AIR`: 7.9 m/s2 and 40 % more drag), as fine drops are held back by the air. Heavier water from deck and sides falls as before (`FREE`).
- Store: 40,000 instead of 26,000 pieces. The old one was full in sea state 8, so spray vanished before it had fallen.

## Falls of the bow, as sound
Three reasons why blows were silent, all measured with `tools/audio/hull.js` (scene `heavy` is new):
1. In a rough sea the many small waves used all 14 places for short sounds. Falls of the bow now have 20 places of their own.
2. Each fall counted once, at first touch, and the next only after the bow had fully risen. Now every rise of the closing speed that stands out is told.
3. The whole sound was put on the side with slightly more water. When that was the far side, it was muffled by the hull (11 dB). Now the listener hears the near side, as strong as its share.
Loudness for the same force: 13 % lower (`.87` in water.js). Sea state 8 can still be louder over all, because more blows are heard.

## Drainage (game/ship/deckwater.js, wetship.js, shipmat.js)
- Since 0.19.0 water on deck leaves only through the four mooring openings on each side (`OUT` in wetship.js: two pairs, each pair one entry), at Alcon's wish. The bulwark is closed everywhere else, so
  water and foam gather on the foredeck and run aft or forward to these openings. The five small drain holes further ahead are still in the model but pass no water.
- EST: how freely an opening lets water pass, and how long it pours after the sea has stood against it (it lies about 15 cm above the deck).
- What runs down the plating below them: docs/hull-water.md.

## Borders around masts, rails and radars (game/atmosphere/fog.js, game/render/look.js)
Fog is worked out at half size and averaged with its neighbours. The clear air in front of the ship was averaged into the sky beside her, so in rain and mist a border two to four pixels
wide stood round every edge, bright or dark depending on the sky. Neighbours at another distance are now left out, in the fog and in the rain haze.
