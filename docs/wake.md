# Twice as long, and a wake astern (0.27.0, 2026-12-29)

Alcon's wish: the wake is "simply wonderful", but twice as long at every speed, and a realistic one when the ship goes astern.

- **Length:** closed boil `LB`, white tracks, bubble trail and slick live about twice as long (`WAKE.LB`, lifetimes in wake.js). At 28 kn the white tracks ended after about 530 points of a picture from above; now they run on past its edge. The far map reaches 9.6 km, so the faint trail ends there at the latest.
- **Hand-over** between the near and the far map works on both ends of the ship (`abs(dot())` in ocean.js).
- **Astern** (`rv` sternway, `bck` backing propellers, both 0 when going ahead): the propellers throw white, bubbly water forward along both sides; the flat transom pushes a heap of water and a roll of foam; off the bow stays a pale turquoise lane with two weak white bands that fades within a few minutes. The ship-shaped waves start at the stern. The near map slides to the other side of the ship within 12 seconds, and the bow sheet stops.
- The look follows how such ships behave in photographs and films. It is not a flow calculation. Ship physics are unchanged (physics test: same digits).

# Wake, boil behind the transom, foam at the stem (0.20.0, 2026-12-28)

Alcon's wish, with photographs of a frigate under way: one chaotic white boil right behind the flat stern that opens into two tracks and a turquoise trail; a subtler but longer wake at 1/3, 2/3 and Standard; a clearer step from Full to Flank; living foam at the tip of the bow. No change to the physics.

## Which file draws what

- `game/ocean/hullwater.js`: the water within about 100 m of the ship, a map of 256 m that remembers its foam. `game/ocean/wake.js`: everything farther astern. `game/ocean/ocean.js` passes from one to the other between 66 and 108 m astern.
- Particles (white lumps and drops) come from `hullwater.js` and are drawn by `game/ship/bowspray.js`.

## The boil and the wake

- Three numbers follow the speed: `so` 0 to 1 from 5 to 25 kn, `fl` 0 to 1 only for the last knots of Flank (24 to 27 kn), `LB` length of the closed boil in metres.
- `LB` is about 11 m at 7 kn, 17 at 12 kn, 24 at 24 kn, 42 at 27 kn. The boil covers the whole width of the transom and starts at the plating. After it the middle clears and two tracks remain, 3.4 m from the middle at first, slowly drifting apart.
- Foam of the ship's sides thins out along the after half of the hull. Before, it ran on as two bands, which looked like two separate sources.
- The turquoise trail of fine bubbles lives longer (110 to 200 s, a weak rest up to 15 minutes in a calm sea), so slow ships leave a longer but fainter trail. A rough sea shortens all of it.

## The stem

- `stm`: the place where the stem enters the water now, and how hard it cuts on each side: speed, a slow irregular pulse, and more when the bow goes down into a wave.
- The map gets a narrow roll that clings to the plating and peels away. Particles climb the plating and fall over outwards. They leave as fast as the widening hull comes after them, otherwise they would be inside the plating a moment later.
- Spray under the overhang of the bow used to be hidden, because everything below deck level inside the outline of the deck was taken as "has fallen on deck". Particles of the stem carry a negative strength and are exempt.

## Own random numbers

`hullwater.js` no longer draws from `Math.random`, which the sea and the weather share. Checked: with only this change in both versions, position, motion of the ship and the sea are identical in all six scenes of the physics test. The stored reference was renewed for that reason.

Estimated by eye: lengths, widths, life times and amounts of foam.
