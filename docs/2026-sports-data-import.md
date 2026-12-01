# 2026 sports data import

## Current import

On 2026-12-01, Sportmitr imported three open datasets into the live Supabase database, filtered to the 2026 calendar year:

- English Premier League
- Deutsche Bundesliga
- Spain Primera División
- Italian Serie A
- French Ligue 1
- Brazilian Série A
- FIFA World Cup 2026 (72 group-stage matches and 32 knockout matches)
- Formula One World Championship 2026 (23 rounds: 22 completed races and the scheduled Abu Dhabi finale)

The OpenFootball football.json import now covers 21 competitions across 2025-26, 2026-27 and calendar-year 2026 files: six domestic top-flight leagues plus 15 additional leagues/tiers in Austria, Belgium, England, Germany, Greece, Italy, the Netherlands, Portugal, Scotland, Spain and Türkiye. The World Cup dataset covers 2026-06-11 through 2026-07-19. The F1DB snapshot covers all 23 2026 rounds.

Verified database counts after import:

- 4,951 match rows (4,824 OpenFootball football + 104 World Cup + 23 Formula One)
- 10,340 match participants
- 450 team rows
- 25 Formula One driver/athlete rows
- 23 competition rows
- 31 season rows
- 2,384 rows with completed source results
- 2,567 rows without a full-time result (2,566 OpenFootball rows with unconfirmed status + the scheduled Abu Dhabi Grand Prix)

## Publication and verification

**All imported teams, competitions and matches are marked `pending`. Every imported match has `is_public = false`.** They are not eligible for public match lists until independently checked and approved in the admin review workflow.

This is intentional. OpenFootball is a community-maintained public-domain dataset. Its README says the generated JSON can update daily, but also warns that upstream Football.TXT source files are not automatically updated daily. In the imported snapshot, completed results stop at 2026-09-20 even though the calendar range includes fixtures through 2026-12-30. Treat it as an initial staging dataset, not a complete or live 2026 results feed.

The dataset's `time` values do not provide a reliable timezone field. Sportmitr stores the source-local clock text separately in `matches.sport_data.source_local_time`; `scheduled_at` preserves the calendar date at UTC midnight and must not be interpreted as a confirmed UTC kickoff. The match list therefore displays the calendar date and labels the source time separately.

## Sources and licences

- Football: [OpenFootball football.json](https://github.com/openfootball/football.json), public domain / CC0 per its README. Imported 21 competitions, including Premier League, Bundesliga, La Liga, Serie A, Ligue 1, Brazilian Série A, second tiers and other European leagues. Registered as `data_sources.slug = openfootball-json`.
- FIFA World Cup: [OpenFootball worldcup](https://github.com/openfootball/worldcup), CC0 1.0 Universal per its LICENSE.md. Registered as `data_sources.slug = openfootball-worldcup`. FIFA's official site also publishes the 104-match tournament schedule and results.
- Formula One: [F1DB](https://github.com/f1db/f1db), release `v2026.22.0`, CC BY 4.0. Registered as `data_sources.slug = f1db-cc-by-4`. F1DB requires attribution, a licence link and indicating modifications; the licence does not grant Formula One trademark or endorsement rights.
- OpenF1 was not used for Sportmitr's public/commercial dataset because its free tier is explicitly intended for non-commercial use.
- Sportmitr stores source provenance on imported rows. No athlete images or third-party images were copied to R2.

## Known gaps

- This is a football and Formula One starter set, not all football competitions or all sports.
- It is not a live-score provider; no automatic refresh is deployed.
- OpenFootball's latest repository snapshot is stale relative to 2026-12-01. Its README says generated JSON refreshes daily but upstream Football.TXT sources are not automatically updated daily. All 2,566 OpenFootball rows without a full-time score are flagged `source_status_unverified`; they must not be treated as confirmed future fixtures. This includes 119 Brazilian Série A rows.
- The World Cup dataset contains 104 completed matches and local kickoff times with UTC offsets, but those rows are still pending internal verification.
- F1DB contains 22 completed races and one scheduled finale. Driver names and constructor names were enriched from the same pinned F1DB release. F1 data is still pending internal verification.
- No Cricsheet matches have been imported yet. Cricsheet's data is large and has separate licensing conditions for different formats; ingestion needs a dedicated parser and attribution handling.
- Do not mark imported rows verified or public in bulk. Verify each competition and match against authoritative sources first.

## Next steps

1. Review the 4,951 pending match rows and source freshness; do not bulk-approve them.
2. Reconcile World Cup results against FIFA's official tournament records before approving those rows.
3. Reconcile F1DB race results and driver details against official FIA/F1 publications before approving those rows.
4. Check the Brazilian Série A results and 119 no-full-time-score rows against authoritative competition records.
5. Add more CC0 football competitions only after checking each source file and season coverage.
6. Build a separate Cricsheet import path with licence-specific attribution and review its database share-alike implications.
7. Evaluate official/free datasets for other sports individually.
8. Add scheduled refresh only after source freshness and reconciliation checks are reliable.
