import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabase";

type PageContent = { title: string; intro: string; sections: { heading: string; body: string }[] };
const pages: Record<string, PageContent> = {
  help: { title: "Help Centre", intro: "Find guidance for using Sportmitr. If something is not working, contact the team with the details below.", sections: [
    { heading: "Finding sports information", body: "Use the sports directory and search to explore sports, athletes, teams, competitions and available match information. Information is shown only when it has been added to Sportmitr." },
    { heading: "Your account", body: "Sign in using the secure email link on the Account page. You can update your display name, language, favourite sports and notification preferences after signing in." },
    { heading: "Corrections and reports", body: "If you find incorrect, outdated or potentially infringing content, use the Report a Problem page and include the page address and supporting details." }
  ]},
  faq: { title: "Frequently asked questions", intro: "Answers to common questions about Sportmitr.", sections: [
    { heading: "Are all scores live?", body: "No. Live scores are available only when a verified sports-data provider is connected and the relevant feed is operating. Empty states do not represent live results." },
    { heading: "Where do player photographs come from?", body: "Sportmitr may display permitted images directly from their external source URLs. Externally sourced player images are not copied into Sportmitr's R2 storage. A placeholder is used when a permitted image is unavailable." },
    { heading: "Can I save favourites?", body: "Sign in and use the Favourites page to save the sports currently supported by your account." },
    { heading: "How do I report incorrect information?", body: "Use Report a Problem and include the relevant URL, what appears incorrect, and a reliable source if available." },
    { heading: "How do I delete my account?", body: "Contact Sportmitr support to request account deletion. Self-service deletion is not yet available, so do not treat this page as confirmation that an account has been deleted." }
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
    { heading: "Analytics and advertising", body: "Analytics and advertising integrations are not confirmed as active in the current release. This policy must be reviewed and updated before such services are enabled." },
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
    { heading: "Account information", body: "When you use account features, authentication and profile information may be processed by the configured Supabase service. Favourite sports and preferences are associated with your account." },
    { heading: "Your requests", body: "For access, correction or deletion requests, contact Sportmitr support. Account deletion workflows and a complete privacy-request process still need implementation and verification." },
    { heading: "Before public launch", body: "The operator's legal identity, contact details, retention periods, data-processing purposes, cookie/analytics disclosures and applicable Indian privacy-law notices must be completed and reviewed before production launch." }
  ]},
  terms: { title: "Terms of use", intro: "These are preliminary usage guidelines for the Sportmitr development release, not final legal terms.", sections: [
    { heading: "Use of the service", body: "Use Sportmitr lawfully. Do not attempt to disrupt the service, bypass access controls, submit harmful content or misuse other users' information." },
    { heading: "Information and availability", body: "Sports information may be delayed, incomplete or subject to third-party rights and provider terms. Do not rely on it as an official result unless confirmed by the governing source." },
    { heading: "Final legal review required", body: "The operating entity, governing law, liability terms, dispute process, user-content rules and contact details must be completed and reviewed by qualified counsel before these terms are treated as binding." }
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
    const { error } = await supabase.from("support_requests").insert({
      category: key,
      sender_name: name.trim(),
      reply_email: email.trim(),
      subject: subject.trim(),
      message: message.trim(),
      page_path: pathname,
    });
    setSending(false);
    if (error) {
      setSubmissionNotice(error.message.includes("Too many support requests")
        ? "Too many requests from this email. Please try again later."
        : "Your message could not be submitted. Please try again later.");
      return;
    }
    setName("");
    setEmail("");
    setSubject("");
    setMessage("");
    setSubmissionNotice("Your message has been submitted. Thank you for contacting Sportmitr.");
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
        <button className="admin-primary-button" type="submit" disabled={!supabase || sending}>{sending ? "Submitting…" : "Submit message"}</button>
        {!supabase && <p className="search-note">Support submission is unavailable because the backend is not configured.</p>}
        {submissionNotice && <p className="admin-notice" role="status">{submissionNotice}</p>}
        <p className="search-note">Do not include passwords, one-time codes or private credentials. Requests are limited to three submissions per email address per hour.</p>
      </form>}
      <p className="search-note">This information is part of the current development release and may be updated as features and legal processes are completed.</p>
      <Link className="text-link" to="/help">Visit the Help Centre →</Link>
    </div>
  </div>;
}
