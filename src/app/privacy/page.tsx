import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy | Fynnestlady Skincare",
  description: "How Fynnestlady handles account information, customer inquiries, shopping bags and optional analytics.",
};

export default function PrivacyPage() {
  return (
    <div className="bg-white">
      <div className="border-b border-[#eeeeee] bg-[#faf7f8]">
        <div className="container-page py-12 sm:py-16">
          <div className="mx-auto max-w-3xl">
            <p className="m-0 text-sm font-semibold uppercase tracking-widest text-[#7c184a]">
              Your information &amp; choices
            </p>
            <h1 className="mt-3 text-[32px] font-semibold leading-tight tracking-tight text-[#111111] sm:text-[44px]">
              Privacy Policy
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#444444]">
              Fynnestlady is responsible for the personal information handled through this online skincare shop.
              This notice explains what we collect, why we use it and how you can manage your information.
            </p>
            <p className="mt-4 text-sm text-[#666666]">Last updated: 30 December 2026</p>
          </div>
        </div>
      </div>
      <article className="container-page py-10 sm:py-14">
        <div className="mx-auto max-w-3xl space-y-9 text-base leading-7 text-[#444444] sm:leading-8">
          <section className="space-y-3" aria-labelledby="accounts">
            <h2 id="accounts" className="text-xl font-semibold text-[#111111] sm:text-2xl">1. Accounts and Google sign-in</h2>
            <p>We use Clerk to manage accounts, sign-in and sessions. When you register or sign in, account information such as your email address, account identifier and name may be processed to authenticate you, maintain your account, prevent abuse and provide account support.</p>
            <p>If you choose Google sign-in, we use the basic identity information Google makes available through sign-in: your Google account identifier, email address and, when provided, name and profile picture. We use this information only for authentication, account management, security and account-related support. We do not request access to your Gmail, Drive, contacts or calendar, sell Google user data, or use it for targeted advertising.</p>
            <p>You can disconnect Fynnestlady from your Google account at <a className="font-medium text-[#7c184a] underline underline-offset-4 break-words" href="https://myaccount.google.com/connections">Google account connections</a>. Disconnecting Google does not automatically delete your Fynnestlady account; contact us if you want to request account deletion.</p>
          </section>
          <section className="space-y-3" aria-labelledby="inquiries">
            <h2 id="inquiries" className="text-xl font-semibold text-[#111111] sm:text-2xl">2. Customer inquiries and shopping bags</h2>
            <p>When you send a message, we collect your name, email address, optional phone number, inquiry topic, subject, message and any product reference you select. We use this information to respond to your request, provide customer support and manage inquiries. Please avoid including sensitive medical, financial or other unnecessary personal information.</p>
            <p>Your shopping bag is saved in your browser&rsquo;s local storage so it can survive a page reload. You can remove products from the bag or clear the site&rsquo;s browser data. Online checkout and payment are not currently enabled; the shop does not collect payment card details through checkout.</p>
          </section>
          <section className="space-y-3" aria-labelledby="analytics">
            <h2 id="analytics" className="text-xl font-semibold text-[#111111] sm:text-2xl">3. Cookies, browser storage and optional analytics</h2>
            <p>Essential session cookies and browser storage support sign-in, security and the shopping bag. Where optional shop analytics is available, it is off unless you choose to allow it. It uses a random browser identifier, an approximate country when available, a broad referral category, activity timestamps and whether the shopping bag contains items. It does not record your identity, IP address, individual pages viewed or the contents of your bag in the analytics records.</p>
            <p>Analytics reports cover recent activity in a seven-day window, and an opt-in choice expires after seven days. On storefront pages, open <strong>Analytics preferences</strong> near the footer to keep analytics off or withdraw consent. The shop also respects Global Privacy Control where supported. Withdrawing stops future optional tracking and requests removal of the associated browser record.</p>
          </section>
          <section className="space-y-3" aria-labelledby="sharing">
            <h2 id="sharing" className="text-xl font-semibold text-[#111111] sm:text-2xl">4. Service providers and security</h2>
            <p>We use service providers to operate the shop: Clerk for identity, Supabase for database and storage, Vercel for hosting and Cloudflare for bot protection. Google is involved when you choose Google sign-in. They may process information as needed for their services, including in countries outside Ghana. Hosting, authentication and abuse-prevention services may process technical information such as IP addresses, browser details and security events.</p>
            <p>Access to administrative functions is restricted to authorized staff. We use encrypted connections and access controls to help protect information. We may disclose information when legally required or necessary to investigate fraud or protect the rights and safety of customers and the shop.</p>
          </section>
          <section className="space-y-3" aria-labelledby="retention">
            <h2 id="retention" className="text-xl font-semibold text-[#111111] sm:text-2xl">5. Retention and your rights</h2>
            <p>We retain account and inquiry information as needed to provide services, respond to requests, meet applicable legal obligations, resolve disputes and protect the shop. How long information is needed depends on its purpose. Browser storage remains on your device until cleared or replaced; optional analytics reporting is limited to recent activity as described above.</p>
            <p>You may request access to or correction of your personal information, ask for deletion or restriction where applicable, withdraw consent, or raise a concern about how we handle your data. We may need to verify your identity before acting on a request. Some information may need to be retained where the law requires it. You may also contact the relevant data protection authority.</p>
          </section>
          <section className="space-y-3 rounded-xl border border-[#e9dce2] bg-[#faf7f8] p-5 sm:p-7" aria-labelledby="contact">
            <h2 id="contact" className="text-xl font-semibold text-[#111111] sm:text-2xl">6. Contact Fynnestlady</h2>
            <p>For privacy questions, requests or concerns, reach Fynnestlady through our <Link href="/contact" className="font-medium text-[#7c184a] underline underline-offset-4">customer contact page</Link> or email <a href="mailto:theewizzla@gmail.com" className="break-words font-medium text-[#7c184a] underline underline-offset-4">theewizzla@gmail.com</a>.</p>
            <p>We will update this notice when our website or privacy practices change. The latest version will remain accessible from the shop footer.</p>
          </section>
        </div>
      </article>
    </div>
  );
}
