# Phoenix — Site Coordinates & Multi-Site Architecture Notes

_Last updated: 2026-12-22 (5:42 PM PST) from Tim Anderson's iMessages & printed location sheet._

**Notes only** — `.wavegrid` configs (`phoenix.wavegrid`, `phoenix-remote.wavegrid`) have not been edited yet; both still carry the downtown Phoenix placeholder (`33.4484, -112.074`) in `config.aircraftLockout.site`.

## Architecture (from Tim Anderson, 2026-12-22)

- **4 separate physical casino locations** across the Gila River / South Phoenix metro area (~30-minute drive apart).
- **1 Windows laser-control laptop at each location**, each driving **4 laser space cannons** (`1×4` / 4-laser cluster per site = **16 lasers total** across the 4 locations).
- **Tonight's first site (Dec 22, 2026):** **Santan Mountain Casino** (**Laptop #1**). Tim's printed location sheet has handwritten numbers (`21`, `22`, `23`, `27`) next to the four casinos, with Santan Mountain highlighted and marked `22`.
- **Open config decision for coding agent:** Each `.wavegrid` currently holds a single `config.aircraftLockout.site`. Since each casino is ~30 minutes apart and has its own laptop + 4-laser cluster, each location will need its own `aircraftLockout.site` coordinates (e.g., per-site `.wavegrid` files or a multi-site config, depending on whether the four sites run independently or coordinate through a central server).

## All 4 Gila River Casino Locations

| Site | Printed Sheet Note | Address | Latitude | Longitude | Laptop / Notes |
|---|---|---|---|---|---|
| **Gila River Resort & Casino Santan Mountain** | Highlighted, handwritten `22` | 7101 S Gilbert Rd, Chandler / Coolidge, AZ 85249 | `33.2019852` | `-111.7865731` | **Laptop #1** (tonight's site). Tim also sent Flightradar24 photos at `33.20, -111.79` (zoom 16 & 17) and a Google Maps pin for `Chandler, AZ 85249`. |
| **Gila River Resort & Casino Wild Horse Pass** | Handwritten `21` | 5040 Wild Horse Pass Blvd, Chandler, AZ 85226 | `33.2816603` | `-111.9730555` | 4-laser cluster on site. |
| **Gila River Resort & Casino Lone Butte** | Handwritten `23` | 1077 S Kyrene Rd, Chandler, AZ 85226 | `33.2893011` | `-111.9422963` | 4-laser cluster on site. |
| **Gila River Resort & Casino Vee Quiva** | Handwritten `27` | 15091 S Komatke Ln, Laveen, AZ 85339 | `33.3109590` | `-112.1579500` | 4-laser cluster on site. |

## Verification Sources

- **Printed location sheet (`IMG_1608.heic`, 5:41 PM PST):** Confirmed exact street addresses for all four Gila River properties (note: sheet prints Santan Mountain as `7101 Gilbert Road, Coolidge, AZ 85249`; Google Maps / OpenStreetMap list `7101 S Gilbert Rd, Chandler, AZ 85249` — same physical casino at `33.2019852, -111.7865731`).
- **Flightradar24 screenshots from Tim (5:28 & 5:29 PM PST):** `https://www.flightradar24.com/33.20,-111.79/16` and `https://www.flightradar24.com/33.20,-111.79/17` (Santan Mountain Casino / Laptop #1).
- **Google Maps link from Tim (5:03 PM PST):** `https://maps.app.goo.gl/U2YeU1ygG5rjRfGL6?g_st=i&utm_campaign=ac-im` → `Chandler, AZ 85249` (`ftid=0x872a54f4a1d0df31:0xa6090e07a8445c2b`).
- **Geocoding:** Verified all four casino addresses against Google Maps (`PlacesSearch`) and OpenStreetMap Nominatim on 2026-12-22.
