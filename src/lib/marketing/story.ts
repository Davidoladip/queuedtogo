/**
 * The "Our Story" page, in the founder's own words (sent 22 December 2026). The page, its menu and footer links and
 * its sitemap entry appear only while `paragraphs` has text. Lines in `quotes` are set as pull quotes.
 */
export const STORY: { title: string; lede: string; paragraphs: string[]; quotes: string[] } = {
  title: "Born from Courage. Built for Excellence.",
  lede: "QueuedToGo was born from a journey that began with a little fear, a leap of faith, and a desire to do things exceptionally well.",
  paragraphs: [
    "When I started my live event embroidery business, I was scared. Like many small business owners, I had dreams, ideas, and a vision of what I wanted my business to become, but stepping into entrepreneurship came with its own uncertainties. One thing, however, remained constant: my commitment to excellence.",
    "Within my very first few live events, I began to recognize opportunities to improve the experience—not just for myself as a business owner, but for my clients and their guests. I quickly realized that excellence goes beyond delivering a great product or service. It is about how people experience your brand, how they engage with your business, and how they feel throughout every interaction.",
    "When excellence is the standard, no detail is too small.",
    "As I grew in my entrepreneurial journey, I developed a deeper appreciation for branding, intentionality, and user experience. But I also came face-to-face with a reality many small business owners understand: having the vision for excellence doesn’t always mean having the resources to execute it.",
    "Running a business can be unpredictable. Some seasons are busy, others are quiet, and the cost of accessing the right tools can make bringing your vision to life feel out of reach.",
    "My partner and I saw an opportunity to change that.",
    "And that is how QueuedToGo was born.",
    "We wanted to create a platform that empowers small business owners, event professionals, hosts, and creatives to deliver exceptional, thoughtfully branded experiences without the burden of overwhelming costs or rigid financial commitments.",
    "A platform that is affordable, flexible, and designed with the realities of entrepreneurship in mind.",
    "At QueuedToGo, we understand that an event begins long before the event date. It begins with an idea. It continues through the first invitation, the RSVP, the ticket purchase, the anticipation, and ultimately, the live experience itself.",
    "Every touchpoint is an opportunity to make an impression. Every interaction is an opportunity to communicate your brand. Every detail is an opportunity to create something memorable.",
    "We believe that the size of your business should never determine the quality of the experience you can deliver. You deserve access to tools that help you stand out, operate confidently, and bring your vision to life with excellence.",
    "Because excellence shouldn’t be a luxury. It should be accessible.",
    "This is QueuedToGo. Built from experience, designed with intention, and created for those who believe every detail matters.",
  ],
  quotes: [
    "When excellence is the standard, no detail is too small.",
    "Because excellence shouldn’t be a luxury. It should be accessible.",
  ],
};

export const storyReady = () => STORY.paragraphs.some((p) => p.trim().length > 0);
