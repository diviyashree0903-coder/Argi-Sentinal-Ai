import { Legal } from "@/components/legal";

export const metadata = { title: "Terms of use" };

export default function Terms() {
  return (
    <Legal title="Terms of use">
      <p>By using AgriSentinel AI you agree to these terms.</p>
      <h2>Decision support, not diagnosis</h2>
      <p>Assessments, AI scan results, risk estimates and recommendations are decision aids. They can be wrong. Verify conditions in the field and consult qualified agricultural experts before applying pesticides, fertilizers or making significant decisions.</p>
      <h2>No dosage advice</h2>
      <p>The platform does not provide pesticide or fertilizer dosage instructions. Follow product labels, local regulations and expert advice.</p>
      <h2>Simulated data</h2>
      <p>Demo accounts and features marked &quot;Simulated&quot; or &quot;Demo Data&quot; use synthetic data for demonstration only.</p>
      <h2>Acceptable use</h2>
      <p>Do not upload content you do not have rights to, attempt to access other users&apos; farms, or interfere with the service.</p>
    </Legal>
  );
}
