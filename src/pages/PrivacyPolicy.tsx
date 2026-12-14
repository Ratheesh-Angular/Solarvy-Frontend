import { Link } from "react-router-dom";
import BlogHero from "../components/BlogHero";
import Breadcrumbs from "../components/Breadcrumbs";
import PageSeo from "../components/PageSeo";
import { seoProps } from "../seo/seoPages";
import "../css/blog.css";
import "../css/static-pages.css";

function PrivacyPolicy() {
  return (
    <div className="static-page blog-page">
      <PageSeo {...seoProps("/privacy-policy")} />
      <div className="full-body-color">
        <BlogHero
          title="Privacy Policy"
          subtitle="SolarVy respects your privacy and is committed to protecting your personal information."
        />

        <section className="container-fluid px-lg-4 py-4">
          <Breadcrumbs />
          <p className="static-legal-updated">
            Last updated: 29 September 2026
          </p>
          <div className="static-legal-content">
              <p>
                This Privacy Policy explains how SolarVy collects, uses, stores,
                shares and protects personal information when you use our
                website, energy assessment tools, reports, project services,
                installer introductions, Expert Review, financing-related
                services and other SolarVy services.
              </p>

              <h2>1. Who We Are</h2>
              <p>
                SolarVy is an energy intelligence platform helping individuals
                and businesses understand their energy needs, evaluate potential
                solutions and make more informed energy decisions.
              </p>
              <p>
                For the purposes of applicable data-protection law, the relevant
                SolarVy legal entity will act as the data controller where it
                determines how and why your personal information is processed.
              </p>
              <p>
                Legal entity: Solarvy Limited
                <br />
                Email:{" "}
                <a href="mailto:info@solarvy.ng">info@solarvy.ng</a>
              </p>

              <h2>2. Information We Collect</h2>
              <p>Depending on how you use SolarVy, we may collect:</p>

              <h3>Contact information</h3>
              <p>
                Your name, email address, telephone number and other contact
                details.
              </p>

              <h3>Account information</h3>
              <p>
                Login details, account preferences and information associated
                with your SolarVy account.
              </p>

              <h3>Property and energy information</h3>
              <p>
                Property type, location, electricity usage, electricity
                expenditure, generator usage, fuel expenditure, operating hours,
                appliances or equipment, energy requirements and other
                information submitted during an assessment.
              </p>

              <h3>Project information</h3>
              <p>
                Your SolarVy assessments, recommendations, reports, installer
                requests, quotations, Expert Reviews, financing enquiries and
                project status.
              </p>

              <h3>Commercial information</h3>
              <p>
                For business customers, we may collect company name, facility
                type, business contact details and information relating to your
                organisation’s energy requirements.
              </p>

              <h3>Financing information</h3>
              <p>
                Where you choose to explore financing, we may collect information
                necessary to assess or facilitate your enquiry.
              </p>
              <p>
                Where additional financial, identity or other information is
                required by a financing provider, you should be clearly informed
                what is being collected, why it is required and who will receive
                it.
              </p>

              <h3>Communications</h3>
              <p>
                Messages, enquiries, feedback and other communications you send
                to SolarVy.
              </p>

              <h3>Technical and usage information</h3>
              <p>
                We may collect information such as IP address, browser type,
                device information, pages visited, interactions with SolarVy and
                similar technical information.
              </p>

              <h3>Payment information</h3>
              <p>
                Where you purchase a SolarVy service, payment information may be
                processed by our payment service providers. SolarVy should only
                retain payment information that is necessary for legitimate
                business, accounting and compliance purposes.
              </p>

              <h2>3. How We Use Your Information</h2>
              <p>We may use personal information to:</p>
              <ul>
                <li>provide and operate SolarVy;</li>
                <li>generate energy assessments and recommendations;</li>
                <li>create and manage your project;</li>
                <li>prepare reports and energy analysis;</li>
                <li>provide customer support;</li>
                <li>facilitate installer introductions;</li>
                <li>provide Expert Review services;</li>
                <li>facilitate financing enquiries you request;</li>
                <li>communicate about your assessment or project;</li>
                <li>process payments;</li>
                <li>
                  improve SolarVy’s models, services and user experience;
                </li>
                <li>detect misuse, fraud or security threats;</li>
                <li>
                  maintain appropriate business and regulatory records;
                </li>
                <li>comply with legal obligations; and</li>
                <li>send marketing communications where permitted.</li>
              </ul>
              <p>
                We should not use personal information for purposes incompatible
                with those communicated to you without an appropriate legal
                basis.
              </p>

              <h2>4. Automated Analysis and Recommendations</h2>
              <p>
                SolarVy uses information provided by users together with energy
                data, engineering assumptions and analytical models to generate
                assessments, estimates and recommendations.
              </p>
              <p>
                Some outputs may therefore be generated or supported by automated
                processing.
              </p>
              <p>
                Where applicable, SolarVy will provide appropriate information
                about such processing and respect rights available under
                applicable data-protection law.
              </p>
              <p>
                SolarVy assessment outputs should not be treated as final
                engineering designs unless expressly stated otherwise.
              </p>

              <h2>5. Legal Basis for Processing</h2>
              <p>
                Depending on the circumstances, SolarVy may process information
                on the basis of:
              </p>
              <ul>
                <li>
                  Consent — where you have given permission for a particular
                  use.
                </li>
                <li>
                  Contract — where processing is necessary to provide a service
                  you requested.
                </li>
                <li>
                  Legal obligation — where SolarVy must process information to
                  comply with applicable law.
                </li>
                <li>
                  Legitimate interests — where processing is reasonably
                  necessary for SolarVy’s legitimate business purposes and those
                  interests do not improperly override your rights.
                </li>
              </ul>
              <p>
                Other lawful bases may apply where permitted by law.
              </p>

              <h2>6. Installer Introductions</h2>
              <p>
                If you request an introduction to an installer or other
                energy-service provider, SolarVy may share information
                reasonably necessary to facilitate that introduction.
              </p>
              <p>This may include your:</p>
              <ul>
                <li>name;</li>
                <li>contact details;</li>
                <li>location;</li>
                <li>property type;</li>
                <li>energy requirements;</li>
                <li>recommended system; and</li>
                <li>relevant project information.</li>
              </ul>

              <h2>7. Financing Partners</h2>
              <p>
                If you choose to explore financing, SolarVy may share relevant
                information with selected financing partners where necessary to
                process your request and where an appropriate legal basis
                exists.
              </p>
              <p>
                Before submitting sensitive information to a financing partner,
                SolarVy should clearly identify or explain the relevant category
                of recipient and obtain any consent required.
              </p>
              <p>
                Financing providers may process information under their own
                privacy policies and legal obligations.
              </p>

              <h2>8. Other Parties We May Share Information With</h2>
              <p>
                SolarVy may also share information with appropriate service
                providers that help us operate the platform, such as:
              </p>
              <ul>
                <li>cloud-hosting providers;</li>
                <li>email and communications providers;</li>
                <li>analytics providers;</li>
                <li>payment processors;</li>
                <li>professional advisers; and</li>
                <li>technology/security providers.</li>
              </ul>
              <p>
                We may also disclose information where required by law,
                regulation, court order or an authorised regulatory or
                law-enforcement request.
              </p>
              <p>
                SolarVy does not sell personal information as a standalone
                commodity.
              </p>

              <h2>9. International Data Transfers</h2>
              <p>
                Some service providers used by SolarVy may process information
                outside Nigeria.
              </p>
              <p>
                Where personal information is transferred internationally,
                SolarVy will take appropriate measures required under applicable
                data-protection law to protect that information.
              </p>

              <h2>10. Data Retention</h2>
              <p>
                SolarVy will retain personal information only for as long as
                reasonably necessary for the purposes for which it was
                collected, including providing services, maintaining project
                records, resolving disputes and meeting legal, accounting or
                regulatory obligations.
              </p>
              <p>
                Different categories of information may have different retention
                periods.
              </p>
              <p>
                When information is no longer required, SolarVy will take
                appropriate steps to delete, anonymise or securely dispose of
                it.
              </p>

              <h2>11. Security</h2>
              <p>
                SolarVy uses appropriate technical and organisational measures
                designed to protect personal information against unauthorised
                access, disclosure, alteration, loss or destruction.
              </p>
              <p>
                However, no online service can guarantee absolute security.
              </p>
              <p>
                Users are responsible for keeping their account credentials
                secure and should notify SolarVy if they believe their account
                has been compromised.
              </p>

              <h2>12. Your Rights</h2>
              <p>
                Subject to applicable law and relevant exceptions, you may have
                rights concerning your personal information, including rights
                to:
              </p>
              <ul>
                <li>access your personal information;</li>
                <li>request correction of inaccurate information;</li>
                <li>request deletion in appropriate circumstances;</li>
                <li>object to certain processing;</li>
                <li>request restriction of certain processing;</li>
                <li>
                  withdraw consent where processing relies on consent;
                </li>
                <li>request portability where applicable; and</li>
                <li>
                  raise a complaint concerning how your information is
                  processed.
                </li>
              </ul>
              <p>
                Requests can be submitted to:
                <br />
                <a href="mailto:info@solarvy.ng">info@solarvy.ng</a>
              </p>
              <p>
                SolarVy may need to verify your identity before fulfilling
                certain requests.
              </p>

              <h2>13. Marketing Communications</h2>
              <p>
                SolarVy may send information about relevant products, services
                or project opportunities where permitted by law.
              </p>
              <p>
                Where required, marketing communications will only be sent with
                appropriate consent.
              </p>
              <p>
                You can unsubscribe from marketing communications using the
                unsubscribe mechanism provided or by contacting SolarVy.
              </p>
              <p>
                Operational communications concerning your assessment, project,
                account, payment or requested service are different from
                marketing communications.
              </p>

              <h2>14. Cookies and Analytics</h2>
              <p>
                SolarVy may use cookies and similar technologies to operate the
                website, remember preferences, understand platform usage,
                improve performance and (where you allow it) support advertising
                tags such as Meta Pixel via Google Tag Manager.
              </p>
              <p>
                Where required, SolarVy provides cookie choices through an
                on-site banner (Accept all, Reject non-essential, or Manage
                preferences for Analytics and Advertising). Advertising and
                non-essential analytics default to off until you choose.
                You can change your choice later via Cookie settings in the
                website footer.
              </p>
              <p>
                For more detail on categories, technologies and controls, see
                our <Link to="/cookie-policy">Cookie Policy</Link>.
              </p>

              <h2>15. Children’s Privacy</h2>
              <p>
                SolarVy is intended primarily for adults and organisations
                making energy-related decisions.
              </p>
              <p>
                SolarVy does not knowingly seek to collect children’s personal
                information through its standard energy assessment and project
                services.
              </p>
              <p>
                If we become aware that personal information relating to a child
                has been collected inappropriately, we will take appropriate
                steps in accordance with applicable law.
              </p>

              <h2>16. Third-Party Websites and Services</h2>
              <p>
                SolarVy may contain links to websites or services operated by
                installers, financing providers or other third parties.
              </p>
              <p>
                Their handling of personal information is governed by their own
                privacy practices and policies.
              </p>
              <p>
                Users should review those policies before providing personal
                information directly to a third party.
              </p>

              <h2>17. Changes to This Privacy Policy</h2>
              <p>
                We may update this Privacy Policy as SolarVy develops or where
                legal, regulatory or operational requirements change.
              </p>
              <p>
                The latest version will be published on SolarVy with an updated
                effective date.
              </p>
              <p>
                Where appropriate, we may provide additional notice of material
                changes.
              </p>

              <h2>18. Contact Us</h2>
              <p>
                Questions, requests or concerns relating to privacy can be sent
                to:
              </p>
              <p>
                Solarvy Limited
                <br />
                Email:{" "}
                <a href="mailto:info@solarvy.ng">info@solarvy.ng</a>
              </p>
              <p>
                You may also have the right to raise a concern with the Nigeria
                Data Protection Commission (NDPC).
              </p>
          </div>
        </section>
      </div>
    </div>
  );
}

export default PrivacyPolicy;
