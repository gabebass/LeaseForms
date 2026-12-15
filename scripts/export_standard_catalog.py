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
         "Landlord pays up front and recovers eligible installments through the selected expense pool.",
         "The landlord pays for the HVAC replacement. If the lease allows this cost in Operating Expenses, "
         "the tenant pays its share of each eligible installment through Operating Expenses.\n\n"
         "Assume a $24,000 eligible net cost, 120 monthly installments, and a 25% tenant share. "
         "The landlord includes $200 per eligible month in the pool. The tenant pays $50 a month, or $1,800 over "
         "36 eligible months. In v2, the 120 months represent an assumed ten-year useful life. "
         "In the v1 preview, 120 months is the stated amortization period."),
        ("replacement-responsibility", "Replacement responsibility", "landlord-pays",
         "The lease identifies who performs HVAC work and who pays the replacement invoice.",
         "Assume a $24,000 HVAC contractor invoice for an ordinary replacement. "
         "The landlord arranges the replacement in both options.\n\n"
         "Landlord pays. The landlord pays the contractor, and the tenant pays $0 toward ordinary replacement. "
         "The tenant neglect qualifier applies if tenant neglect or omission necessitates replacement.\n\n"
         "Tenant pays contractor. The tenant pays the full $24,000 directly to the contractor."),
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
            alternatives = []
            if key == "landlord-pays":
                option_text = (
                    {fixture: next(i["renderedText"] for i in examples[fixture]["clauseInstances"]
                                   if i["slotId"] == "feature-hvac")
                     for fixture in ("landlord-pays", "tenant-pays")}
                    if is_current else examples["historicalReplacementExamples"][record["id"]]
                )
                alternatives = [
                    {"label": label, "text": option_text[fixture]}
                    for label, fixture in [("Landlord pays", "landlord-pays"), ("Tenant pays contractor", "tenant-pays")]
                ]
                preview = option_text["landlord-pays"]
            elif is_current:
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
                "alternatives": alternatives,
            })
        variants.append({"slug": slug, "title": name, "description": description,
                         "explanation": explanation, "familyId": current["familyId"],
                         "versions": versions})
    TARGET.parent.mkdir(exist_ok=True)
    TARGET.write_text(json.dumps(variants, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
