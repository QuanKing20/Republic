# Kaggle reporting bridge
This bridge only polls dquannking/republic-sdxl-pilot. It never submits GPU jobs or uploads private notebook contents. Reports contain a fixed allowlist of status, numeric benchmark counters, GPU family, versions, hashes and coarse error categories. No token, raw logs, prompt text, generated images or local paths are copied. The public destination is qa-cloud-reports:kaggle/latest.json; the notebook stays private. Results refer to the latest Kaggle version, not automatically every version. A report state is not the same as GPU completion.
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
