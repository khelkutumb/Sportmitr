import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabase";

type PageContent = { title: string; intro: string; sections: { heading: string; body: string }[] };
const pages: Record<string, PageContent> = {
  help: { title: "Help Centre", intro: "Find guidance for using Sportmitr. If something is not working, contact the team with the details below.", sections: [
    { heading: "Finding sports information", body: "Use the sports directory and search to explore sports, athletes, teams, competitions and available match information. Information is shown only when it has been added to Sportmitr." },
    { heading: "Your account", body: "Sign in with your password or request a secure email sign-in link from the Account page. New users can create an account and confirm their email. You can update your display name, profile photo, language and favourite sports after signing in. Notification preferences can be saved, but push and custom email alerts are not yet delivered." },
    { heading: "Corrections and reports", body: "If you find incorrect, outdated or potentially infringing content, use the Report a Problem page and include the page address and supporting details." }
  ]},
  faq: { title: "Frequently asked questions", intro: "Answers to common questions about Sportmitr.", sections: [
    { heading: "Are all scores live?", body: "No. Live scores are available only when a verified sports-data provider is connected and the relevant feed is operating. Empty states do not represent live results." },
    { heading: "Where do player photographs come from?", body: "Sportmitr may display permitted player images directly from their external source URLs. Externally sourced player images are not copied into Sportmitr's R2 storage. A placeholder is used when a permitted image is unavailable. Member profile photos are different: they are uploaded to Sportmitr's public R2 media path, so anyone with the image URL can view them." },
    { heading: "Can I save favourites?", body: "Sign in and use the Favourites page to save the sports currently supported by your account." },
    { heading: "How do I report incorrect information?", body: "Use Report a Problem and include the relevant URL, what appears incorrect, and a reliable source if available." },
    { heading: "How do I delete my account?", body: "Use Contact Sportmitr to request account deletion. The request is recorded for the support team; self-service deletion and a verified deletion-completion workflow are not yet available. Submitting a request does not itself delete the account." }
  ]},
  contact: { title: "Contact Sportmitr", intro: "For support, corrections, partnerships or general enquiries, send a message to the Sportmitr team.", sections: [
    { heading: "What to include", body: "Include the page URL, a short description, your preferred reply address and any relevant source links. Do not send passwords, one-time codes or private credentials." }
  ]},
  report: { title: "Report a problem", intro: "Help us investigate incorrect data, broken pages, technical issues or content concerns.", sections: [
    { heading: "Useful report details", body: "Include the page URL, the issue category, what you expected to happen, what happened instead, and a source link for any data correction." },
    { heading: "Urgent privacy or copyright concerns", body: "Clearly label privacy, safety or copyright concerns in the subject line so the team can identify them." }
  ]},
  feedback: { title: "Feedback and suggestions", intro: "Tell us what works, what is confusing and what would make Sportmitr more useful.", sections: [
    { heading: "Product suggestions", body: "Specific suggestions are most helpful. Tell us which sport, page or task you were trying to complete." }
  ]},
  cookies: { title: "Cookie policy", intro: "This page explains the intended use of browser storage and similar technologies in Sportmitr.", sections: [
    { heading: "Essential storage", body: "Sportmitr uses browser storage for necessary preferences such as the selected colour theme. Authentication providers may use storage to maintain secure sessions." },
    { heading: "Analytics and advertising", body: "Sportmitr does not currently declare analytics or advertising integrations as active. Essential browser storage is used for authentication sessions and user interface preferences. This policy must be reviewed and updated before analytics or advertising services are enabled." },
    { heading: "Your choices", body: "You can clear browser storage through your browser settings. Clearing authentication storage may sign you out." }
  ]},
  copyright: { title: "Copyright and content policy", intro: "Sportmitr aims to respect intellectual property rights and identify the source of third-party information and media.", sections: [
    { heading: "Third-party material", body: "Names, logos, photographs, statistics and articles may be owned by their respective rights holders. Display is subject to applicable permissions, licences and source terms. Sportmitr does not claim ownership of third-party material." },
    { heading: "Report a concern", body: "Send the relevant URL, identify the protected work and explain your relationship to the rights holder. Do not submit false or misleading claims." }
  ]},
  accessibility: { title: "Accessibility statement", intro: "Sportmitr aims to make its sports information usable by as many people as possible.", sections: [
    { heading: "Our approach", body: "We aim for readable contrast, keyboard-accessible controls, clear labels, responsive layouts and meaningful loading, empty and error states. Some areas may not yet meet every accessibility standard." },
    { heading: "Request assistance", body: "Contact us with the page address and the barrier you encountered so it can be investigated." }
  ]},
  disclaimer: { title: "Disclaimer", intro: "Sportmitr is an informational sports platform. Information may be incomplete, delayed or unavailable.", sections: [
    { heading: "Data accuracy and availability", body: "Scores, schedules, rankings and statistics should be checked against the relevant governing body or licensed data provider. Sportmitr does not guarantee real-time accuracy where a live feed is not connected." },
    { heading: "Third-party links and media", body: "External links and image sources are controlled by their respective operators. Their availability and terms may change." }
  ]},
  privacy: { title: "Privacy information", intro: "Sportmitr is designed to collect only information needed to provide account and preference features. This summary is not a substitute for a reviewed, jurisdiction-specific privacy notice.", sections: [
    { heading: "Account information", body: "When you use account features, your email address, authentication records, display name, optional profile photo URL, saved favourites and language or notification preferences may be processed by the configured Supabase service. Do not place sensitive personal information in your display name or profile photo." },
    { heading: "Your requests", body: "Contact Sportmitr support for access, correction or deletion requests. Messages submitted through the support form are stored in the Sportmitr support inbox so the team can respond. A complete self-service privacy-request and account deletion workflow still needs implementation and verification." },
    { heading: "Before public launch", body: "The operator's legal identity, contact details, retention periods, data-processing purposes, cookie/analytics disclosures and applicable Indian privacy-law notices must be completed and reviewed before production launch." }
  ]},
  terms: { title: "Terms of use", intro: "These are preliminary usage guidelines for the Sportmitr development release, not final legal terms.", sections: [
    { heading: "Use of the service", body: "Use Sportmitr lawfully. Do not attempt to disrupt the service, bypass access controls, submit harmful content or misuse other users' information." },
    { heading: "Information and availability", body: "Sports information may be delayed, incomplete or subject to third-party rights and provider terms. Do not rely on it as an official result unless confirmed by the governing source." },
    { heading: "Final legal review required", body: "The operating entity, governing law, liability terms, dispute process, user-content rules, age requirements and contact details must be completed and reviewed by qualified counsel before these terms are treated as binding." }
  ]},
  about: { title: "About Sportmitr", intro: "Sportmitr is being built as a practical sports companion for fans to discover sports, follow competitions and explore athletes, teams, results and stories.", sections: [
    { heading: "Our approach", body: "We aim to present sports information clearly, identify sources, support English and Hindi, and make the experience work well on mobile devices." },
    { heading: "Accuracy matters", body: "We will distinguish verified data from unavailable or unconnected feeds. We do not present placeholder content as live sports information." }
  ]}
};

