# 2026 sports data import

## Current import

On 2026-12-01, Sportmitr imported two OpenFootball datasets into the live Supabase database, filtered to the 2026 calendar year:

- English Premier League
- Deutsche Bundesliga
- Spain Primera División
- Italian Serie A
- French Ligue 1
- FIFA World Cup 2026 (72 group-stage matches and 32 knockout matches)

The five domestic leagues cover their 2025-26 and 2026-27 season files. The World Cup dataset covers 2026-06-11 through 2026-07-19.

Verified database counts after import:

- 1,816 match rows (1,712 from five domestic leagues + 104 World Cup matches)
- 3,632 match participants
- 158 team rows
- 6 competition rows
- 11 season rows
- 1,226 rows with a full-time score in the source datasets
- 590 domestic-league fixture rows without a full-time score in the source dataset

## Publication and verification

**All imported teams, competitions and matches are marked `pending`. Every imported match has `is_public = false`.** They are not eligible for public match lists until independently checked and approved in the admin review workflow.

This is intentional. OpenFootball is a community-maintained public-domain dataset. Its README says the generated JSON can update daily, but also warns that upstream Football.TXT source files are not automatically updated daily. In the imported snapshot, completed results stop at 2026-09-20 even though the calendar range includes fixtures through 2026-12-30. Treat it as an initial staging dataset, not a complete or live 2026 results feed.

The dataset's `time` values do not provide a reliable timezone field. Sportmitr stores the source-local clock text separately in `matches.sport_data.source_local_time`; `scheduled_at` preserves the calendar date at UTC midnight and must not be interpreted as a confirmed UTC kickoff. The match list therefore displays the calendar date and labels the source time separately.

## Sources and licences

- Domestic leagues: [OpenFootball football.json](https://github.com/openfootball/football.json), public domain / CC0 per its README. Registered as `data_sources.slug = openfootball-json`.
- FIFA World Cup: [OpenFootball worldcup](https://github.com/openfootball/worldcup), CC0 1.0 Universal per its LICENSE.md. Registered as `data_sources.slug = openfootball-worldcup`. FIFA's official site also publishes the 104-match tournament schedule and results.
- Sportmitr stores source provenance on imported rows. No athlete images or third-party images were copied to R2.

## Known gaps

- This is five domestic football competitions plus one international tournament, not all football competitions.
- It is not all sports, and it is not a live-score provider.
- The domestic league snapshot is incomplete/stale and has not been independently reconciled with official competition records.
- The World Cup dataset contains 104 completed matches and local kickoff times with UTC offsets, but those rows are still pending internal verification.
- No Cricsheet matches have been imported yet. Cricsheet's data is large and has separate licensing conditions for different formats; ingestion needs a dedicated parser and attribution handling.
- Do not mark imported rows verified or public in bulk. Verify each competition and match against authoritative sources first.

## Next steps

1. Review the 1,816 pending match rows and source freshness; do not bulk-approve them.
2. Reconcile World Cup results against FIFA's official tournament records before approving those rows.
3. Add more CC0 football competitions only after checking each source file and season coverage.
4. Build a separate Cricsheet JSON/XML import path with licence-specific attribution.
5. Evaluate official/free datasets for other sports individually.
6. Add scheduled refresh only after source freshness and reconciliation checks are reliable.
