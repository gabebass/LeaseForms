import type { Version } from "@/standard/catalog";

const replacementCost = 24_000;
const usefulLifeMonths = 120;
const monthsRemaining = 36;
const extensionMonths = 60;
const installment = replacementCost / usefulLifeMonths;
const monthsWithExtension: Record<string, number> = {
  "leaseforms.maintenance.direct-capital-recovery@2": monthsRemaining,
  "leaseforms.maintenance.direct-capital-recovery@3": monthsRemaining + extensionMonths,
  "leaseforms.maintenance.direct-capital-recovery@4": monthsRemaining + extensionMonths,
  "leaseforms.maintenance.direct-capital-recovery@5": monthsRemaining + extensionMonths,
};
const dollars = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0,
});

export default function WorkedExample({ versions }: { versions: Version[] }) {
  const illustrated = versions.filter(({ id }) => Object.hasOwn(monthsWithExtension, id));
  if (!illustrated.length) return null;
  const scenarios = [
    { label: "Lease expires without an extension", months: () => monthsRemaining },
    { label: "Lease is extended for five years", months: (id: string) => monthsWithExtension[id] },
  ];

  return <div id="worked-example" className="worked-example">
    <p>For ordinary replacement, assume a {dollars.format(replacementCost)} net HVAC cost, a ten-year useful life, and three full years
      remaining once installments begin. The scheduled installment is {dollars.format(installment)} per month.</p>
    <table aria-label="Total tenant reimbursement by lease outcome">
      <thead><tr><th scope="col">Lease outcome</th>{illustrated.map(({ id, number }) =>
        <th scope="col" key={id}>v{number} total</th>)}</tr></thead>
      <tbody>{scenarios.map((scenario) =>
        <tr key={scenario.label}><th scope="row">{scenario.label}</th>{illustrated.map(({ id }) => {
          const months = scenario.months(id);
          return <td key={id}><strong>{dollars.format(installment * months)}</strong><br />{months} months</td>;
        })}</tr>
      )}</tbody>
    </table>
    <p className="muted">The monthly installment stays the same. Any remaining balance stays unbilled when the lease ends.</p>
  </div>;
}
