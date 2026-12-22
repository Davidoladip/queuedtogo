/**
 * The "Our Story" page. It stays unpublished (404, and out of the menus and sitemap) until STORY has text: the
 * owner is writing it, and the site must not invent a founding story. Fill `paragraphs`, then the page and its
 * links appear by themselves.
 */
export const STORY: { title: string; paragraphs: string[] } = {
  title: "Our story",
  paragraphs: [],
};

export const storyReady = () => STORY.paragraphs.some((p) => p.trim().length > 0);
