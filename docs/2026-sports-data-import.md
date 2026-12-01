# 2026 sports data import

## Current import

On 2026-12-01, Sportmitr imported the 2026 calendar-year rows available in OpenFootball JSON for these five top-flight competitions:

- English Premier League
- Deutsche Bundesliga
- Spain Primera División
- Italian Serie A
- French Ligue 1

The import covered the 2025-26 and 2026-27 season files and filtered match dates to 2026-01-01 through 2026-12-31.

Verified database counts after import:

- 1,712 match rows
- 3,424 match participants
- 110 team rows
- 5 competition rows
- 10 season rows
- 1,122 rows with a full-time score in the source dataset
- 590 fixture rows without a full-time score in the source dataset

## Publication and verification

**All imported teams, competitions and matches are marked `pending`. Every imported match has `is_public = false`.** They are not eligible for public match lists until independently checked and approved in the admin review workflow.

This is intentional. OpenFootball is a community-maintained public-domain dataset. Its README says the generated JSON can update daily, but also warns that upstream Football.TXT source files are not automatically updated daily. In the imported snapshot, completed results stop at 2026-09-20 even though the calendar range includes fixtures through 2026-12-30. Treat it as an initial staging dataset, not a complete or live 2026 results feed.

The dataset's `time` values do not provide a reliable timezone field. Sportmitr stores the source-local clock text separately in `matches.sport_data.source_local_time`; `scheduled_at` preserves the calendar date at UTC midnight and must not be interpreted as a confirmed UTC kickoff. The match list therefore displays the calendar date and labels the source time separately.

## Source and licence

- Source: [OpenFootball football.json](https://github.com/openfootball/football.json)
- Licence: public domain / CC0, as stated in the repository README.
- Source registration: `data_sources.slug = openfootball-json`
- Sportmitr stores source provenance on imported rows.
- No athlete images or third-party images were copied to R2.

## Known gaps

- This is five football competitions, not all football competitions.
- It is not all sports, and it is not a live-score provider.
- The imported results have not been independently reconciled with official competition records.
- No Cricsheet matches have been imported yet. Cricsheet's data is large and has separate licensing conditions for different formats; ingestion needs a dedicated parser and attribution handling.
- Do not mark imported rows verified or public in bulk. Verify each competition and match against authoritative sources first.

## Next steps

1. Review pending match rows and source freshness.
2. Add more CC0 football competitions only after checking each source file and season coverage.
3. Build a separate Cricsheet JSON/XML import path with licence-specific attribution.
4. Evaluate official/free datasets for other sports individually.
5. Add scheduled refresh only after source freshness and reconciliation checks are reliable.
