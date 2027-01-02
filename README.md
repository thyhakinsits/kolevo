# KOLEVO

KOLEVO academic workspace application.

## AI configuration

KOLEVO AI uses Gemini Flash Lite as its single AI provider. Configure `GEMINI_API_KEY` in the Vercel server environment. `GEMINI_MODEL` may be used to override the default model. AI availability and request throughput are subject to the Google AI API quota for the selected project and model; a free-tier quota is not unlimited.

## SWEP workspace

SWEP weekly practical records include selectable placement weeks, working-day attendance selection, automatic attendance marking when a weekly activity record is completed, and an equipment register embedded in Evidence. Existing workspace data is retained in the existing workspace JSON; no database migration is required for these UI changes.

## Manual Supabase migration note

If the account-deletion request flow still reports that its table or columns are missing after the original `20270102_account_deletion_requests_and_workspace_alignment.sql` migration, run `20270102_account_deletion_requests_repair.sql` in the Supabase SQL Editor. This repair is idempotent and does not delete user or workspace data. It expects the original migration to have been run first.
