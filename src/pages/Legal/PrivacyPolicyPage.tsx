import { Link } from 'react-router-dom';
import { LEGAL } from '../../config/legal';
import { LegalDocument, LegalSection } from './LegalDocument';

/**
 * Public privacy policy, shown to everyone with no sign-in. The mobile app
 * opens this same page, so there is a single copy to keep accurate. Retention
 * periods come from {@link LEGAL} so they stay in step with the deletion page.
 */
export function PrivacyPolicyPage() {
  const { appName, companyName, privacyEmail } = LEGAL;

  return (
    <LegalDocument title="Privacy Policy" updated={LEGAL.policyLastUpdated}>
      <p>
        {companyName} (“we”, “us”) runs {appName}, a service that connects people looking for a
        home with landlords in Kenya, through our mobile app and this website. This policy explains
        what personal data we collect, why, who sees it, how long we keep it, and the choices you
        have. We handle personal data in line with Kenya’s Data Protection Act, 2019.
      </p>

      <LegalSection title="1. What we collect">
        <p><strong>Information you give us</strong></p>
        <ul>
          <li>
            <strong>Account:</strong> your name, email address, role (tenant or landlord), an
            optional phone number, a profile photo, and a password. We store passwords only in a
            scrambled (hashed) form. If you sign in with Google, we receive your name and email from
            Google.
          </li>
          <li>
            <strong>Phone verification:</strong> if you verify your number, we send a one-time code
            by SMS and record that the number is verified.
          </li>
          <li>
            <strong>Listings (landlords):</strong> the description, photos, videos, price, address
            and map location of a property, and the contact names and phone numbers you choose to
            show.
          </li>
          <li>
            <strong>Verification documents (landlords):</strong> to help keep fake listings off
            {' '}{appName}, we may ask for proof such as a national ID (front and back) or passport,
            a title deed, a land rates receipt, a utility bill, a letter of authority or a tenancy
            agreement. Identity documents and property documents are kept in a private store that
            the public cannot open.
          </li>
          <li>
            <strong>Applications (tenants):</strong> when you apply for a property, the details you
            enter, such as your full name, national ID number, employment status and monthly
            income. These go to the landlord of that property.
          </li>
          <li>
            <strong>Messages:</strong> chats between you and another user, including attachments
            such as photos and voice messages. Messages are end-to-end encrypted: we store them in
            encrypted form and cannot read their content. We can see who wrote to whom and when.
          </li>
          <li>
            <strong>Move-in inspections:</strong> the room-by-room checklist and notes, electricity
            and water meter readings, and the names and signatures of the tenant and the landlord.
          </li>
          <li>
            <strong>Reviews, reports and checks:</strong> reviews you write, reports you make about
            a listing or a person, and answers you give when asked whether a listing is genuine.
          </li>
        </ul>

        <p><strong>Information collected as you use the service</strong></p>
        <ul>
          <li>
            <strong>Location:</strong> if you allow it, your phone’s location is used to show
            listings near you and, for landlords, to confirm you are at the property. The app asks
            first, and you can switch this off in your phone’s settings.
          </li>
          <li>
            <strong>Activity:</strong> which listings you view, open, save, message about or apply
            for, and your searches. We use this to rank and recommend listings.
          </li>
          <li>
            <strong>Device and technical data:</strong> a push-notification token for your device,
            when you were last active, and standard technical logs kept by our servers and hosting
            providers, such as IP address and request time. In the app, if it crashes or hits an
            error, a crash report is sent to Google’s Firebase Crashlytics so we can fix the bug.
            It contains the error, your phone model, Android version and app version, and an
            anonymous installation ID; we do not add your name, email or messages to it. On the
            website, a sign-in token is kept in your browser’s session storage and is cleared when
            you close the tab.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="2. How we use it">
        <ul>
          <li>To create your account, sign you in and run the service you asked for.</li>
          <li>To show and recommend listings, and to let tenants and landlords contact each other.</li>
          <li>To check that listings and landlords are genuine, and to prevent fraud and abuse.</li>
          <li>To send notifications such as new messages and updates to your applications.</li>
          <li>To handle reports, resolve disputes and keep the service safe.</li>
          <li>To meet legal obligations and respond to lawful requests.</li>
        </ul>
        <p>
          Our legal grounds are your consent (for example, when you allow location access), the
          need to provide the service you asked for, our legitimate interest in keeping the service
          safe and free of fraud, and legal obligations.
        </p>
      </LegalSection>

      <LegalSection title="3. Automated analysis by Google Gemini">
        <p>We use Google’s Gemini AI service in two places:</p>
        <ul>
          <li>
            <strong>Search:</strong> some search text you type may be sent to Gemini so we can work
            out what you are looking for, such as the area or number of bedrooms.
          </li>
          <li>
            <strong>Document checks:</strong> verification documents a landlord uploads are sent to
            Gemini for an automated check of whether they look genuine. The result is advice for
            our review team; it does not on its own approve or reject anyone.
          </li>
        </ul>
        <p>
          We send only what is needed for these checks and we do not use them for advertising.
        </p>
      </LegalSection>

      <LegalSection title="4. Who we share it with">
        <p><strong>Other users.</strong> Listings are public. A landlord sees the details in an
          application made to them. The two people on a move-in inspection can both see it.
          Reviews you write are shown with your name.</p>
        <p><strong>Service providers that process data for us:</strong></p>
        <ul>
          <li>
            <strong>Google</strong>: sign-in (Firebase Authentication and Google Sign-In), SMS
            phone verification, push notifications (Firebase Cloud Messaging), crash reports
            (Firebase Crashlytics), Google Maps in the app, the Gemini AI service described
            above, and Google Fonts on the website.
          </li>
          <li>
            <strong>Amazon Web Services</strong>: our servers, database and file storage.
          </li>
          <li>
            <strong>Vercel</strong>: hosting of this website.
          </li>
          <li>
            <strong>OpenStreetMap</strong>: map images shown on the website. Your browser contacts
            their servers, which see your IP address.
          </li>
        </ul>
        <p>
          <strong>Authorities and others.</strong> We may disclose data when the law requires it,
          to respond to a valid legal request, or to protect people from fraud or harm.
        </p>
        <p>We do not sell your personal data, and {appName} does not show third-party advertising.</p>
      </LegalSection>

      <LegalSection title="5. Where your data is processed">
        <p>
          Our main servers, database and file storage are in the European Union (AWS, Stockholm).
          Google and Vercel operate worldwide, so some processing happens in other countries. Where
          data leaves Kenya, we rely on our providers’ contractual and technical safeguards.
        </p>
      </LegalSection>

      <LegalSection title="6. How long we keep it, and deleting your account">
        <p>
          We keep your data while your account is active. You can delete your account at any time
          in the app (Profile, then Delete Account) or on our{' '}
          <Link to="/delete-account">account deletion page</Link>. This is what happens:
        </p>
        <ul>
          <li>
            <strong>{LEGAL.deletionGraceDays}-day grace period.</strong> Your account keeps working
            and you can cancel the deletion by signing in again.
          </li>
          <li>
            <strong>Then your account is erased.</strong> Your name, email, phone number, photo,
            encryption keys and notification token are removed. Your applications and your messages
            are deleted, and your listings are taken down with their contact details removed.
            Verification documents and the AI analysis of them are removed.
          </li>
          <li>
            <strong>Uploaded files</strong> (profile photo, listing photos and videos, documents
            and chat attachments) are removed from storage within {LEGAL.fileRetentionDays} days
            after your account is erased. A photo that another listing also uses is kept for that
            listing.
          </li>
          <li>
            <strong>Backups.</strong> Encrypted database backups are kept for up to{' '}
            {LEGAL.backupRetentionDays} days and then overwritten, so erased data can remain in a
            backup for that time.
          </li>
        </ul>
        <div>
          <p><strong>What we keep, and why</strong></p>
          <ul>
            <li>
              <strong>Move-in inspections</strong> are kept for {LEGAL.inspectionRetentionMonths}{' '}
              months after they are completed, with the tenant’s and landlord’s names, signatures
              and meter readings, so that either side can settle a deposit dispute. They are then
              deleted automatically. An inspection that was never completed is deleted{' '}
              {LEGAL.inspectionRetentionMonths} months after it was started.
            </li>
            <li>
              <strong>Reviews, reports and verification records</strong> can remain, shown as from
              “Deleted user”, with your personal details removed. Free text you wrote in them may
              remain. A short record that a verification document was submitted and what was decided
              is kept for fraud prevention and audit, without the document itself.
            </li>
          </ul>
        </div>
      </LegalSection>

      <LegalSection title="7. Your rights">
        <p>Under the Data Protection Act, 2019 you can ask us to:</p>
        <ul>
          <li>tell you what personal data we hold about you and give you a copy;</li>
          <li>correct data that is wrong or incomplete;</li>
          <li>delete your data (see section 6);</li>
          <li>stop or limit how we use your data, and object to certain uses;</li>
          <li>withdraw consent you gave, such as location access, at any time.</li>
        </ul>
        <p>
          Email <a href={`mailto:${privacyEmail}`}>{privacyEmail}</a> to use any of these rights.
          We will answer within the time the law allows. If you are not satisfied, you can complain
          to the Office of the Data Protection Commissioner of Kenya (
          <a href="https://www.odpc.go.ke" target="_blank" rel="noopener noreferrer">odpc.go.ke</a>).
        </p>
      </LegalSection>

      <LegalSection title="8. Security">
        <p>
          Data travels over encrypted connections, messages are end-to-end encrypted, passwords are
          stored hashed, and identity and property documents are kept in a private store. No system
          is perfectly secure, so please use a strong, unique password.
        </p>
      </LegalSection>

      <LegalSection title="9. Children">
        <p>{appName} is for people aged 18 and over. We do not knowingly collect data from children.</p>
      </LegalSection>

      <LegalSection title="10. Changes to this policy">
        <p>
          We will update this page when our practices change and change the “last updated” date. For
          significant changes we will also tell you in the app or by email.
        </p>
      </LegalSection>

      <LegalSection title="11. Contact">
        <p>
          {companyName}
          <br />
          <a href={`mailto:${privacyEmail}`}>{privacyEmail}</a>
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
