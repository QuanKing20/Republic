# Republic development orchestration — design contract
Status: proposed integration contract, not an installed scheduler or a claim of measured speedup.
Owner: ChatGPT for portrait tooling/integration and independent review; Claude 1 for core game; Claude 2 for QA laboratory and its resource governor; user retains release/merge authority.

## Non-negotiable owner requirements
- Zero additional service spend by default. Only consider a one-time purchase of at most USD 20 with measured material benefit and explicit owner approval. Local electricity still costs money.
- Keep the game and portrait generation offline-capable; GitHub is transport, not a gameplay dependency.
- Preserve working Python/CUDA environment, saves, approved assets, V5/V6 output and current launcher. No destructive upgrades, no automatic merge, no unreviewed code execution on owner's PC.
- Prefer action over handoffs, clear next commands compatible with Windows PowerShell 5.1, and publish evidence so the owner does not have to relay screenshots.
- Benchmark against professional strategy/simulation games, not previous Republic builds. Automated QA does not replace natural playthroughs and visual review.
- Do not promise background operation of ChatGPT/Claude sessions or assume their cloud resources can be pooled.

## Integration order
1. Merge/review QA lab PR #36 separately; it already implements planning, resource governor, checkpointing, history, dashboard, provenance and publishing. Reuse it; do not duplicate it.
2. Verify Windows doctor/full publish and capture local baseline for CPU throughput, peak RAM, p95 quarter latency, GPU utilization, VRAM, clocks, temperature and watts.
3. Add a local supervisor with an explicit allowlist of fixed jobs. Default manual run; optional Task Scheduler installation only on owner's opt-in. No remote shell or arbitrary job strings. A remote request is a proposal, never executable code. Pin trusted code revisions and verify local clean worktrees.
4. Share a versioned job record between QA and art tooling: id, kind, approved revision, input hash, resource class, priority, state, attempt, checkpoint, result path, provenance and publish status. Use atomic writes, per-resource locks and idempotent publication; recover interrupted jobs; separate report and art branches.
5. Scheduling: one GPU diffusion job at a time; leave RAM and CPU headroom for model offload and interactive use; QA governor selects CPU workers dynamically; browser QA may use GPU and must be treated as competing work. On battery/unknown power or high thermal/memory pressure, defer new heavy work; no overclock or forced termination. Do not start scheduled work while active owner use is detected. Support explicit pause, resume, stop and disable.
6. Optimize by A/B measurement on the same machine, seeds and code, not utilization alone. Compare 1/2/4/8 and dynamically chosen CPU worker counts, then keep best throughput subject to responsiveness and RAM. GPU experiments in separate environment: existing SDPA/offload baseline, cached embeddings, channels-last, compile or alternative precision only when compatible; compare warm and cold speed, failures, VRAM and blind artwork quality. No paid downloads or model switches without need.
7. Run cheap regression gates in hosted CI within included quota; move long simulations and diffusion to trusted local machines. Never register a personal desktop as an unrestricted self-hosted pull-request runner. No secrets or personal data in telemetry. Add more owner-controlled machines only when available, using the same allowlisted job protocol and per-machine profiles.
8. One dashboard should show queue, current jobs, resource pressure, failures, coverage, QA trends, artwork curation, stale reports, and exact revision. Reuse QA lab dashboard rather than create another unrelated UI. Publish summaries to existing review branches.

## Acceptance
- No extra subscriptions, mandatory services, dependency upgrades or automatic code merges.
- Repeated job IDs do not duplicate work; interrupted jobs resume or clearly report why not.
- Local and published reports agree on tested revision and input hashes; publish errors are not successful jobs.
- Demonstrated improvement in completed useful work per hour or reduced manual steps without quality/performance regression.
- Owner can stop automation and run existing commands independently.
- Every new machine has an explicit trust boundary, capability profile and tested onboarding path.
- No claims of Windows/GPU speed or scheduler reliability until measured there.

## References
- https://docs.github.com/en/actions/reference/security/secure-use
- https://docs.github.com/en/actions/concepts/billing-and-usage
- https://learn.microsoft.com/en-us/windows/win32/taskschd/about-the-task-scheduler
- https://nodejs.org/api/os.html
- https://docs.nvidia.com/deploy/nvidia-smi/
- https://huggingface.co/docs/diffusers/optimization/memory
- https://huggingface.co/docs/diffusers/optimization/fp16
