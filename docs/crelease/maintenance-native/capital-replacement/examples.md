# HVAC capital replacement examples

Each fictional case keeps routine maintenance and repairs with the tenant. The landlord performs HVAC replacement in all four options. The invoice payer and recovery election determine the replacement and recovery clauses.

CAM has its own capital-cost exclusion in these examples. The separate Operating Expenses pool also generally excludes capital costs, with a confirmed, HVAC-specific exception for the operating-expense example. That exception does not change the CAM pool.

## Landlord performs and pays

[Input](../../../../tests/fixtures/crelease/capital-replacement/landlord-pays.input.json)

> HVAC systems. Tenant shall perform and pay for routine maintenance. Tenant shall perform and pay for repairs. Landlord shall perform and pay for replacement when necessary. The invoice payer bears that cost without reimbursement or pass-through under this Lease, subject to the express Tenant neglect provisions of this section.


## Landlord performs and tenant pays directly

[Input](../../../../tests/fixtures/crelease/capital-replacement/tenant-pays.input.json)

> HVAC systems. Tenant shall perform and pay for routine maintenance. Tenant shall perform and pay for repairs. Landlord shall perform replacement when necessary. Tenant shall pay the contractor directly. The invoice payer bears that cost without reimbursement or pass-through under this Lease, subject to the express Tenant neglect provisions of this section.


## Landlord pays and tenant reimburses useful-life installments

[Input](../../../../tests/fixtures/crelease/capital-replacement/direct-amortized.input.json)

> HVAC systems. Tenant shall perform and pay for routine maintenance. Tenant shall perform and pay for repairs. Landlord shall perform and pay for replacement when necessary.

> HVAC systems replacement reimbursement. Landlord shall amortize the invoiced replacement cost actually paid by Landlord, less warranty proceeds, insurance proceeds, rebates, and other credits or reimbursements attributable to the replacement, in equal monthly installments without interest over the replacement item’s estimated useful life determined in accordance with United States generally accepted accounting principles (GAAP). Amortization begins with the first full calendar month after the item is placed in service. Tenant shall pay only installments attributable to full calendar months within the initial term, due with Base Rent for each such month. Expiration or earlier termination does not shorten the amortization period or accelerate the unpaid balance. No installments carry into an extension. The cost is recoverable only through these installments and is excluded from CAM and Operating Expenses.


## Landlord pays and recovers through Operating Expenses

[Input](../../../../tests/fixtures/crelease/capital-replacement/operating-expenses.input.json)

> HVAC systems. Tenant shall perform and pay for routine maintenance. Tenant shall perform and pay for repairs. Landlord shall perform and pay for replacement when necessary.

> HVAC systems replacement recovery. Landlord shall amortize the invoiced replacement cost actually paid by Landlord, less warranty proceeds, insurance proceeds, rebates, and other credits or reimbursements attributable to the replacement, in equal monthly installments without interest over the replacement item’s estimated useful life determined in accordance with United States generally accepted accounting principles (GAAP). Amortization begins with the first full calendar month after the item is placed in service. Landlord may include in Operating Expenses only the installments attributable to full calendar months within the lease term. Tenant shall pay only its allocable share of those installments under the Operating Expenses provision. Expiration or earlier termination does not shorten the amortization period or accelerate the unpaid balance. Landlord shall recover the cost only through this pool, with no direct reimbursement or duplicate charge through another expense pool. For this replacement only, the eligible installment may be included despite any capital-cost exclusion in Operating Expenses.


## Illustration with three years remaining

Assume a replacement has a $24,000 eligible net cost, a ten-year estimated useful life, and 36 full billable months left after it is placed in service. The straight-line installment is $200 a month. Under direct reimbursement the tenant pays $7,200 over the 36 months. Under Operating Expenses the pool receives the same $200 per eligible month, and a tenant with a 25% share pays $50 per month, or $1,800 over 36 months. The lease-end balance is not accelerated. The ten-year useful life and 25% expense share are illustrative facts.

## Conflict probe using the excluded CAM pool

[Input](../../../../tests/fixtures/crelease/capital-replacement/cam-conflict.input.json)

**Blocked.** The selected recovery route is subject to a CAM capital-cost exclusion. An express exception for this feature is required.

The [machine-readable results](../../../../tests/fixtures/crelease/capital-replacement/results.json) contain the actual clause instances, decision links and pool findings. All language remains draft.
