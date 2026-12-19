// One-time layout seed. IDs inside each group are the existing SQL field IDs.
export function leaseGroups() {
  const groups = [];
  function add(id, label, fields = [], parent = null, condition = null, repeat = null) {
    groups.push({ id, label, parent, condition, repeat, fields: repeat ? [repeat, ...fields] : fields });
  }
  const address = prefix => ["Address1", "Address2", "City", "State", "Zipcode"].map(k => prefix + " " + k);
  add("transaction", "Transaction information", ["Matter Number", "Date Signed", "Preparer is Attorney"]);
  for (const [id, role, name] of [["landlords","Lessor","Landlords"], ["tenants","Lessee","Tenants"]]) {
    add(id, name, [role + " Name", role + " Type", "This " + role + " is Client"],
      null, null, role + " Information");
    add(id + ".address", "Notice address", address(role), id);
    add(id + ".entity", "Entity details", [role + " Entity Description"], id, [role + " Type", "Entity"]);
    add(id + ".signers", "Authorized signatories",
      ["Signer for " + role + " Entity", "Title of Signer for " + role + " Entity"],
      id, [role + " Type", "Entity"], "Signer for " + role + " Entity Information");
  }
  add("landlords.individual", "Individual landlord", ["Lessor Marital Status"],
    "landlords", ["Lessor Type","Individual"]);
  add("landlords.spouse", "Spouse information", ["Include Spouse on Lease", "Lessor Spouse Name", "Lessor Gender"],
    "landlords.individual", ["Lessor Marital Status","Married"]);
  add("guaranty", "Guaranty", ["Include Guaranty Agreement"]);
  add("guarantors", "Guarantors", ["Guarantor Name"], "guaranty",
    ["Include Guaranty Agreement",true], "Guarantor Information");
  add("guaranty.limit", "Guaranty limits", ["Include Maximum Guaranty Amount", "Maximum Guaranty Amount",
    "Guaranteed Amount Reduced by Rent Paid"], "guaranty", ["Include Guaranty Agreement",true]);
  add("premises", "Premises", ["Property Address", "County of Property", "State of Property",
    "Is a Multi-Tenant Property", "Include Project Name", "Project Name", "Legal Description on Exhibit", "Legal Description"]);
  add("premises.use", "Use and restrictions", ["Permitted Use of Leased Premises", "Include Healthcare Tenant Provisions",
    "Include Exclusive Lessee Parking", "Include Lessor Approved Signage etc", "Include Property Rules and Regulations",
    "Allow Subletting and Assignment to Certain Parties"], "premises");
  add("premises.association", "Association and covenants", ["Leased Premises has POA or Covenants", "POA Dues Paid By"], "premises");
  add("term", "Lease term", ["Possession Date", "Commencement Date Type", "Commencement Date",
    "Number of Days between Possession and Commencement", "Number of Days between Possession and Outside Date",
    "Term Length", "Termination Date"]);
  add("rent", "Base rent", ["Rent Type", "Base Rent Amount"]);
  add("rent.schedule", "Rent schedule", [], "rent", ["Rent Type","Scheduled rent changes (inserts table)"]);
  add("payments", "Rent payments and fees", ["Rent Received By", "Late Fee", "Dishonored Check Fee"]);
  add("payments.address", "Payment address", address("Payment"), "payments", ["Rent Received By","Cash/Check"]);
  add("deposit", "Security deposit");
  add("expenses", "Operating expenses", ["Include Tenant Proportionate Share of Expenses",
    "Lessee's Initial Proportionate Share", "Include Applicable Minimum Occupancy Rate", "Applicable Minimum Occupancy Rate",
    "Property has Common Area Maintenance"]);
  add("expenses.cam", "Common area maintenance", ["Party Responsible for Common Area Maintenance",
    "Lessee's Initial Monthly CAM"], "expenses", ["Property has Common Area Maintenance",true]);
  add("expenses.taxes", "Real estate taxes", ["Responsibility for Real Estate Taxes", "Base Tax Year",
    "Lessee's Initial Monthly Real Estate Taxes"], "expenses");
  add("maintenance", "Maintenance, services and repairs", ["Party Responsible for Building Services",
    "Party Responsible for Janitorial Services", "Party Responsible for Telecommunications Services",
    "Number of Days to Restore Premises after Casualty"]);
  add("improvements", "Alterations and improvements", ["Include Lessor Alterations to Leased Premises",
    "Include Lessee Alterations to Leased Premises", "Include Lessee Improvement Allowance", "Amount of Lessee Improvement Allowance"]);
  add("improvements.plans", "Landlord work plans", ["Final Plans to be agreed upon later",
    "Days to agree upon plans and specifications"], "improvements", ["Include Lessor Alterations to Leased Premises",true]);
  add("insurance", "Insurance", ["Responsibility for Property Insurance", "Base Policy Year for Property Insurance",
    "Lessee's Initial Monthly Property Insurance", "Tenant Insurance Per Occurrence Limit", "Tenant Insurance Aggregate Limit"]);
  add("renewal", "Renewal options", ["Include Option to Extend Term"]);
  add("renewal.terms", "Extension terms", ["Number of Options to Add to Term", "Number of Additional Terms Under Option to Extend",
    "Length of Additional Terms Under Option to Extend", "Extension Term Rent Type"], "renewal", ["Include Option to Extend Term",true]);
  add("purchase", "Purchase rights", ["Include Option to Purchase", "Include Right of First Refusal"]);
  add("purchase.terms", "Purchase terms", ["Option to Purchase Type", "Option to Purchase Exercise Price",
    "Lessee Given a Credit for Base Rent Paid", "Credit as Percentage of Base Rent"], "purchase", ["Include Option to Purchase",true]);
  add("brokers", "Brokers", ["Lease Brokers", "Lessor's Broker", "Landlord Broker Compensated By",
    "Lessee's Broker", "Tenant Broker Compensated By"]);
  add("attorney", "Attorney information", ["Attorney Initials", "Attorney Name", "Attorney Bar Number",
    "Attorney Firm Name", "Attorney Phone Number", "Attorney Facsimile Number", "Attorney Email Address",
    "Include Identification of Represented Party", "Include Conflict of Interest Waiver"]);
  add("attorney.address", "Firm address", address("Attorney Firm"), "attorney");
  return groups;
}
