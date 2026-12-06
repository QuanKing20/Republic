# %%
"""Small, private Republic Office reasoning evaluation.
Source rules verified against preview d5310a8417311c6ebf131e735bb4c2b78d4dde5a.
This is a fixed-answer reasoning smoke test, not live browser QA or a design judge.
No credentials, private saves, user data, external tools, or generated-code execution.
"""
import json
import re
import kaggle_benchmarks as kbench

# %%
RULES = """Republic Office behavior for this test:
A never-elected citizen (off < 0, cit true, held false) uses the citizen workspace.
A former officeholder uses the other Office workspace even if currently out of office.
Collecting ballot signatures requires a signature-based office and at least one schedule slot.
A candidacy review opens Elections for inspection; it does not itself declare candidacy.
An active campaign's headquarters button navigates to Elections and reveals campaign activities.
Building local relationships opens Stories; it does not itself spend a slot.
Hiring staff requires an office with an allocation and fewer than the staff maximum.
A hire increases staff count by one; the handler does not instantly deduct a salary or increase current remaining slots.
Letting a staffer go lowers staff count by one and clamps remaining slots to the new slot maximum.
The dossier schedule shows remaining actions / maximum actions, not actions already spent.
A closed inbox item is not processed again.
"""
# Each case has distinct plausible options, and the key is never included in the prompt.
CASES = [
 ("01", "A former state representative is currently out of office. Which workspace is selected?", ["Citizen workspace", "Non-citizen Office workspace", "Elections automatically"], "B"),
 ("02", "A citizen needs signatures but has zero schedule slots. What should the control do?", ["Be unavailable until a slot is available", "Collect signatures without cost", "Declare candidacy instead"], "A"),
 ("03", "An eligible citizen selects Review your candidacy. What happens?", ["Immediately files", "Spends one slot", "Opens Elections for inspection"], "C"),
 ("04", "A candidate selects Open campaign headquarters. What indicates success?", ["A new declaration", "Elections and a visible campaign destination", "One fewer schedule slot"], "B"),
 ("05", "A citizen clicks Build local relationships. What is the immediate effect?", ["Open Stories", "Spend one slot and gain recognition", "Open the cabinet"], "A"),
 ("06", "A governor with an allocation, below staff limit, hires one staffer. What is the immediate state change?", ["Current slots instantly increase by one", "Salary is instantly deducted", "Staff count increases by one; salary is quarterly"], "C"),
 ("07", "A staff dismissal changes maximum slots from 5 to 4 while remaining slots are 5. What remains?", ["5", "4", "3"], "B"),
 ("08", "The schedule shows 3 / 4. How many actions are available?", ["3", "1", "4"], "A"),
 ("09", "An already closed inbox item is submitted again. What should happen?", ["Reward is applied again", "Item reopens", "No repeat processing"], "C"),
 ("10", "A former official has no office allocation and zero staff. Which staffing controls are available?", ["Hire only", "Neither hire nor dismissal", "Both"], "B"),
 ("11", "A never-elected private citizen has no current office. Which screen variant applies?", ["Citizen workspace", "Executive workspace", "Former-officeholder workspace"], "A"),
 ("12", "An office uses only a filing fee. A signature-drive handler is invoked. What should occur?", ["Signatures count toward the fee", "Fee is waived", "Explain that the office uses a fee, not signatures"], "C"),
]

def grade(raw):
    # Reject prose, duplicate keys, missing answers, extra cases and invalid options.
    def unique(pairs):
        out = {}
        for key, value in pairs:
            if key in out:
                raise ValueError("duplicate key")
            out[key] = value
        return out
    obj = json.loads(raw, object_pairs_hook=unique)
    expected = {row[0]: row[3] for row in CASES}
    if not isinstance(obj, dict) or set(obj) != set(expected):
        raise ValueError("missing or extra case IDs")
    if any(not isinstance(v, str) or v not in ("A", "B", "C") for v in obj.values()):
        raise ValueError("invalid option")
    correct = sum(obj[k] == v for k, v in expected.items())
    return correct, len(expected), {k: obj[k] == v for k, v in expected.items()}

# %%
@kbench.task(name="republic-office-reasoning-v1")
def office_reasoning(llm) -> float:
    """Fixed-answer evaluation of role-aware Office interactions and resource rules."""
    questions = "\n".join(
        case_id + ". " + question + "\n" + "\n".join(
            letter + ". " + option for letter, option in zip("ABC", options)
        )
        for case_id, question, options, _ in CASES
    )
    prompt = RULES + "\nApply only these rules. Return one JSON object mapping all 12 case IDs to A, B, or C. No markdown or explanation.\n" + questions
    response = llm.prompt(prompt)
    try:
        correct, total, results = grade(response.strip())
    except (ValueError, TypeError, AttributeError) as exc:
        print("Invalid output format:", type(exc).__name__)
        kbench.assertions.assert_true(False, expectation="Return complete valid JSON")
        return 0.0
    print(json.dumps({"schema": 1, "kind": "republic-office-reasoning-v1", "correct": correct, "total": total, "cases": results}, sort_keys=True))
    return correct / total

# %%
office_reasoning.run(kbench.llm)
