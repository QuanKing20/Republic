# Direct reference pins · advisory inventory

All 44 records matched the offline listed records. Conditional means a relevant loader is present or adjacent and exposure depends on inputs and runtime paths. Absent means no matching operation identified in the reviewed entry points. No successful exploit was established.

## torch==2.7.1 → 2.13.0+cu130

| Advisory | Applicability | Reported fix | Reason and disposition |
|---|---|---|---|
| CVE-2025-3730 [GHSA-887c-mr87-cxwp](https://osv.dev/vulnerability/GHSA-887c-mr87-cxwp) [PYSEC-2026-1970](https://osv.dev/vulnerability/PYSEC-2026-1970) | Absent | 2.8.0 | CTC training loss, no speech training. |
| CVE-2025-55554 [PYSEC-2025-206](https://osv.dev/vulnerability/PYSEC-2025-206) | Absent | 2.9.0 | No nan_to_num to long conversion of supplied numeric data. |
| CVE-2025-55552 [PYSEC-2025-204](https://osv.dev/vulnerability/PYSEC-2025-204) | Absent | 2.9.0 | No paired rot90 and randn_like call in application code. |
| CVE-2026-4538 [PYSEC-2026-139](https://osv.dev/vulnerability/PYSEC-2026-139) | Absent | Unspecified | No PT2 archive loading. Description names another version. |
| CVE-2025-55551 [PYSEC-2025-203](https://osv.dev/vulnerability/PYSEC-2025-203) | Absent | 2.9.0 | No LU decomposition with slicing. |
| CVE-2025-2999 [GHSA-vgrw-7cvw-pwgx](https://osv.dev/vulnerability/GHSA-vgrw-7cvw-pwgx) | Absent | 2.9.1 | No packed RNN sequence unpacking. |
| CVE-2025-3000 [GHSA-rrmf-rvhw-rf47](https://osv.dev/vulnerability/GHSA-rrmf-rvhw-rf47) | Absent | 2.13.0 | No application scripting of supplied programs via torch.jit.script. |
| CVE-2025-3001 [GHSA-qfhq-4f3w-5fph](https://osv.dev/vulnerability/GHSA-qfhq-4f3w-5fph) | Absent | 2.10.0 | No LSTM cell training or user tensor inputs. |
| CVE-2026-24747 [PYSEC-2026-2286](https://osv.dev/vulnerability/PYSEC-2026-2286) [GHSA-63cw-57p8-fm3p](https://osv.dev/vulnerability/GHSA-63cw-57p8-fm3p) | Conditional | 2.10.0 | Old portrait loader left serialization fallback implicit. Relevant to untrusted pickle weights. Require safe tensors and updated Torch. |

## diffusers==0.33.1 → 0.43.0

| Advisory | Applicability | Reported fix | Reason and disposition |
|---|---|---|---|
| CVE-2026-45804 [GHSA-7wx4-6vff-v64p](https://osv.dev/vulnerability/GHSA-7wx4-6vff-v64p) [PYSEC-2026-2446](https://osv.dev/vulnerability/PYSEC-2026-2446) | Conditional | 0.38.0 | Diffusion component selection consumes hub metadata. Fixed model IDs reduce control. Pin snapshots and upgrade loader. |
| CVE-2026-44513 [GHSA-98h9-4798-4q5v](https://osv.dev/vulnerability/GHSA-98h9-4798-4q5v) [PYSEC-2026-40](https://osv.dev/vulnerability/PYSEC-2026-40) | Conditional | 0.38.0 | The pipeline loader handles component references. A remote-code flag alone is insufficient on affected versions. |
| CVE-2026-44827 [PYSEC-2026-41](https://osv.dev/vulnerability/PYSEC-2026-41) | Conditional | 0.38.0 | Custom pipeline selection in hub loader. No explicit custom pipeline here. Record describes 0.37.0, older reachability uncertain. |

## transformers==4.52.4 → 5.27.1

| Advisory | Applicability | Reported fix | Reason and disposition |
|---|---|---|---|
| CVE-2025-14929 [PYSEC-2025-217](https://osv.dev/vulnerability/PYSEC-2025-217) | Absent | Unspecified | No X-CLIP conversion. |
| CVE-2025-5197 [GHSA-9356-575x-2w9m](https://osv.dev/vulnerability/GHSA-9356-575x-2w9m) [PYSEC-2026-1983](https://osv.dev/vulnerability/PYSEC-2026-1983) | Absent | 4.53.0 | No TensorFlow variable-name conversion. |
| CVE-2025-6638 [GHSA-59p9-h35m-wg4g](https://osv.dev/vulnerability/GHSA-59p9-h35m-wg4g) [PYSEC-2026-1981](https://osv.dev/vulnerability/PYSEC-2026-1981) | Absent | 4.53.0 | No Marian translation tokenizer. |
| CVE-2025-6051 [GHSA-rcv9-qm8p-9p6j](https://osv.dev/vulnerability/GHSA-rcv9-qm8p-9p6j) [PYSEC-2026-1988](https://osv.dev/vulnerability/PYSEC-2026-1988) | Absent | 4.53.0 | No EnglishNormalizer number processing in the image models. |
| CVE-2025-6921 [GHSA-4w7r-h757-3r74](https://osv.dev/vulnerability/GHSA-4w7r-h757-3r74) [PYSEC-2026-1980](https://osv.dev/vulnerability/PYSEC-2026-1980) | Absent | 4.53.0 | No TensorFlow AdamWeightDecay optimizer. |
| CVE-2026-1839 [GHSA-69w3-r845-3855](https://osv.dev/vulnerability/GHSA-69w3-r845-3855) [PYSEC-2026-2288](https://osv.dev/vulnerability/PYSEC-2026-2288) | Absent | 5.0.0, 5.0.0rc3 | No Trainer checkpoint resume or RNG restore. |
| CVE-2025-14926 [PYSEC-2025-214](https://osv.dev/vulnerability/PYSEC-2025-214) | Absent | Unspecified | No SEW conversion. |
| CVE-2025-14930 [PYSEC-2025-218](https://osv.dev/vulnerability/PYSEC-2025-218) | Absent | Unspecified | No GLM4 conversion. |
| CVE-2025-14920 [PYSEC-2025-211](https://osv.dev/vulnerability/PYSEC-2025-211) | Absent | Unspecified | No Perceiver conversion. |
| CVE-2025-14921 [PYSEC-2025-212](https://osv.dev/vulnerability/PYSEC-2025-212) | Absent | Unspecified | No Transformer-XL conversion. |
| CVE-2025-14924 [PYSEC-2025-213](https://osv.dev/vulnerability/PYSEC-2025-213) | Absent | Unspecified | No Megatron GPT-2 conversion. |
| CVE-2025-14927 [PYSEC-2025-215](https://osv.dev/vulnerability/PYSEC-2025-215) | Absent | Unspecified | No SEW-D conversion. |
| CVE-2025-14928 [PYSEC-2025-216](https://osv.dev/vulnerability/PYSEC-2025-216) | Absent | Unspecified | No HuBERT conversion. |
| CVE-2026-4372 [GHSA-29pf-2h5f-8g72](https://osv.dev/vulnerability/GHSA-29pf-2h5f-8g72) [PYSEC-2026-2289](https://osv.dev/vulnerability/PYSEC-2026-2289) | Conditional | 5.3.0 | Components consume transformer configuration. DINO already pins a revision. Pin diffusion snapshots and upgrade Transformers. |
| CVE-2026-5241 [PYSEC-2026-2290](https://osv.dev/vulnerability/PYSEC-2026-2290) [GHSA-fgcw-684q-jj6r](https://osv.dev/vulnerability/GHSA-fgcw-684q-jj6r) | Absent | 5.5.0 | No LightGlue model. Record describes a later release. |
| CVE-2026-80047 [GHSA-x9r9-c232-4q39](https://osv.dev/vulnerability/GHSA-x9r9-c232-4q39) [PYSEC-2026-4174](https://osv.dev/vulnerability/PYSEC-2026-4174) | Absent | Unspecified | No custom text generation module requested by DINO, CLIP or scene paths. |
| CVE-2026-9856 [GHSA-xrqw-3rrv-vx5w](https://osv.dev/vulnerability/GHSA-xrqw-3rrv-vx5w) [PYSEC-2026-3929](https://osv.dev/vulnerability/PYSEC-2026-3929) | Absent | 5.10.0 | No tokenizer or processor chat-template export. |

## accelerate==1.7.0 → 1.16.0

| Advisory | Applicability | Reported fix | Reason and disposition |
|---|---|---|---|
| CVE-2026-69112 [GHSA-4j2p-28q2-5m79](https://osv.dev/vulnerability/GHSA-4j2p-28q2-5m79) [PYSEC-2026-3804](https://osv.dev/vulnerability/PYSEC-2026-3804) | Conditional | Unspecified | Scene inference uses offload and a sharded encoder. No direct call to the named checkpoint dispatch functions found. Offload alone does not demonstrate dispatch. Upgrade and trust only pinned indexes. |
