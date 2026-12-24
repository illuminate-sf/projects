# Phoenix — Site Coordinates & Multi-Site Architecture Notes

_Last updated: 2026-12-24 from Tiffany Anderson's (Nu-Salt Laser) email "Latitudes and longitudes for Gila" (Dec 24, 2026, 1:54 PM PST). Santan Mountain is unchanged from Tim Anderson's Dec 22 sources._

The four [per-site projects](README.md) use the coordinates below. Wild Horse Pass,
Lone Butte, and Vee Quiva use the values Nu-Salt supplied on Dec 24, 2026.
The historical templates (`phoenix.wavegrid`, `phoenix-remote.wavegrid`) still
carry the downtown Phoenix placeholder (`33.4484, -112.074`) and are not site configs.

## Architecture (from Tim Anderson, 2026-12-22)

- **4 separate physical casino locations** across the Gila River / South Phoenix metro area (~30-minute drive apart).
- **1 Windows laser-control laptop at each location**, each driving **4 laser space cannons** (`1×4` / 4-laser cluster per site = **16 lasers total** across the 4 locations).
- **Tonight's first site (Dec 22, 2026):** **Santan Mountain Casino** (**Laptop #1**). Tim's printed location sheet has handwritten numbers (`21`, `22`, `23`, `27`) next to the four casinos, with Santan Mountain highlighted and marked `22`.
- **Per-site configuration:** Each laptop runs its own local brain and receiver,
  with that site's coordinates in `config.aircraftLockout.site`. There is no central server.

## All 4 Gila River Casino Locations

| Site | Printed Sheet Note | Address | Latitude | Longitude | Laptop / Notes |
|---|---|---|---|---|---|
| **Gila River Resort & Casino Santan Mountain** | Highlighted, handwritten `22` | 7101 S Gilbert Rd, Chandler / Coolidge, AZ 85249 | `33.2019852` | `-111.7865731` | **Laptop #1** (tonight's site). Tim also sent Flightradar24 photos at `33.20, -111.79` (zoom 16 & 17) and a Google Maps pin for `Chandler, AZ 85249`. |
| **Gila River Resort & Casino Wild Horse Pass** | Handwritten `21` | 5040 Wild Horse Pass Blvd, Chandler, AZ 85226 | `33.2806028` | `-111.9740917` | 4-laser cluster on site. |
| **Gila River Resort & Casino Lone Butte** | Handwritten `23` | 1077 S Kyrene Rd, Chandler, AZ 85226 | `33.2893528` | `-111.9427389` | 4-laser cluster on site. |
| **Gila River Resort & Casino Vee Quiva** | Handwritten `27` | 15091 S Komatke Ln, Laveen, AZ 85339 | `33.3098139` | `-112.1572972` | 4-laser cluster on site. |

## Verification Sources

- **Printed location sheet (`IMG_1608.heic`, 5:41 PM PST):** Confirmed exact street addresses for all four Gila River properties (note: sheet prints Santan Mountain as `7101 Gilbert Road, Coolidge, AZ 85249`; Google Maps / OpenStreetMap list `7101 S Gilbert Rd, Chandler, AZ 85249` — same physical casino at `33.2019852, -111.7865731`).
- **Flightradar24 screenshots from Tim (5:28 & 5:29 PM PST):** `https://www.flightradar24.com/33.20,-111.79/16` and `https://www.flightradar24.com/33.20,-111.79/17` (Santan Mountain Casino / Laptop #1).
- **Google Maps link from Tim (5:03 PM PST):** `https://maps.app.goo.gl/U2YeU1ygG5rjRfGL6?g_st=i&utm_campaign=ac-im` → `Chandler, AZ 85249` (`ftid=0x872a54f4a1d0df31:0xa6090e07a8445c2b`).
- **Geocoding:** Verified all four casino addresses against Google Maps (`PlacesSearch`) and OpenStreetMap Nominatim on 2026-12-22.

## Update 2026-12-24: Nu-Salt coordinates for three sites

On Dec 24, 2026, Tiffany Anderson of Nu-Salt Laser emailed "Latitudes and
longitudes for Gila" with coordinates in degrees/minutes/seconds for three of
the casinos. Those values replace the Dec 22 geocoded values in the table above
and in the three per-site projects. Santan Mountain was not in the email and
stays at `33.2019852, -111.7865731`.

| Site | Nu-Salt DMS (as emailed) | Decimal latitude | Decimal longitude | Previous decimal | Moved |
|---|---|---|---|---|---|
| Wild Horse Pass | 33°16'50.17"N, 111°58'26.73"W | `33.2806028` | `-111.9740917` | `33.2816603, -111.9730555` | ~152 m |
| Lone Butte | 33°17'21.67"N, 111°56'33.86"W | `33.2893528` | `-111.9427389` | `33.2893011, -111.9422963` | ~42 m |
| Vee Quiva | 33°18'35.33"N, 112°9'26.27"W | `33.3098139` | `-112.1572972` | `33.3109590, -112.1579500` | ~141 m |
| Santan Mountain | not provided | `33.2019852` | `-111.7865731` | unchanged | 0 m |

Decimal values are rounded to 7 decimal places. Distances use the haversine
formula with a mean Earth radius of 6,371,008.8 m.
