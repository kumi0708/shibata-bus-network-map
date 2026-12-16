# Shibata Bus Network Map

[Open the map](https://kumi0708.github.io/shibata-bus-network-map/) · [日本語](README.md)

Find where to board and alight on Shibata's city-loop Ayame Bus network. The default view is centered around Shibata Station.

![Desktop: route candidates from Shibata Station to Shibata Castle Park](docs/images/desktop-v1.webp)

1. Pick a stop on the map, search by name, or locate nearby mapped stops (straight-line distance).
2. Pick an alighting stop to compare loop directions and see the stop order. Try the Shibata Station → Castle Park example.
3. Choose a date to see scheduled departures from your selected boarding stop. The next departure is highlighted using Japan time and public holidays.

![Mobile: stop map and bus search](docs/images/mobile-v1.webp)

## Coverage and limitations

- Four Ayame Bus directions and 68 stop names from [Shibata City's April 1, 2026 timetables](https://www.city.shibata.lg.jp/kurashi/kotsu/bus/ayame/1001437.html). Verify trip notes and special schedules with the operator.
- 44 stop positions matched to [MLIT P11 bus stops, FY2022](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-P11-2022.html), filtered and rounded, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Stops with unverified or superseded coordinates remain searchable but are not plotted.
- Dashed lines connect known consecutive stops, not exact roads or vehicle tracks. See the [official route guide](https://www.city.shibata.lg.jp/kurashi/kotsu/bus/ayame/1001436.html).
- Route candidates are based on stop order, not a trip-level connection guarantee. Some services skip stops. The map does not suggest through rides or transfers across Shibata Station or show real-time delays, positions or closures. Holiday source: [Japan Cabinet Office](https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html). Basemap: [GSI](https://maps.gsi.go.jp/).
- The app does not store or transmit your device location; map tiles are requested for the visible area. Geolocation requires user permission and a secure browser context.

Run `python -m http.server 8000` and visit localhost. Run `node --test scripts/test.mjs` to test the checked-in network. Run `python scripts/build-data.py` to download official inputs and regenerate the extracted data. No paid API or keys are required. The Leaflet license is included in the vendor directory.
