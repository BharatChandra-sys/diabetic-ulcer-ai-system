import { Link } from 'react-router-dom'
import LegalPage from '../components/LegalPage'

const contact = <Link to="/contact" className="font-semibold text-brand hover:underline">contact page</Link>

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="29 November 2026"
      summary={[
        'We collect your account details, the photos you scan and their results, and the health details you choose to enter.',
        'We use them to give you results, keep your history and produce reports. We do not sell your data.',
        'A photo is used to improve our AI only if you allow it on that result, and never with your name or email.',
        'You can ask us to delete your data at any time from the contact page.',
      ]}
      sections={[
        ['Who we are', <>
          <p>UlcerTrace is a web app that helps people with diabetes screen photos of their feet for signs of foot ulcers and track changes over time. This policy explains what data we collect and how we use it. Questions can be sent from our {contact}.</p>
        </>],
        ['What we collect', <>
          <ul>
            <li><strong>Account details:</strong> your name and email address. If you sign in with Google, we also receive your Google profile name and picture.</li>
            <li><strong>Scans:</strong> the photos you upload, and the results we produce (risk level, risk score, heatmap, explanation and recommendations).</li>
            <li><strong>Health details you choose to enter:</strong> age, BMI, blood sugar, years with diabetes and signs of infection. These are remembered on your device to pre-fill forms, and sent with a scan or health check to calculate your result.</li>
            <li><strong>Feedback:</strong> your answers to “Was this result right?”, and whether you allow a photo to be used for training.</li>
            <li><strong>Messages:</strong> what you send through the contact form.</li>
            <li><strong>Technical data:</strong> basic request logs (such as IP address and time) that we use to keep the service secure and working.</li>
          </ul>
        </>],
        ['How we use it', <>
          <ul>
            <li>To analyse your photos and show your results, history, trends and PDF reports.</li>
            <li>To answer your messages and requests.</li>
            <li>To keep the service secure and fix problems.</li>
            <li>To improve our AI, only as described in the next section.</li>
          </ul>
          <p>We do not sell your data or use it for advertising.</p>
        </>],
        ['Improving our AI', <>
          <p>After a result, you can choose to let us use that photo to train and improve our AI. This is off unless you turn it on, and applies only to that photo. Photos used for training are stored without your name or email, together with the label you and your clinician confirmed.</p>
          <p>You can turn this off at any time on the result page; the photo will not be used for future training. Models trained before you turned it off cannot be “un-trained”.</p>
        </>],
        ['Services we use', <>
          <p>We rely on trusted providers to run UlcerTrace. They process data on our behalf:</p>
          <ul>
            <li>Google Firebase — sign-in and account security</li>
            <li>Vercel — hosting the website</li>
            <li>Render — running our server and AI</li>
            <li>Neon — our database</li>
            <li>Kaggle (Google) — private training of our AI, only for photos you allowed</li>
            <li>Google Fonts — fonts used on the website</li>
          </ul>
          <p>These services may store data in other countries, including the United States.</p>
        </>],
        ['How long we keep data', <>
          <p>We keep your account, scans and results for as long as your account exists, so your history stays available. When you ask us to delete your data, we delete it from our systems within 30 days, except where we must keep something for legal reasons.</p>
        </>],
        ['Your choices and rights', <>
          <ul>
            <li>See, correct or download your data, or ask us to delete it, using the {contact}.</li>
            <li>Turn training use on or off for each photo on its result page.</li>
            <li>Clear the health details saved on your device by signing out.</li>
          </ul>
          <p>Depending on where you live, you may have further rights under local data-protection law. We will respond to requests within 30 days.</p>
        </>],
        ['Security', <>
          <p>Data is sent over encrypted connections (HTTPS), and access to our systems is limited. No online service can be completely secure, so please use a strong password and keep it private.</p>
        </>],
        ['Children', <>
          <p>UlcerTrace is intended for adults aged 18 and over. A parent or guardian should manage use for anyone younger.</p>
        </>],
        ['Changes to this policy', <>
          <p>If we change this policy, we will update the date at the top. For significant changes we will let you know in the app.</p>
        </>],
      ]}
    />
  )
}