export default function InformationPage() {
  const { pathname } = useLocation();
  const key = pathname.split("/").filter(Boolean)[0] || "about";
  const page = pages[key] || pages.about;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [submissionNotice, setSubmissionNotice] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || sending) return;
    setSending(true);
    setSubmissionNotice("");
    const category = key as "contact" | "report" | "feedback";
    const { error } = await supabase.from("support_requests").insert({
      category, sender_name: name.trim(), reply_email: email.trim(),
      subject: subject.trim(), message: message.trim(), page_path: pathname,
    });
    setSending(false);
    if (error) {
      setSubmissionNotice(error.code === "42P01" || error.code === "PGRST205"
        ? "The support inbox is being configured. Please try again later."
        : "We could not submit your message. Check your details and try again.");
      return;
    }
    setName(""); setEmail(""); setSubject(""); setMessage("");
    setSubmissionNotice("Your message has been sent to the Sportmitr support inbox.");
  }
  const hasForm = ["contact", "report", "feedback"].includes(key);
  return <div className="standard-page">
    <div className="page-intro"><span className="eyebrow">SPORTMITR INFORMATION</span><h1>{page.title}</h1><p>{page.intro}</p></div>
    <div className="content-card directory-card">
      {page.sections.map((section) => <section key={section.heading} style={{ marginBottom: 22 }}>
        <h2 style={{ fontSize: 17, margin: "0 0 8px" }}>{section.heading}</h2>
        <p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.75, margin: 0 }}>{section.body}</p>
      </section>)}
      {hasForm && <form className="admin-form" onSubmit={submit}>
        <h2 style={{ fontSize: 17 }}>Send a message</h2>
        <label>Your name<input required maxLength={80} value={name} onChange={e => setName(e.target.value)} /></label>
        <label>Reply email<input type="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label>Subject<input required maxLength={120} value={subject} onChange={e => setSubject(e.target.value)} /></label>
        <label>Details<textarea required minLength={10} maxLength={5000} rows={6} value={message} onChange={e => setMessage(e.target.value)} /></label>
        <button className="admin-primary-button" type="submit" disabled={sending || !supabase}>{sending ? "Submitting…" : "Send message"}</button>
        <p className="search-note">Do not include passwords, one-time codes or payment details. We use your reply address only to respond to this request.</p>
        {submissionNotice && <p className="admin-notice" role="status">{submissionNotice}</p>}
        {!supabase && <p className="search-note">The support service is not configured on this deployment.</p>}
      </form>}
      <p className="search-note">This information is part of the current development release and may be updated as features and legal processes are completed.</p>
      <Link className="text-link" to="/help">Visit the Help Centre →</Link>
    </div>
  </div>;
}
