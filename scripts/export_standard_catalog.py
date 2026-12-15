"""Export the public, fictional HVAC catalog from versioned clause records."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "leaseforms/clauses/maintenance/maintenance-capital-recovery-clauses.json"
FIXTURES = ROOT / "tests/fixtures/crelease/capital-replacement/results.json"
TARGET = ROOT / "standard/catalog.generated.json"


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def main():
    source = {item["id"]: item for item in load(SOURCE)["versions"]}
    examples = load(FIXTURES)
    variants = []
    for slug, name, key, description, explanation in [
        ("direct-reimbursement", "Direct reimbursement", "direct-amortized",
         "Landlord replaces and pays up front. Tenant reimburses eligible installments directly.",
         "The tenant reimburses the landlord directly for eligible HVAC replacement costs. "
         "The clause version determines how installments are calculated and whether they continue into an extension."),
        ("operating-expense-recovery", "Operating expense recovery", "operating-expenses",
         "Landlord pays up front and recovers eligible installments through the selected expense pool.", ""),
        ("replacement-responsibility", "Replacement responsibility", "landlord-pays",
         "The lease identifies who performs HVAC work and who pays the replacement invoice.", ""),
    ]:
        slots = examples[key]["clauseInstances"]
        item = next(i for i in slots if i["slotId"] == (
            "feature-hvac" if key == "landlord-pays" else "capital-recovery-hvac"))
        current = source[item["clauseVersionId"]]
        versions = []
        for record in reversed(list(source.values())):
            if record["variantId"] != current["variantId"]:
                continue
            is_current = record["id"] == current["id"]
            if is_current:
                preview = item["renderedText"]
            else:
                preview = record["text"].format(
                    feature="HVAC systems", pool="Operating Expenses", months=120,
                    exception=" For this replacement only, the eligible installment may be included despite any capital-cost exclusion in Operating Expenses.",
                )
            versions.append({
                "id": record["id"], "number": record["id"].split("@")[-1],
                "status": record["status"], "current": is_current, "text": record["text"],
                "preview": preview, "previewBasis": "assembled-fixture" if is_current else "historical-illustration",
            })
        alternatives = []
        if key == "landlord-pays":
            alternatives = [
                {"label": label, "text": next(i["renderedText"] for i in examples[fixture]["clauseInstances"]
                                              if i["slotId"] == "feature-hvac")}
                for label, fixture in [("Landlord pays", "landlord-pays"), ("Tenant pays contractor", "tenant-pays")]
            ]
        variants.append({"slug": slug, "title": name, "description": description,
                         "explanation": explanation, "familyId": current["familyId"],
                         "versions": versions, "alternatives": alternatives})
    TARGET.parent.mkdir(exist_ok=True)
    TARGET.write_text(json.dumps(variants, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
