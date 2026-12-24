import { notFound } from 'next/navigation'
import InfoPage from '../../components/InfoPage'
import { CONTACT_EMAIL, SITE_NAME } from '../../lib/site'

export const metadata = { title: 'Contact', description: `How to reach ${SITE_NAME}.`, alternates: { canonical: '/contact' } }

export default function Contact() {
  if (!CONTACT_EMAIL) notFound() // set NEXT_PUBLIC_CONTACT_EMAIL to switch this page on
  return (
    <InfoPage title="Contact">
      <p>Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
      <h2>Pro payments</h2>
      <p>Include the date, the amount and the bKash or card payment reference. Never send your PIN, OTP or card number.</p>
      <h2>Wrong score or broken video</h2>
      <p>Send the link to the match page and tell us what you saw.</p>
      <h2>Copyright and rights holders</h2>
      <p>If something on {SITE_NAME} should not be here, send the page link and what you own.</p>
    </InfoPage>
  )
}
