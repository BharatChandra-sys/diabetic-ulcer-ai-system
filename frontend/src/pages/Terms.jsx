import { Link } from 'react-router-dom'
import LegalPage from '../components/LegalPage'

const privacy = <Link to="/privacy" className="font-semibold text-brand hover:underline">privacy policy</Link>
const contact = <Link to="/contact" className="font-semibold text-brand hover:underline">contact page</Link>

export default function Terms() {
  return (
    <LegalPage
      title="Terms of use"
      updated="29 November 2026"
      summary={[
        'UlcerTrace is a screening aid. It does not diagnose and does not replace your doctor.',
        'In an emergency, or if you have fever, spreading redness or severe pain, seek medical care right away.',
        'Only upload photos of yourself, or of someone who has given you permission.',
        'The service is provided as is; results can be wrong.',
      ]}
      sections={[
        ['About these terms', <>
          <p>These terms apply when you use UlcerTrace. By creating an account or using the service, you agree to them and to our {privacy}. If you do not agree, please do not use UlcerTrace.</p>
        </>],
        ['What UlcerTrace is — and is not', <>
          <p>UlcerTrace uses AI to look at photos of feet for signs of diabetic foot ulcers and other wounds, and gives a risk level with general guidance. It is a screening and tracking aid only.</p>
          <ul>
            <li>It does <strong>not</strong> provide a medical diagnosis or treatment.</li>
            <li>It is <strong>not</strong> a substitute for advice from a doctor, nurse or foot-care specialist.</li>
            <li>It has not been reviewed or approved by any medical regulator.</li>
            <li>Results can be wrong: the AI can miss an ulcer or flag something harmless.</li>
          </ul>
          <p>Always follow your care team’s advice, and do not delay seeking care because of a result. In an emergency, call your local emergency number.</p>
        </>],
        ['Who can use it', <>
          <p>You must be 18 or older, or use UlcerTrace with a parent or guardian. You are responsible for keeping your login details safe and for activity on your account.</p>
        </>],
        ['Your photos and content', <>
          <ul>
            <li>Only upload photos of yourself, or of a person who has agreed to it. Do not upload anything unlawful or unrelated to foot health.</li>
            <li>You keep ownership of your photos. You allow us to store and process them to provide the service to you.</li>
            <li>We use a photo to improve our AI only if you allow it on that result, as explained in the {privacy}.</li>
          </ul>
        </>],
        ['Acceptable use', <>
          <p>Do not misuse UlcerTrace — for example by trying to break its security, overload it, copy it automatically, or use it to harm others. We may suspend accounts that do.</p>
        </>],
        ['Availability and changes', <>
          <p>We work to keep UlcerTrace running, but it may sometimes be slow or unavailable. We may change, add or remove features, and update these terms; we will update the date above when we do. Continuing to use the service means you accept the updated terms.</p>
        </>],
        ['No warranty and limits of liability', <>
          <p>UlcerTrace is provided “as is”, without any guarantee that results are accurate or complete. To the extent the law allows, we are not liable for any loss or harm arising from relying on a result instead of seeking professional medical advice. Nothing in these terms limits rights you have under consumer law that cannot be limited.</p>
        </>],
        ['Ending your use', <>
          <p>You can stop using UlcerTrace at any time and ask us to delete your data from the {contact}. We may close accounts that break these terms.</p>
        </>],
        ['Contact', <>
          <p>Questions about these terms? Reach us through the {contact}.</p>
        </>],
      ]}
    />
  )
}
