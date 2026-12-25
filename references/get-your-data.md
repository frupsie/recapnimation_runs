# Get your runs out of your app

Give the person only the section for their app. Menus change, so if a step doesn't match what they see, say so and look up the app's current help page. Never ask for a password, and don't suggest unofficial tools that ask for a login.

## Strava
Paid members only, through the connector: see `strava-connector.md`. Free accounts are not supported. If a watch or another app recorded the runs, use its section below.

## Garmin
**Everything (best for a full year)**
1. In a browser, go to https://www.garmin.com/account/datamanagement/ and sign in.
2. Choose **Export Your Data**.
3. Choose **Request Data Export**. The same page can also delete the account's data, so choose only the export.
4. Garmin emails a download link. It usually takes about 48 hours, but can take up to 30 days.
5. Download the ZIP and leave it as it is. It has more ZIPs inside, and the reader opens them.

It also holds sleep and health data. The reader skips anything that isn't a run.

**A few runs, no waiting**
1. Go to https://connect.garmin.com in a browser and open the run.
2. Choose the gear icon > **Export File** (or **Export to GPX**).
3. Put all the files in one folder.

Help page: https://support.garmin.com/en-US/?faq=W1TvTPW8JZ6LfJSfK512Q8

## Apple Watch or iPhone
1. Open the **Health** app on the iPhone.
2. Tap **Summary**, then the picture or initials at the top. If there is no Summary, tap **Browse** first.
3. Tap **Export All Health Data** and confirm. Several years of data can take a few minutes, so keep the app open.
4. Choose where to send it: AirDrop to a Mac, or **Save to Files** (iCloud Drive) and open that on the computer.
5. Leave the ZIP as it is.

It contains all health data, not only runs, so don't share it with anyone. The reader only uses running workouts and their routes. Runs need a recorded route, for example from the Workout app with location turned on.

Help page: https://support.apple.com/guide/iphone/share-your-health-data-iph5ede58c3d/ios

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
1. Open a run in the Suunto app.
2. Tap the three dots in the top right corner.
3. Choose **FIT** and save the file.
4. Repeat for each run, then put the files in one folder on the computer.

There is no bulk export on this page, so a busy year takes a while. Help page: https://us.suunto.com/pages/what-type-of-files-can-i-export-from-the-suunto-app

## Nike Run Club
Not certain to work. Tell the person before they start.
1. In a browser, sign in at nike.com and open **Account Settings** > **Privacy**.
2. Under **Download Your Data**, choose **Request Data**.
3. Nike emails a link, in about seven days according to Nike.

An independent guide says the ZIP has a GPX or FIT file for each run, but Nike doesn't confirm it. If there are none, the runs can't be drawn.

## Anything else
Any app that can save a run as **GPX, FIT or TCX** works, one file per run. Put them all in one folder.
