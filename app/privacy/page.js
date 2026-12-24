import InfoPage from '../../components/InfoPage'
import { CONTACT_EMAIL, SITE_NAME } from '../../lib/site'

export const metadata = {
  title: 'Privacy policy', alternates: { canonical: '/privacy' },
  description: `What data ${SITE_NAME} uses, why, and which other services are involved.`,
}
const A = ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>

export default function Privacy() {
  return (
    <InfoPage title="Privacy policy" meta="Last updated 25 December 2026">
      <p>{SITE_NAME} has no user accounts. You can use the site without giving us your name or email.</p>
      <h2>Kept in your browser</h2>
      <ul>
        <li>Your settings: volume, favourites, chosen country and whether you have seen the opening screen.</li>
        <li>Your Pro status and, if you typed one, the mobile number you used at checkout, so you don&apos;t have to type it again.</li>
        <li>A cookie that proves you bought Pro. It contains no name or phone number and ends with your pass.</li>
      </ul>
      <p>Clearing this site&apos;s data in your browser removes all of it, including an active Pro pass.</p>
      <h2>Country</h2>
      <p>Our hosting provider estimates your country from your IP address. We use it to show broadcasters and videos available where you are, and don&apos;t store it.</p>
      <h2>Payments</h2>
      <p>If you buy Pro, we send your mobile number and the amount to ShadhinPay, our payment provider. You then pay on bKash or Stripe. Your PIN, OTP and card details go to them, never to us. ShadhinPay, bKash and Stripe keep payment records under their own policies.</p>
      <h2>Adverts</h2>
      <p>The website uses Google AdSense and the Android app uses Google AdMob. Google and its partners may use cookies or device identifiers to show and measure adverts, including adverts based on your earlier visits to this and other websites.</p>
      <ul>
        <li>Turn off personalised adverts in <A href="https://myadcenter.google.com/">Google My Ad Center</A>.</li>
        <li>Read <A href="https://policies.google.com/technologies/partner-sites">how Google uses data from sites that use its services</A>.</li>
      </ul>
      <h2>Video and images from others</h2>
      <p>Playing a video connects your browser to the service that hosts it, such as YouTube or a TV channel. Team logos load from sports data providers. They receive your IP address and may set their own cookies. YouTube video is covered by the <A href="https://policies.google.com/privacy">Google Privacy Policy</A> and the <A href="https://www.youtube.com/t/terms">YouTube Terms of Service</A>.</p>
      <h2>Server logs</h2>
      <p>The site is hosted by Vercel, which records technical request data such as IP address, time and page to run and protect the service.</p>
      <h2>Children</h2>
      <p>{SITE_NAME} is not aimed at children under 13, and we don&apos;t knowingly collect their data.</p>
      <h2>Changes and questions</h2>
      <p>If this policy changes, we update this page and its date.{CONTACT_EMAIL && <> Questions or requests about your data: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</>}</p>
    </InfoPage>
  )
}
