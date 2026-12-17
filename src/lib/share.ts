// Sharing a plan: a public link anyone can open (signed in or not), and a ready-made message.

export const planLink = (origin: string, id: string) => `${origin}/p/${id}`;

export function shareText(p: { title: string; when: string; where: string }, url: string): string {
  const where = p.where ? ` at ${p.where}` : "";
  return `Join me at ${p.title}, ${p.when}${where}. ${url}`;
}

/** Opens WhatsApp with the message ready to send (app on phones, web on desktop). */
export const whatsappHref = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
