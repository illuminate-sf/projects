# Phoenix laser site coordinates (air tracking)

Note for the Nu-Salt coding agent: please wire these coordinates into the right
air-tracking config. The `.wavegrid` files in this folder were **not** changed.

Recorded from Tim Anderson's iMessages on Tuesday, December 22, 2026. Dan asked Tim
for the address or lat/lng of the laser site for air tracking.

## Coordinates

- **Latitude / longitude:** `33.20, -111.79`
- **Area:** Chandler, AZ 85249 (near E Peach Tree Dr, E Lindrick Dr and Beach Dr)
- **Scope:** Tim replied *"Yes one of the 4 areas."* The other three areas have not been received yet.
- **Precision:** The Flightradar24 link gives only two decimal places (about 1 km), so treat this as an approximate center of the area, not a surveyed point.

## Sources

- **5:28 PM PST, Flightradar24 link from Tim:** <https://www.flightradar24.com/33.20,-111.79/16> (zoom 16; map shows E Peach Tree Dr, E Lindrick Dr, Beach Dr in Chandler, AZ 85249).
- **5:03 PM PST, Google Maps link from Tim:** <https://maps.app.goo.gl/U2YeU1ygG5rjRfGL6?g_st=i&utm_campaign=ac-im>, which resolves to `Chandler, AZ 85249` (`ftid=0x872a54f4a1d0df31:0xa6090e07a8445c2b`).

## Current config (unchanged)

Both `phoenix.wavegrid` and `phoenix-remote.wavegrid` currently hold a single
`config.aircraftLockout.site`:

```json
"site": {
  "lat": 33.4484,
  "lon": -112.074
}
```

That is the downtown Phoenix placeholder seeded when the project was added (#1),
not this Chandler area. Because the config holds one site and this location is
only one of four areas, the coordinates were left here as a note instead of
being written into the config.
