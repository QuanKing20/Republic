# Kaggle reporting bridge
This bridge only polls dquannking/federalis-sdxl-pilot. It never submits GPU jobs or uploads private notebook contents. Reports contain a fixed allowlist of status, numeric benchmark counters, GPU family, versions, hashes and coarse error categories. No token, raw logs, prompt text, generated images or local paths are copied. The public destination is qa-cloud-reports:kaggle/latest.json; the notebook stays private. Results refer to the latest Kaggle version, not automatically every version. A report state is not the same as GPU completion.
Activation: review and merge this small infrastructure PR into main; create the qa-cloud-reports branch if missing. In repository Settings > Environments create kaggle-monitor, restrict deployment branches to selected branches and add main only. Create a fresh revocable Kaggle API token at https://www.kaggle.com/settings/api and store it ONLY as an environment secret KAGGLE_API_TOKEN (not repository secret, not pasted into chat, no token in any commit). Because this is a public multi-agent repository, do not give the credential to unreviewed branches; review changes to the main workflow and environment before merges. Trigger the workflow on main once and verify the public diagnostic. Revoke token and delete environment secret when no longer needed. If environment policy cannot be restricted, do not configure the token.
Schedule: minute 17 and 47, standard Ubuntu runners, no additional Kaggle GPU hours consumed by status or output requests. GitHub scheduled jobs may be delayed and only run on the default branch. No raw outputs uploaded to Actions artifacts. Results are read via GitHub connector and the existing diagnostics task.
References: https://github.com/Kaggle/kaggle-cli/blob/main/skills/references/auth.md ; https://github.com/Kaggle/kaggle-cli/blob/main/docs/kernels.md ; https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets ; https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows ; https://docs.github.com/en/actions/concepts/billing-and-usage . Offline tests verify status parsing, no secret propagation, completion checks and no submission. Live authentication and file-pattern behavior must still be verified.
## Private Office artwork recovery and pilot

The main-branch workflow uses the existing `kaggle-monitor` environment and
`KAGGLE_API_TOKEN`. Scheduled runs and default manual runs are read-only. For
the pinned Office artwork version, the collector reads status and one-shot
logs, then tries the terminal log stream and worker output when the cause is
unclear. The Kaggle CLI's ordinary saved-log fallback uses the same API as
one-shot logs. Only fixed diagnostic labels and artifact verification results
enter the public reports.

The optional `office_art_export_certificate` dispatch input accepts a
base64-encoded public PEM certificate. It enables an authenticated AES-GCM CMS
artifact containing verified Office WebPs and their SHA-256 manifest. The
recipient decrypts it with the corresponding private key. No cleartext
artwork, Kaggle logs or notebook source go into the GitHub artifact.

The optional `office_art_pilot` dispatch input submits a separate private
notebook, at most once, after checking the account, original version and
latest terminal status, weekly free GPU quota for the full deadline, and
absence of the new notebook. The four 1152×640 WebPs use the pinned SDXL model
and production settings, with a 20-minute Kaggle session cap. The collector
checks version 1 of that pilot independently. An ambiguous submit or an
existing pilot must be investigated before any further submission.

## Hourly diagnostics evidence

The separate `federalis-diagnostics` workflow reads seven fixed GitHub reports.
It resolves each report branch once, reads all files at the resulting commit,
and records a hash, timestamp, and retrieval state for each report. It verifies
the exact four Office pilot preview names and source-hash paths, checks the PNG
byte hashes, and decodes the pixels. The summary and seven-day JSON artifact
contain provenance and statuses only. They exclude report bodies and image bytes.

On scheduled runs, the evidence job also checks the most recent scheduled
Kaggle bridge run and requires successful sync and collector jobs. A bridge run
older than two hours, an incomplete run, or a stale hosted report fails that
check. The hosted report must match the scheduled run ID, attempt, source
revision and event. A fresh dispatch is recovery evidence and cannot satisfy
the cron check. Stale local gameplay or artwork reports remain visible
without counting as retrieval failures. Pull requests check the live report
branches without requiring a recent bridge schedule.

The bridge keeps its existing schedule and main-only Kaggle environment. Sync
and collector run in sequence under one live concurrency slot, and a sync
failure still allows the collector to run. Preview publication continues to
require the existing `FEDERALIS_PUBLISH_GENERATED_PREVIEWS=true` setting. The
collector checks the pinned pilot even when discovery omits it and publishes its
preview paths only when the complete verified set is available.

The hourly diagnostics workflow has a separate main-only recovery job. It
reads the pinned hosted report and refreshes overdue or missing evidence via
the existing read-only bridge dispatch with `office_art_pilot=false`. It skips
active bridge runs, backs off for two hours after any bridge dispatch and
does not retry an ambiguous POST. Its Actions write permission is scoped to
the recovery job. The evidence job, including bridge-completion and pull
request runs, keeps read-only permissions. The bridge retains its publishing
concurrency limit. An independent cron or manual run can still arrive between
the status check and the dispatch. The fallback still needs a diagnostics
clock tick, so it cannot cover a GitHub-wide scheduler outage on its own. For an independent
hourly review or a person with workflow dispatch access, the same bounded
decision is available through the **Check whether a read-only Kaggle bridge
refresh is needed** input on the diagnostics workflow, on `main` only.

For a manual refresh, open the
[Kaggle report bridge](https://github.com/QuanKing20/Federalis/actions/workflows/kaggle-report-bridge.yml),
choose **Run workflow** on `main`, leave the Office artwork pilot unchecked
and the certificate blank, and select **Run workflow** once. Check for an
active bridge first. Verify that sync and collector succeeded, the submission
step was skipped, and the downstream diagnostics matched the exact run and
attempt. Keep that result labeled `workflow_dispatch` until an actual
`schedule` run publishes independently verifiable evidence.
