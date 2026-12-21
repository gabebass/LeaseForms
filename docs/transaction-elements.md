# Transaction Element Library classification inventory

This is the initial migration of 128 existing definitions. Later owner-approved layouts can change the classifications. Consult the active layout for current settings.

| Classification | Count | Meaning |
| --- | ---: | --- |
| Fact | 63 | Describes a party, property or transaction circumstance, including repeating party and signer records. |
| Deal Term | 61 | Records a negotiated value, allocation, option or drafting election. |
| Derived Value | 4 | Represents the result of allocating costs or calculating a share. |

## Classification choices

- The provider status of each lessee is a fact. Including healthcare provisions is a separate deal term.
- Explicit commencement and termination dates are deal terms. The calculated-date branch instead uses the agreed intervals and term length.
- The initial proportionate share and monthly CAM, tax and property insurance estimates represent calculated allocations. Continue to confirm the supplied figures. Classification does not add formulas, change answer sources or override negotiated figures.
- Contact and payment addresses are facts. The rent payment method is a deal term.

The identifiers below are the existing SQL field IDs. No renaming of stored answers is required.

## Facts

- Matter Number
- Date Signed
- Preparer is Attorney
- Lessors
- Lessor Name
- Lessor Type
- This Lessor is Client
- Lessor Address1
- Lessor Address2
- Lessor City
- Lessor State
- Lessor Zipcode
- Lessor Entity Description
- Signers for Lessor Entity
- Signer for Lessor Entity
- Title of Signer for Lessor Entity
- Lessor Marital Status
- Lessor Spouse Name
- Lessor Gender
- Lessees
- Lessee Name
- Lessee Type
- Lessee Healthcare Provider
- This Lessee is Client
- Lessee Address1
- Lessee Address2
- Lessee City
- Lessee State
- Lessee Zipcode
- Lessee Entity Description
- Signers for Lessee Entity
- Signer for Lessee Entity
- Title of Signer for Lessee Entity
- Guarantors
- Guarantor Name
- Property Address
- County of Property
- State of Property
- Is a Multi-Tenant Property
- Project Name
- Legal Description
- Leased Premises has POA or Covenants
- Payment Address1
- Payment Address2
- Payment City
- Payment State
- Payment Zipcode
- Property has Common Area Maintenance
- Lease Brokers
- Lessor's Broker
- Lessee's Broker
- Attorney Initials
- Attorney Name
- Attorney Bar Number
- Attorney Firm Name
- Attorney Phone Number
- Attorney Facsimile Number
- Attorney Email Address
- Attorney Firm Address1
- Attorney Firm Address2
- Attorney Firm City
- Attorney Firm State
- Attorney Firm Zipcode

## Deal Terms

- Include Spouse on Lease
- Include Healthcare Tenant Provisions
- Include Guaranty Agreement
- Include Maximum Guaranty Amount
- Maximum Guaranty Amount
- Guaranteed Amount Reduced by Rent Paid
- Include Project Name
- Legal Description on Exhibit
- Permitted Use of Leased Premises
- Include Exclusive Lessee Parking
- Include Lessor Approved Signage etc
- Include Property Rules and Regulations
- Allow Subletting and Assignment to Certain Parties
- POA Dues Paid By
- Possession Date
- Commencement Date Type
- Commencement Date
- Number of Days between Possession and Commencement
- Number of Days between Possession and Outside Date
- Term Length
- Termination Date
- Rent Type
- Base Rent Amount
- Rent Received By
- Late Fee
- Dishonored Check Fee
- Include Tenant Proportionate Share of Expenses
- Include Applicable Minimum Occupancy Rate
- Applicable Minimum Occupancy Rate
- Party Responsible for Common Area Maintenance
- Responsibility for Real Estate Taxes
- Base Tax Year
- Party Responsible for Building Services
- Party Responsible for Janitorial Services
- Party Responsible for Telecommunications Services
- Number of Days to Restore Premises after Casualty
- Include Lessor Alterations to Leased Premises
- Include Lessee Alterations to Leased Premises
- Include Lessee Improvement Allowance
- Amount of Lessee Improvement Allowance
- Final Plans to be agreed upon later
- Days to agree upon plans and specifications
- Responsibility for Property Insurance
- Base Policy Year for Property Insurance
- Tenant Insurance Per Occurrence Limit
- Tenant Insurance Aggregate Limit
- Include Option to Extend Term
- Number of Options to Add to Term
- Number of Additional Terms Under Option to Extend
- Length of Additional Terms Under Option to Extend
- Extension Term Rent Type
- Include Option to Purchase
- Include Right of First Refusal
- Option to Purchase Type
- Option to Purchase Exercise Price
- Lessee Given a Credit for Base Rent Paid
- Credit as Percentage of Base Rent
- Landlord Broker Compensated By
- Tenant Broker Compensated By
- Include Identification of Represented Party
- Include Conflict of Interest Waiver

## Derived Values

- Lessee's Initial Proportionate Share
- Lessee's Initial Monthly CAM
- Lessee's Initial Monthly Real Estate Taxes
- Lessee's Initial Monthly Property Insurance
