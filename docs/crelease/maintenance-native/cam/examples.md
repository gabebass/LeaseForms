# CAM eligibility examples

Building occupancy is intake context. Shared-cost participation and the confirmed billing election determine what LeaseForms renders. The fixtures are fictional.

## Standalone single-tenant property

[Input](../../../../tests/fixtures/crelease/cam/standalone.input.json)

The absence of shared costs is confirmed. The assembler omits the CAM clause. The fixture still carries a separate building operating-expense pool.

## Single-tenant building in a shared park

[Input](../../../../tests/fixtures/crelease/cam/shared-park.input.json)

> Common Area Maintenance. Tenant shall pay as Additional Rent 20% of the costs incurred by Landlord to operate and maintain the private roads, shared parking areas, and shared stormwater facilities serving the premises, subject to the Common Area Maintenance exclusions set out in this Lease.

## Multi-tenant lease with common-area costs in Base Rent

[Input](../../../../tests/fixtures/crelease/cam/multi-tenant-base-rent.input.json)

> Common-area costs included in Base Rent. Base Rent includes the costs of operating and maintaining the common hallways, common restrooms, and shared parking areas serving the premises. Landlord shall not charge Tenant separately for those costs through Common Area Maintenance, Operating Expenses, or any other additional charge.

[Machine-readable results](../../../../tests/fixtures/crelease/cam/results.json) include sources, outcomes, clause versions, and approval status.
