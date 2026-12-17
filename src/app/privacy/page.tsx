import { Legal } from "@/components/legal";

export const metadata = { title: "Privacy policy" };

export default function Privacy() {
  return (
    <Legal title="Privacy policy">
      <p>AgriSentinel AI processes the data you provide to monitor crop health and generate recommendations for your farms.</p>
      <h2>What we collect</h2>
      <p>Account details (name, email, optional mobile, language, state, district); farm boundaries, zones and crop details; sensor readings from devices you register; leaf images you upload; consultation messages; and an audit log of security-relevant actions.</p>
      <h2>How we use it</h2>
      <p>To compute zone assessments, risk estimates and recommendations, to share scans with experts you consult, and to secure your account. We do not sell personal data.</p>
      <h2>Third parties</h2>
      <p>Farm coordinates are sent to the Open-Meteo weather API and, when configured, Copernicus Data Space to retrieve forecasts and satellite imagery. Map tiles are loaded from Esri.</p>
      <h2>Your choices</h2>
      <p>You can update your profile and notification preferences, delete farms, and request account deletion from an administrator.</p>
      <h2>Security</h2>
      <p>Passwords are hashed with bcrypt. Sessions use HTTP-only cookies with short-lived access tokens and rotating refresh tokens.</p>
    </Legal>
  );
}
