# Phoenix

Open only the file for your site in WaveGrid Desktop on that site's Windows
laptop. Each project runs its own brain and receiver in simple mode and sends
OSC to BEYOND on the same laptop. Each site has a single-color, single-laser (1×1) rig and runs
independently; there is no central server.

| Site | WaveGrid project |
| --- | --- |
| Santan Mountain (Laptop #1) | [phoenix-santan-mountain.wavegrid](phoenix-santan-mountain.wavegrid) |
| Wild Horse Pass | [phoenix-wild-horse-pass.wavegrid](phoenix-wild-horse-pass.wavegrid) |
| Lone Butte | [phoenix-lone-butte.wavegrid](phoenix-lone-butte.wavegrid) |
| Vee Quiva | [phoenix-vee-quiva.wavegrid](phoenix-vee-quiva.wavegrid) |

On each laptop, enter the adsb.lol API key in WaveGrid Desktop's **Aircraft**
tab or set the `ADSB_LOL_API_KEY` environment variable before launching Desktop.
Restart the brain after changing credentials. Keep the key out of project
files and git.

The feed polls every 45 seconds: 80 requests per hour, or about 960 in 12 hours.
The [free ad hoc quota](https://www.adsb.lol/docs/open-data/api/) is 1,000 requests
per day, so that budget assumes each laptop has its own unused quota. If sites
share a key, the four laptops use about 3,840 requests in 12 hours; use a plan
that covers the combined traffic and is authorized for the show.

Each project uses its [verified site coordinates](SITE-COORDINATES.md) for
aircraft monitoring, set to blank output automatically when an aircraft is
reported within 1 mile (0.869 NM) of the laser, with a warning zone out to
1.5 miles (1.303 NM). Confirm the feed is reporting on site.
Warnings do not establish that airspace is clear or replace site safety procedures.

The original `phoenix.wavegrid` and `phoenix-remote.wavegrid` are historical
templates with downtown placeholder coordinates. Do not use them for the four
casino sites.
