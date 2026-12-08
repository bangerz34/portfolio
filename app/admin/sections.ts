export const blockTemplates = {
  text: {
    label: 'Text section',
    body: '<h2 class="mb-3 text-headline-md">New section</h2><p>Add your text here.</p>',
  },
  quote: {
    label: 'Testimonial',
    body: '<h2 class="mb-3 text-headline-md">Testimonial</h2><blockquote class="border-l-2 border-primary pl-4">Add the quote here.</blockquote><p class="mt-2">Add attribution</p>',
  },
  result: {
    label: 'Result',
    body: '<h2 class="mb-3 text-headline-md">Result</h2><p class="text-headline-lg text-primary">Add a figure</p><p class="mt-2">Explain what this result means.</p>',
  },
  contact: {
    label: 'Contact call to action',
    body: '<h2 class="mb-3 text-headline-md">Let’s talk</h2><p>Tell me what you’re working on.</p><a class="btn mt-4" href="/contact">Get in touch</a>',
  },
} as const;

export type BlockName = keyof typeof blockTemplates;
export type SectionCommand = 'up' | 'down' | 'duplicate' | 'visibility' | BlockName;

export function editableSections(root: DocumentFragment) {
  return Array.from(root.querySelectorAll<HTMLElement>('section')).filter((section) => !section.parentElement?.closest('section'));
}

function locked(section: HTMLElement) {
  return Boolean(section.querySelector('h1') || /<!--portfolio:/.test(section.innerHTML));
}

export function sectionOptions(section: HTMLElement) {
  return {
    hidden: section.hasAttribute('data-cms-hidden'),
    up: Boolean(section.previousElementSibling?.matches('section')),
    down: Boolean(section.nextElementSibling?.matches('section')),
    locked: locked(section),
  };
}

export function moveSections(markup: string, index: number, command: SectionCommand) {
  const template = document.createElement('template');
  template.innerHTML = markup;
  const sections = editableSections(template.content);
  const section = sections[index];
  if (Object.hasOwn(blockTemplates, command)) {
    const block = document.createElement('section');
    block.className = 'mx-auto w-full max-w-[1240px] px-margin-mobile py-space-xl md:px-margin';
    block.innerHTML = blockTemplates[command as BlockName].body;
    const anchor = section ?? sections.at(-1);
    if (anchor) anchor.after(block);
    else template.content.append(block);
  } else if (section) {
    const previous = section.previousElementSibling;
    const next = section.nextElementSibling;
    if (command === 'up' && previous?.matches('section')) previous.before(section);
    if (command === 'down' && next?.matches('section')) next.after(section);
    if (!locked(section) && command === 'visibility') section.toggleAttribute('data-cms-hidden');
    if (!locked(section) && command === 'duplicate') {
      const copy = section.cloneNode(true) as HTMLElement;
      copy.removeAttribute('id');
      for (const element of copy.querySelectorAll('[id]')) element.removeAttribute('id');
      section.after(copy);
    }
  }
  return template.innerHTML;
}

export type CardCommand = 'up' | 'down' | 'duplicate' | 'visibility' | 'add';

export function editableCardGroups(root: DocumentFragment) {
  return Array.from(root.querySelectorAll<HTMLElement>('.grid')).flatMap((grid) => {
    const cards = Array.from(grid.children).filter((child): child is HTMLElement =>
      child instanceof HTMLElement && child.matches('article, div, li') &&
      Boolean(child.querySelector('h3,h4')) && !child.querySelector('h1,h2,section') &&
      !child.innerHTML.includes('<!--portfolio:'));
    return cards.length >= 2 || (cards.length && grid.hasAttribute('data-cms-card-group')) ? [{ grid, cards }] : [];
  });
}

export function editCards(markup: string, list: number, index: number, command: CardCommand) {
  const template = document.createElement('template');
  template.innerHTML = markup;
  const group = editableCardGroups(template.content)[list];
  if (!group) return markup;
  const card = group.cards[index];
  if (command === 'add') {
    group.grid.setAttribute('data-cms-card-group', '');
    const item = document.createElement('article');
    item.className = 'rounded-2xl bg-surface-container-lowest p-6 shadow-sm';
    item.innerHTML = '<h3 class="mb-2 text-headline-sm font-semibold">New card</h3><p class="text-on-surface-variant">Add a description.</p>';
    if (card) card.after(item);
    else group.grid.append(item);
  } else if (card) {
    const previous = group.cards[index - 1];
    const next = group.cards[index + 1];
    if (command === 'up' && previous) previous.before(card);
    if (command === 'down' && next) next.after(card);
    if (command === 'visibility') card.toggleAttribute('data-cms-hidden');
    if (command === 'duplicate') {
      const copy = card.cloneNode(true) as HTMLElement;
      copy.removeAttribute('id');
      for (const child of copy.querySelectorAll('[id]')) child.removeAttribute('id');
      card.after(copy);
    }
  }
  return template.innerHTML;
}
