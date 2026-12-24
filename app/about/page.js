import Link from 'next/link'
import InfoPage from '../../components/InfoPage'
import { SITE_NAME } from '../../lib/site'

export const metadata = {
  title: 'About', alternates: { canonical: '/about' },
  description: `What ${SITE_NAME} is, where its scores come from and how it links to official broadcasts.`,
}

export default function About() {
  return (
    <InfoPage title={`About ${SITE_NAME}`}>
      <p>{SITE_NAME} is an independent website for following sport: live scores, fixtures, results and highlights for football, cricket, basketball, ice hockey, American football, MMA and motorsport.</p>
      <h2>Scores</h2>
      <p>Scores, fixtures and cricket commentary come from public sports data feeds and refresh automatically while a match is on. They can be late or wrong, so check the competition&apos;s own website when it matters.</p>
      <h2>Watching matches</h2>
      <p>When an official channel streams a match free on YouTube and allows other sites to show it, the match page plays that video. Otherwise we link to the official broadcaster for your country where we know it. TV Mode offers free channels.</p>
      <p>We don&apos;t host match video, and we don&apos;t get around subscriptions, regional limits or copy protection.</p>
      <h2>How the site is paid for</h2>
      <p>{SITE_NAME} is funded by adverts and by Pro, an optional pass that removes them. See the <Link href="/terms">terms</Link> and <Link href="/privacy">privacy policy</Link>.</p>
      <h2>Names and logos</h2>
      <p>Team, league and channel names and logos belong to their owners and are used only to identify them.</p>
    </InfoPage>
  )
}
