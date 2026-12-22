import Link from "next/link";
import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/MarketingShell";
import { CtaBand, Flow, PageHero, SectionHead } from "@/components/site/Sections";
import { Arrow } from "@/components/site/NavIcon";
import { SIGNUP } from "@/lib/site-nav";

export const metadata: Metadata = {
  title: "Getting started: your first form, live in five steps",
  description: "Create your account, pick a template, make it yours, test it as a guest and publish. Then share your link or QR code and manage everything as it comes in.",
  alternates: { canonical: "/getting-started" },
};

const STEPS = [
  { title: "Create your account", text: "Sign up with your email or Google. No credit card needed." },
  { title: "Pick a template", text: "Under Forms, choose orders, tickets or RSVPs, then a template." },
  { title: "Make it yours", text: "Edit questions, then your colours, fonts and artwork on the Design tab." },
  { title: "Test it as a guest", text: "Fill it in in the live preview, at phone and desktop sizes." },
  { title: "Publish and share", text: "Choose a plan or an event pass, publish, then share the link or QR code." },
];

/** The five steps from sign-up to a live form, then what to do on the day. */
export default function GettingStartedPage() {
  return (
    <MarketingShell>
      <PageHero eyebrow="Getting started" icon="rocket" title="Your first form, live in five steps." lede="Most people go from sign-up to a working form in one sitting. Here's the whole path.">
        <Link href={SIGNUP} className="hb hb-primary hb-lg">Get Started Free <Arrow /></Link>
        <Link href="/templates" className="hb hb-glass hb-lg">Explore Templates</Link>
      </PageHero>

      <section className="pg-sec dark" aria-labelledby="gs-steps">
        <div className="hm-in">
          <SectionHead id="gs-steps" title="Create, test, publish" />
          <Flow steps={STEPS} />
        </div>
      </section>

      <section className="pg-sec" aria-labelledby="gs-more">
        <div className="hm-in pg-prose">
          <h2 id="gs-more">Before you publish</h2>
          <ul>
            <li><b>Taking payments?</b> Connect your own Stripe or Square account on the <b>Get paid</b> page first, so buyers can pay as soon as you go live.</li>
            <li><b>Sending texts?</b> Customers only get texts if they tick the box agreeing to them. Email updates always work.</li>
            <li><b>Working with a team?</b> Invite people from <b>Settings</b> and choose what each person can do.</li>
          </ul>

          <h2>On the day</h2>
          <ol>
            <li><b>Share it.</b> Send the link, or print the QR code from the form&apos;s <b>Settings</b> tab.</li>
            <li><b>Watch orders arrive.</b> They appear under <b>Submissions</b> and as cards on the <b>Production board</b>.</li>
            <li><b>Move orders along.</b> Drag each card to the next stage; customers get a text or email at the stages you choose (set the wording in <b>Settings</b>, under messages).</li>
            <li><b>Hand them over.</b> Use <b>Event day</b> to find any order by number, name or phone, print tickets and labels, and see the daily summary.</li>
            <li><b>Running an RSVP?</b> Replies, plus-ones, the waitlist and door check-in live under <b>Guests</b>.</li>
          </ol>
          <p>Stuck on something? The <Link href="/tutorials">tutorials</Link> walk through common jobs step by step, and the <Link href="/faq">FAQ</Link> covers plans, texts and payments.</p>
        </div>
      </section>

      <CtaBand title="Ready when you are." secondary={{ href: "/demos", label: "Explore Live Demos" }} />
    </MarketingShell>
  );
}
