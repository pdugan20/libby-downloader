/**
 * Book and chapter data structures from Libby (Chrome Extension)
 */

export interface BookMetadata {
  title: string;
  authors: string[];
  narrators?: string[];
  coverUrl?: string;
  duration?: number;
  publisher?: string;
  publishDate?: string;
  description?: string;
  /** Libby's title ID, which keeps books with the same title in separate folders */
  libbyTitleId?: string;
}

export interface Chapter {
  index: number;
  title: string;
  url: string;
  duration: number;
  startTime?: number;
  endTime?: number;
}

/**
 * An individual chapter marker from the audiobook table of contents.
 * Multiple TOC chapters can belong to the same downloaded audio part.
 */
export interface TocChapter {
  title: string;
  partIndex: number;
  offsetSeconds: number;
}

export interface BookData {
  metadata: BookMetadata;
  chapters: Chapter[];
  /** Individual audiobook chapter markers, separate from downloaded audio parts. */
  toc?: TocChapter[];
}

/**
 * BIF (Book Information File) object structure from Libby
 */
export interface BIFObject {
  title: string;
  creator?: string[];
  narrator?: string[];
  spine: BIFSpineItem[];
  metadata?: {
    cover?: {
      href: string;
    };
    duration?: number;
    publisher?: string;
    pubdate?: string;
    description?: string;
  };
}

export interface BIFSpineItem {
  path: string;
  title: string;
  duration?: number;
  '-odread-spine-position'?: number;
}
