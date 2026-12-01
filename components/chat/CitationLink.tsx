import type { ChunkCitation } from '@/types/chat';

export interface CitationLinkProps {
  citation: ChunkCitation;
  index: number;
  href: string;
}

export function CitationLink({
  citation,
  index,
  href,
}: CitationLinkProps) {
  const citationNumber = index + 1;

  return (
    <a
      href={href}
      aria-label={`View citation ${citationNumber}: ${citation.document_title}`}
      title={`View source: ${citation.document_title}`}
      className="mx-0.5 inline-flex align-baseline text-xs font-semibold text-primary underline decoration-primary/50 underline-offset-2 hover:decoration-primary focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      [{citationNumber}]
    </a>
  );
}
