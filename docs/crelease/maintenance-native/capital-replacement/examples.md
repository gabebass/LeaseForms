# HVAC capital replacement examples

Each fictional case keeps routine maintenance and repairs with the tenant. The landlord performs HVAC replacement in all four options. The invoice payer and recovery election determine the replacement and recovery clauses. Replacement responsibility v3 keeps the express Tenant neglect qualifier when the landlord pays the invoice. The tenant-paid option assigns the invoice directly to the tenant regardless of the reason for replacement.

CAM has its own capital-cost exclusion in these examples. The separate Operating Expenses pool also generally excludes capital costs, with a confirmed, HVAC-specific exception for the operating-expense example. That exception does not change the CAM pool.

## Landlord performs and pays

[Input](../../../../tests/fixtures/crelease/capital-replacement/landlord-pays.input.json)

> HVAC systems. Tenant shall perform and pay for routine maintenance. Tenant shall perform and pay for repairs. Landlord shall perform and pay for replacement when necessary. The invoice payer bears that cost without reimbursement or pass-through under this Lease, subject to the express Tenant neglect provisions of this section.


## Landlord performs and tenant pays directly

[Input](../../../../tests/fixtures/crelease/capital-replacement/tenant-pays.input.json)

> HVAC systems. Tenant shall perform and pay for routine maintenance. Tenant shall perform and pay for repairs. Landlord shall perform replacement when necessary. Tenant shall pay the contractor directly. The invoice payer bears that cost without reimbursement or pass-through under this Lease.


## Landlord pays and tenant reimburses useful-life installments

[Input](../../../../tests/fixtures/crelease/capital-replacement/direct-amortized.input.json)

> HVAC systems. Tenant shall perform and pay for routine maintenance. Tenant shall perform and pay for repairs. Landlord shall perform and pay for replacement when necessary.

> HVAC systems replacement reimbursement. Landlord shall amortize the invoiced replacement cost actually paid by Landlord, less warranty proceeds, insurance proceeds, rebates, and other credits or reimbursements attributable to the replacement, in equal monthly installments without interest over the replacement item’s estimated useful life determined in accordance with United States generally accepted accounting principles (GAAP). Amortization begins with the first full calendar month after the item is placed in service. Tenant shall pay only the scheduled installments attributable to full calendar months within the Term, including any renewal or extension of this Lease that takes effect. Each installment is due with Base Rent for the applicable month. The amortization schedule continues without adjustment during any such renewal or extension. Upon expiration or earlier termination of this Lease, no further installments shall accrue, and the remaining unamortized balance shall not become due. The cost is recoverable only through these installments and is excluded from CAM and Operating Expenses.
>
> Despite the installment and recovery limits above, if replacement is necessitated by the neglect or omission of Tenant or of any person for whom Tenant is responsible under the Tenant neglect provisions of this section, Tenant shall reimburse Landlord directly for the full invoiced replacement cost actually paid by Landlord, net of the proceeds, credits and reimbursements described above. Landlord shall credit against that amount all installments Tenant has already paid for the same replacement and shall cease billing installments for that replacement. Tenant shall pay the remaining balance within thirty (30) days after receiving a copy of the replacement invoice, evidence of Landlord’s payment, and Landlord’s itemized statement. The statement shall identify the neglect or omission that necessitated the replacement and show the calculation of the balance due, including all applicable proceeds, credits and reimbursements and all installments Tenant has already paid for the same replacement.


## Landlord pays and recovers through Operating Expenses

[Input](../../../../tests/fixtures/crelease/capital-replacement/operating-expenses.input.json)

> HVAC systems. Tenant shall perform and pay for routine maintenance. Tenant shall perform and pay for repairs. Landlord shall perform and pay for replacement when necessary.

> HVAC systems replacement recovery. Landlord shall amortize the invoiced replacement cost actually paid by Landlord, less warranty proceeds, insurance proceeds, rebates, and other credits or reimbursements attributable to the replacement, in equal monthly installments without interest over the replacement item’s estimated useful life determined in accordance with United States generally accepted accounting principles (GAAP). Amortization begins with the first full calendar month after the item is placed in service. Landlord may include in Operating Expenses only the installments attributable to full calendar months within the lease term. Tenant shall pay only its allocable share of those installments under the Operating Expenses provision. Expiration or earlier termination does not shorten the amortization period or accelerate the unpaid balance. Landlord shall recover the cost only through this pool, with no direct reimbursement or duplicate charge through another expense pool. For this replacement only, the eligible installment may be included despite any capital-cost exclusion in Operating Expenses.
>
> Despite the installment and recovery limits above, if replacement is necessitated by the neglect or omission of Tenant or of any person for whom Tenant is responsible under the Tenant neglect provisions of this section, Tenant shall reimburse Landlord directly for the full invoiced replacement cost actually paid by Landlord, net of the proceeds, credits and reimbursements described above. Landlord shall credit against that amount all installments Tenant has already paid for the same replacement and shall cease billing installments for that replacement. Landlord shall remove the cost from Operating Expenses and adjust previously billed charges to prevent duplicate recovery. Tenant shall pay the remaining balance within thirty (30) days after receiving a copy of the replacement invoice, evidence of Landlord’s payment, and Landlord’s itemized statement. The statement shall identify the neglect or omission that necessitated the replacement and show the calculation of the balance due, including all applicable proceeds, credits and reimbursements and all installments Tenant has already paid for the same replacement.


## Illustration with three years remaining

Assume an HVAC replacement has a $24,000 eligible net cost, a ten-year estimated useful life, and 36 full billable months remaining once installments begin. The straight-line installment is $200 a month.

| Lease outcome | Direct reimbursement v3 |
| --- | --- |
| Lease expires without an extension | Tenant pays $7,200 over 36 months. |
| Lease is extended for five years | Tenant pays $200 a month for 60 more months, or $19,200 over all 96 months. |

The ten-year schedule continues at $200 a month. No further installments accrue after the Term ends and the remaining balance does not become due. Under v2 the tenant pays $7,200 in either case because installments stop at the end of the initial term.

Under the Operating Expenses example, a tenant with a 25% share pays $50 per eligible month, or $1,800 over the same first 36 months.

## Illustration when tenant neglect causes replacement

Assume a $24,000 net HVAC replacement cost and six installments already paid. The tenant owes the full net replacement cost. Previously paid installments reduce the amount still due.

| Recovery clause | Previously paid | Balance paid directly to landlord | Total tenant cost |
| --- | ---: | ---: | ---: |
| Direct reimbursement v5 | $1,200 (6 × $200) | $22,800 | $24,000 |
| Operating expense recovery v4 at a 25% share | $300 (6 × $50) | $23,700 | $24,000 |

New installments for the replacement stop. Under the operating expense clause, the landlord removes the replacement from Operating Expenses and adjusts prior charges to prevent duplicate recovery.

If the tenant receives the invoice, evidence of payment and the itemized statement on June 1, the respective balance is due July 1. The statement identifies the neglect and shows how the landlord calculated the balance after applying all credits.

## Conflict probe using the excluded CAM pool

[Input](../../../../tests/fixtures/crelease/capital-replacement/cam-conflict.input.json)

**Blocked.** The selected recovery route is subject to a CAM capital-cost exclusion. An express exception for this feature is required.

The [machine-readable results](../../../../tests/fixtures/crelease/capital-replacement/results.json) contain the actual clause instances, decision links and pool findings. All language remains draft.
