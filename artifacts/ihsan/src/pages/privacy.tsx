import { Link } from "wouter";
import { useAuth } from "@clerk/react";
import { ArrowLeft, Mail, Shield } from "lucide-react";
import { SectionHeader } from "@/design-system/SectionHeader";

const SECTIONS = [
  {
    title: "Information collected",
    body: "When you create an account and use Project Ihsan, we store your display name, optional city, selected role (Hafiz or Qari), 30-Para assessments, teacher notes, revision assignments, scheduled sittings, external meeting links, weekly roadmap items, and private reflections.",
  },
  {
    title: "Purpose",
    body: "This information is used solely to support personalized, human-led Quran revision between a Hafiz and their Qari and to preserve the Hafiz's revision history over time.",
  },
  {
    title: "Service providers",
    body: "Clerk handles user authentication and session management. Replit provides application hosting and PostgreSQL database infrastructure.",
  },
  {
    title: "Access boundaries",
    body: "Private reflections are visible only to their Hafiz author and are never shared with any Qari. Actively connected Qaris can access their connected student's Para statuses along with their own assessments, revision assignments, and scheduled sittings. Newly connected Qaris cannot access previous teachers' private notes or assignments.",
  },
  {
    title: "Disconnection",
    body: "Either the Hafiz or the Qari can disconnect at any time. Disconnecting immediately revokes the disconnected Qari's access to the student's records while preserving the Hafiz's complete revision history on their own account.",
  },
  {
    title: "Data removal",
    body: "Project Ihsan does not currently provide automated self-service account deletion inside the app. To request permanent deletion of your account and associated records, email projectihsan.support@gmail.com from the email address linked to your account.",
    contactEmail: "projectihsan.support@gmail.com",
  },
  {
    title: "Demo environment",
    body: "The interactive demo prototype uses fictional sample data stored locally in your browser. It is isolated from real accounts and does not store demo entries on the server.",
  },
];

export default function PrivacyPage() {
  const { isSignedIn } = useAuth();

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8 md:px-8">
      <div>
        <Link
          href={isSignedIn ? "/portal" : "/"}
          data-testid="link-privacy-back"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          {isSignedIn ? "Back to your workspace" : "Back to Welcome"}
        </Link>
      </div>

      <SectionHeader
        eyebrow="Privacy & transparency"
        title="Privacy Notice"
        arabic="الخصوصية"
        description="How Project Ihsan handles your revision records, teacher connections, and data removal requests."
      />

      <div className="flex items-start gap-3 rounded-2xl border border-[#E3DFD3] bg-sage/50 p-4 text-sm text-ink">
        <Shield className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden />
        <p>
          Qari accounts are self-declared. Project Ihsan does not independently verify a Qari&apos;s identity, ijazah or
          qualifications. Only connect with a Qari you know and trust.
        </p>
      </div>

      <div className="space-y-4">
        {SECTIONS.map((section) => (
          <section
            key={section.title}
            className="rounded-3xl border border-[#E3DFD3] bg-card p-5 sm:p-6"
          >
            <h2 className="text-base font-semibold text-forest">{section.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink">{section.body}</p>
            {section.contactEmail && (
              <p className="mt-3">
                <a
                  href={`mailto:${section.contactEmail}?subject=Project%20Ihsan%20Account%20and%20Data%20Deletion%20Request`}
                  data-testid="link-privacy-contact"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D9D2BF] bg-ivory px-3.5 py-1.5 text-xs font-semibold text-forest transition-colors hover:bg-sage"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden />
                  {section.contactEmail}
                </a>
              </p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
