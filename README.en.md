# Niigata Prefecture Bus Network Map

[Open the map](https://kumi0708.github.io/shibata-bus-network-map/) · [日本語](README.md)

The default view is Shibata’s Ayame Bus map and timetables. Use the area selector to browse the entire prefecture or any of its 30 municipalities.

![Desktop: route candidates from Shibata Station to Shibata Castle Park](docs/images/ayame-default-v2.webp)

## Prefecture-wide map

![Overview with municipal stop counts and routes colored by operator](docs/images/prefecture-overview-v2.webp)

Search 8,653 stop records by name or listed route, filter by operator, and find nearby stops. Tap a municipal label or use the area selector to focus on one municipality. Identically named records can belong to different operators or locations. **This view is a FY2022 snapshot, not a current timetable.** Follow official links for service information.

![Mobile: searching stops in Niigata City](docs/images/niigata-mobile-v2.webp)

## Shibata Ayame Bus

1. Pick a stop on the map, search by name, or locate nearby mapped stops (straight-line distance).
2. Pick an alighting stop to compare loop directions and see the stop order. Try the Shibata Station → Castle Park example.
3. Choose a date to see scheduled departures from your selected boarding stop. The next departure is highlighted using Japan time and public holidays.

## Coverage and limitations

- Prefecture view: MLIT National Land Numerical Information [P11 stops](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-P11-2022.html) and [N07 routes](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N07-2022.html), FY2022; [N03 boundaries](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html), January 2026. Municipal grouping, clipping and simplification are applied. Niigata City wards are combined; operator paths do not imply exact named-route assignments.
- Four Ayame Bus directions and 68 stop names from [Shibata City's April 1, 2026 timetables](https://www.city.shibata.lg.jp/kurashi/kotsu/bus/ayame/1001437.html). Verify trip notes and special schedules with the operator.
- 44 stop positions matched to [MLIT P11 bus stops, FY2022](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-P11-2022.html), filtered and rounded, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Stops with unverified or superseded coordinates remain searchable but are not plotted.
- Dashed lines connect known consecutive stops, not exact roads or vehicle tracks. See the [official route guide](https://www.city.shibata.lg.jp/kurashi/kotsu/bus/ayame/1001436.html).
- Route candidates are based on stop order, not a trip-level connection guarantee. Some services skip stops. The map does not suggest through rides or transfers across Shibata Station or show real-time changes. New Year departures are withheld in favor of the official timetable. The announced January 10, 2027 three-stop closure is included. Holiday source: [Japan Cabinet Office](https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html). Basemap: [GSI](https://maps.gsi.go.jp/).
- The app does not store or transmit your device location; map tiles are requested for the visible area. Geolocation requires user permission and a secure browser context.

Run `python -m http.server 8000` and visit localhost. Run `node --test scripts/test*.mjs`. Regenerate Shibata data with `python scripts/build-data.py`; regenerate prefecture data with `python scripts/build-prefecture.py` after installing `scripts/requirements-prefecture.txt`. No paid API or keys are required. The Leaflet license is included in the vendor directory.
