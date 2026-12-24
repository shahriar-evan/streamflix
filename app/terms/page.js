import InfoPage from '../../components/InfoPage'
import { CONTACT_EMAIL, SITE_NAME } from '../../lib/site'

export const metadata = {
  title: 'Terms', alternates: { canonical: '/terms' },
  description: `The rules for using ${SITE_NAME} and buying the Pro pass.`,
}

export default function Terms() {
  return (
    <InfoPage title="Terms" meta="Last updated 25 December 2026">
      <h2>Using the site</h2>
      <p>{SITE_NAME} is free to use. Don&apos;t attack it, overload it or copy its content in bulk.</p>
      <h2>Scores and schedules</h2>
      <p>We can&apos;t promise that scores, times and results are complete or correct. Don&apos;t rely on them for betting or other money decisions.</p>
      <h2>Video and links</h2>
      <p>Video belongs to the channels that publish it, and their rules apply. They can stop or block a video at any time. We don&apos;t control the sites we link to.</p>
      <h2>Pro</h2>
      <ul>
        <li>Pro removes {SITE_NAME}&apos;s own adverts for 7 days from payment. It does not remove adverts inside other services&apos; video.</li>
        <li>It is a one-time payment and does not renew.</li>
        <li>It works in the browser you paid in. Clearing that browser&apos;s data removes it.</li>
        <li>Pro is not a subscription to any TV channel and does not unlock any match.</li>
        {CONTACT_EMAIL && <li>If you paid and Pro did not start, email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> with your payment reference.</li>}
      </ul>
      <h2>Changes</h2>
      <p>We may change the site or these terms. The date above shows the latest version.</p>
    </InfoPage>
  )
}
