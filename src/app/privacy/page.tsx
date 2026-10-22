import { InfoPage } from "@/components/InfoPage";

export const metadata = { title: "Privacy – DaxLab Surveys" };

export default function Privacy() {
  return (
    <InfoPage title="Privacy Policy">
      <p>[DRAFT – have a lawyer review before launch.]</p>
      <p>We collect your email, country, profile answers, IP address and device information to match you to surveys, prevent fraud and pay you. We check your IP address with a fraud-prevention service (proxycheck.io) to detect VPNs and proxies, and use your approximate location to confirm your country. We share limited data with survey partners and payout providers. You can ask us to export or delete your data.</p>
    </InfoPage>
  );
}
