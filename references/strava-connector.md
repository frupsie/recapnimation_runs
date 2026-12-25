# Using the Strava connector (paid Strava only)

The connector is read only and works only for the subscriber's own account.

## Set it up

Give the steps for the app they are using. The person signs in and approves on Strava's own page. Never ask for their password.

**Claude desktop app or claude.ai**
1. **Customize > Connectors > Discover**.
2. Search for **Strava** > **Connect to Claude**.
3. Sign in to Strava and approve.

**Claude Code in the terminal**
1. `claude mcp add --transport http strava-mcp https://mcp.strava.com/mcp`
2. In Claude Code, type `/mcp`, choose **strava-mcp** and sign in.

If the Strava tools don't show up, start a new session and type `/run-recap-video` again. If Strava says the account isn't eligible, the skill can't be used: it needs a paid membership. Help page: https://support.strava.com/en-us/articles/15401531-strava-mcp-connector

## Get the runs

Claude Code keeps every tool result on this computer, and the `strava` command picks the Strava ones up from there. So never copy, retype or print coordinates.

1. `search_activities` with `sport_types` `["Run","TrailRun","VirtualRun"]`, `start_date_min` and `start_date_max` for the year, `first` 100 and `include_polyline` true. Leave out `use_preferred_units`. Repeat with `offset` while `has_next_page` is true. The routes come with the list.
2. `get_athlete_best_efforts` with `sports` `["Run"]`, `years` for this year and the one before, and `best_effort_types` `["Fastest1k","FastestMile","Fastest5k","Fastest10k","Fastest15k","Fastest10Mile","FastestHalfMarathon","FastestMarathon","Fastest50k"]`.
3. Run `node "<S>/scripts/recap.mjs" strava`.
4. It may list a few runs to `FETCH`. Call `get_activity_streams` for those ids with exactly the streams and resolution it names, and run the command again. An empty answer means the run has no GPS. That is fine.

Use the year they ask for, or the current one. If a new year has only just started, ask whether they mean last year.

**No Claude Code session log** (another tool, or the command says so): save each result as its own JSON file, `{ "tool": "search_activities", "input": { }, "result": { } }`, in one new folder and run `strava "<folder>"`.
