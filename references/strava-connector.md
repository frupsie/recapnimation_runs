# Using the Strava connector (paid Strava only)

The connector is read only and works only for the subscriber's own account. Set it up in Claude under Connectors, or see https://support.strava.com/en-us/articles/15401531-strava-mcp-connector. The person signs in themselves.

The file export is more exact: it holds every run's full timing. Use this route when they don't want to wait for the email.

1. List all runs of the year (`list_activities`), page by page until none are left. Compare the count with what they expect.
2. For the runs they want to feature, get the best efforts and the detailed streams (location, time, distance).
3. Write a JSON file in this form and pass it to `read`:

```json
{ "runs": [ {
  "type": "Run",
  "start": "2026-05-10T07:00:00Z",
  "tz_offset_s": 3600,
  "distance_m": 8000,
  "moving_s": 2640,
  "elapsed_s": 2700,
  "climb_m": 40,
  "points": [[40.1, -73.9, 1778396400, 0, 12.5]]
} ] }
```

- `start` is the real moment in UTC (or seconds since 1970). If Strava gives local time, take the time zone offset off first.
- Each point is `[lat, lon, time in seconds since 1970, distance in metres, height]`. Only `lat` and `lon` are required. Runs without times still count and are drawn, but no fastest time can be measured inside them.
- Large results are saved to files. Convert them with a small script instead of copying numbers by hand, and don't print the coordinates.
- Where Strava lists a best effort, use its time: `--pick 5k=2026-05-10,25:30`.
- Distances Strava doesn't list, such as 2.4 km, are measured from the track. Say so.
