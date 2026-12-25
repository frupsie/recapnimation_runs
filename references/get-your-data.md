# Get your runs out of your app

Give the person only the section for their app. Menus change, so if a step doesn't match what they see, say so and look up the app's current help page. Never ask for a password, and don't suggest unofficial tools that ask for a login.

## Strava
Paid members only, through the connector: see `strava-connector.md`. Free accounts are not supported. If a watch or another app recorded the runs, use its section below.

## Garmin
- Everything: request a full data export from your Garmin account's data page. It arrives by email and can take days or longer. The ZIP can be used as it is.
- A few runs: on Garmin Connect in a browser, open the run > gear icon > **Export File**.

## Apple Watch or iPhone
1. **Health** app > your picture > **Export All Health Data**.
2. Save the ZIP and move it to the computer (AirDrop, iCloud Drive or a cable).

The ZIP contains all health data, not only runs. The reader only uses running workouts and their routes.

## COROS
**Files (best for a full year):** COROS Training Hub on a computer has a bulk export. Choose **FIT** and enter an email address. Help page: https://support.coros.com/hc/en-us/articles/33125636125204-Bulk-Export-Historical-Activity-Data

**Connector (untested with this skill):** COROS has its own official connector.
1. In the Claude desktop app: Settings > **Connectors** > **Add Custom Connector**.
2. Paste `https://mcp.coros.com/mcp`, sign in to COROS and save.

It can fetch each run's FIT file, up to 50 a day, so a busier year takes more than one day. Pass the FIT files to `read`. The connector can also change training plans in COROS. Only read runs with it, never create or edit anything. Details: https://coros.com/stories/coros-metrics/c/mcp-testing

## Polar
- Everything: account.polar.com > **Download your data**. The link stays open for two weeks.
- A few runs: flow.polar.com > open the session > **Export session** > GPX or TCX.

## Suunto
In the app, open each run > the three dots > export as **FIT** (or GPX).

## Nike Run Club
nike.com > Account Settings > **Privacy** > **Request Data**. It takes about seven days, and it is not confirmed that routes are included. If it has no GPX, FIT or TCX files, the runs can't be drawn.

## Anything else
Any app that can save a run as **GPX, FIT or TCX** works, one file per run. Put them all in one folder.
