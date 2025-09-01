import Link from "next/link"

export default function PrivacyPolicy() {
  return (
    <div className="container max-w-full sm:max-w-4xl mx-auto py-6 sm:py-8 px-4">
      <h1 className="text-2xl sm:text-3xl font-bold mb-4 sm:mb-6">Privacy Policy</h1>
      <p className="text-xs sm:text-sm text-gray-500 mb-4 sm:mb-6">Last Updated: April 18, 2025</p>

      <div className="prose prose-sm sm:prose max-w-none">
        <h2 className="text-xl sm:text-2xl font-semibold mt-6 sm:mt-8 mb-3 sm:mb-4">1. Introduction</h2>
        <p>
          Welcome to Plan Dropper ("we," "our," or "us"). We are committed to protecting your privacy and personal
          information. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when
          you use our service.
        </p>
        <p>
          This Privacy Policy complies with the Personal Information Protection and Electronic Documents Act (PIPEDA)
          and applicable Ontario privacy laws.
        </p>

        <h2 className="text-xl sm:text-2xl font-semibold mt-6 sm:mt-8 mb-3 sm:mb-4">2. Information We Collect</h2>
        <h3 className="text-lg sm:text-xl font-medium mt-4 sm:mt-6 mb-2 sm:mb-3">2.1 Personal Information</h3>
        <p>We may collect the following personal information:</p>
        <ul className="list-disc pl-6 mb-4">
          <li>Name</li>
          <li>Email address</li>
          <li>Username</li>
          <li>Profile information</li>
          <li>Location data (when you create or join plans)</li>
          <li>Communications between users</li>
          <li>Information from your social media accounts if you choose to sign in through them</li>
        </ul>

        <h3 className="text-lg sm:text-xl font-medium mt-4 sm:mt-6 mb-2 sm:mb-3">2.2 Usage Information</h3>
        <p>We automatically collect certain information about your device and how you interact with our service:</p>
        <ul className="list-disc pl-6 mb-4">
          <li>IP address</li>
          <li>Device information</li>
          <li>Browser type</li>
          <li>Pages visited</li>
          <li>Time spent on pages</li>
          <li>Referring website</li>
          <li>Other usage patterns</li>
        </ul>

        <h2 className="text-xl sm:text-2xl font-semibold mt-6 sm:mt-8 mb-3 sm:mb-4">3. How We Use Your Information</h2>
        <p>We use your information for the following purposes:</p>
        <ul className="list-disc pl-6 mb-4">
          <li>To provide and maintain our service</li>
          <li>To notify you about changes to our service</li>
          <li>To allow you to participate in interactive features</li>
          <li>To provide customer support</li>
          <li>To gather analysis or valuable information to improve our service</li>
          <li>To monitor the usage of our service</li>
          <li>To detect, prevent, and address technical issues</li>
          <li>To match users with compatible plans and events</li>
          <li>To process transactions</li>
          <li>To send you promotional communications (with your consent)</li>
        </ul>

        <h2 className="text-xl sm:text-2xl font-semibold mt-6 sm:mt-8 mb-3 sm:mb-4">
          4. Legal Basis for Processing (PIPEDA Compliance)
        </h2>
        <p>Under PIPEDA, we process your personal information based on one or more of the following legal grounds:</p>
        <ul className="list-disc pl-6 mb-4">
          <li>Your consent</li>
          <li>Performance of a contract with you</li>
          <li>Compliance with a legal obligation</li>
          <li>Protection of your vital interests</li>
          <li>Public interest</li>
          <li>Our legitimate interests, provided they do not override your fundamental rights and freedoms</li>
        </ul>

        <h2 className="text-xl sm:text-2xl font-semibold mt-6 sm:mt-8 mb-3 sm:mb-4">5. Data Retention</h2>
        <p>
          We will retain your personal information only for as long as necessary to fulfill the purposes outlined in
          this Privacy Policy, and as required by law. When we no longer need your personal information, we will
          securely delete or anonymize it.
        </p>

        <h2 className="text-xl sm:text-2xl font-semibold mt-6 sm:mt-8 mb-3 sm:mb-4">6. Data Sharing and Disclosure</h2>
        <p>We may share your information with:</p>
        <ul className="list-disc pl-6 mb-4">
          <li>
            <strong>Service Providers:</strong> Third-party companies who help us provide and improve our service (e.g.,
            hosting, analytics, customer support)
          </li>
          <li>
            <strong>Business Partners:</strong> With your consent, we may share your information with our business
            partners to offer you certain products, services, or promotions
          </li>
          <li>
            <strong>Other Users:</strong> Information you post publicly on our service will be available to other users
          </li>
          <li>
            <strong>Legal Requirements:</strong> We may disclose your information if required by law, court order, or
            governmental authority
          </li>
        </ul>

        <h2 className="text-xl sm:text-2xl font-semibold mt-6 sm:mt-8 mb-3 sm:mb-4">7. Data Transfers</h2>
        <p>
          Your information may be transferred to and maintained on computers located outside of your province, country,
          or other governmental jurisdiction where data protection laws may differ. If you are located outside Canada
          and choose to provide information to us, please note that we transfer the data to Canada and process it there.
        </p>

        <h2 className="text-xl sm:text-2xl font-semibold mt-6 sm:mt-8 mb-3 sm:mb-4">8. Your Privacy Rights</h2>
        <p>Under Canadian privacy laws, you have the right to:</p>
        <ul className="list-disc pl-6 mb-4">
          <li>Access your personal information</li>
          <li>Correct inaccurate or incomplete information</li>
          <li>Withdraw consent for certain processing activities</li>
          <li>Request deletion of your personal information</li>
          <li>Object to certain processing activities</li>
          <li>Data portability</li>
          <li>Lodge a complaint with a supervisory authority</li>
        </ul>
        <p>
          To exercise these rights, please contact us using the information provided in the "Contact Us" section below.
        </p>

        <h2 className="text-xl sm:text-2xl font-semibold mt-6 sm:mt-8 mb-3 sm:mb-4">9. Data Security</h2>
        <p>
          We implement appropriate technical and organizational measures to protect your personal information against
          unauthorized access, alteration, disclosure, or destruction. However, no method of transmission over the
          Internet or electronic storage is 100% secure, and we cannot guarantee absolute security.
        </p>

        <h2 className="text-xl sm:text-2xl font-semibold mt-6 sm:mt-8 mb-3 sm:mb-4">10. Children's Privacy</h2>
        <p>
          Our service is not intended for individuals under the age of 16. We do not knowingly collect personal
          information from children under 16. If we discover that a child under 16 has provided us with personal
          information, we will delete it immediately. If you believe we might have any information from or about a child
          under 16, please contact us.
        </p>

        <h2 className="text-xl sm:text-2xl font-semibold mt-6 sm:mt-8 mb-3 sm:mb-4">11. Third-Party Links</h2>
        <p>
          Our service may contain links to third-party websites or services that are not owned or controlled by us. We
          have no control over and assume no responsibility for the content, privacy policies, or practices of any
          third-party websites or services.
        </p>

        <h2 className="text-xl sm:text-2xl font-semibold mt-6 sm:mt-8 mb-3 sm:mb-4">
          12. Changes to This Privacy Policy
        </h2>
        <p>
          We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new
          Privacy Policy on this page and updating the "Last Updated" date. You are advised to review this Privacy
          Policy periodically for any changes.
        </p>

        <h2 className="text-xl sm:text-2xl font-semibold mt-6 sm:mt-8 mb-3 sm:mb-4">13. Contact Us</h2>
        <p>
          If you have any questions about this Privacy Policy or our data practices, please contact us at:
          privacy@plandropper.com
        </p>
      </div>

      <div className="mt-8">
        <Link href="/" className="text-blue-800 hover:underline">
          ← Back to Home
        </Link>
      </div>
    </div>
  )
}
