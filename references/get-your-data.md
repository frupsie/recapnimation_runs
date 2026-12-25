# Get your runs out of your app

Give the person only the section for their app. Menus change, so if a step doesn't match what they see, say so and look up the app's current help page. Never ask for a password, and don't suggest unofficial tools that ask for a login.

## Strava (no subscription needed for this route, as far as we know)
On a computer's web browser, not the phone app:
1. Go to strava.com and sign in.
2. Point at your picture (top right) > **Settings** > **My Account**.
3. Under **Download your account**, choose **Get Started**.
4. Choose **Request download**. That page also has a separate option that deletes the account. Don't choose that one.
5. Strava emails a link, usually within a few hours. Download the ZIP. Don't unzip it.

The ZIP holds every year, so last year's bests can be compared. Help page: https://support.strava.com/en-us/articles/15401919-exporting-your-data-and-bulk-export

### If the link shows an error
A page with `InvalidAccessKeyId` ("The AWS Access Key Id you provided does not exist in our records") means the fault appears to be on Strava's side. Users have reported it since 22 December 2026, also after requesting again, and some had to wait a week before a new request. It may be fixed by now, so check for news. Meanwhile:
1. Paid Strava: use the connector (`strava-connector.md`).
2. The runs came from a watch or another app: export from there.
3. Otherwise: save runs one at a time, as below. Totals then only count the runs they save, so tell them.

Suggest reporting it to Strava support. They shouldn't share the full link.

### One run at a time
Open each run on the website > the "..." menu > **Export GPX** or **Export Original**.

## Garmin
- Everything: request a full data export from your Garmin account's data page. It arrives by email and can take days or longer. The ZIP can be used as it is.
- A few runs: on Garmin Connect in a browser, open the run > gear icon > **Export File**.

## Apple Watch or iPhone
1. **Health** app > your picture > **Export All Health Data**.
2. Save the ZIP and move it to the computer (AirDrop, iCloud Drive or a cable).

The ZIP contains all health data, not only runs. The reader only uses running workouts and their routes.

## COROS
COROS Training Hub on a computer has a bulk export. Choose **FIT**. Help page: https://support.coros.com/hc/en-us/articles/33125636125204-Bulk-Export-Historical-Activity-Data

## Polar
- Everything: account.polar.com > **Download your data**. The link stays open for two weeks.
- A few runs: flow.polar.com > open the session > **Export session** > GPX or TCX.

## Suunto
In the app, open each run > the three dots > export as **FIT** (or GPX).

## Nike Run Club
nike.com > Account Settings > **Privacy** > **Request Data**. It takes about seven days, and it is not confirmed that routes are included. If it has no GPX, FIT or TCX files, the runs can't be drawn.

## Anything else
Any app that can save a run as **GPX, FIT or TCX** works, one file per run. Put them all in one folder. If the app syncs to Strava, the free Strava export is often easier.
