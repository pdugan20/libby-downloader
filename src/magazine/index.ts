import { Zip, ZipPassThrough, strToU8 } from 'fflate';

const BUTTON_ID = 'libby-magazine-download-button';

interface MagazinePage {
  id: string;
  thumbnailUrl: string;
  pageNumber: number;
}

interface MagazineMetadata {
  publication: string;
  issueDate: string;
  volume: string;
  issueNumber: string;
  creator: string;
  publisher: string;
  title: string;
  description: string;
}

const PAGE_WIDTH = 1417;
const PAGE_HEIGHT = 2062;

function escapeXml(value: string): string {
  return value.replace(/[<>&"']/g, (character) => {
    const replacements: Record<string, string> = {
      '<': '&lt;',
      '>': '&gt;',
      '&': '&amp;',
      '"': '&quot;',
      "'": '&apos;',
    };

    return replacements[character];
  });
}

function getMagazinePages(): MagazinePage[] {
  const pageElements = document.querySelectorAll<HTMLElement>('.seekometer-page');

  const pages: MagazinePage[] = [];
  const seenIds = new Set<string>();

  pageElements.forEach((element) => {
    const image = element.querySelector('img');

    if (!image) return;

    const imageUrl = image.getAttribute('data-thumbnail') || image.getAttribute('src');

    if (!imageUrl) return;

    try {
      const url = new URL(imageUrl, location.href);
      const match = url.pathname.match(/\/(?:thumbnails|pages)\/([^/]+)\.jpg$/i);

      if (!match) return;

      const id = match[1];

      if (seenIds.has(id)) return;

      seenIds.add(id);

      pages.push({
        id,
        thumbnailUrl: url.href,
        pageNumber: pages.length + 1,
      });
    } catch {
      console.warn('[Libby Magazine] Could not parse page image:', imageUrl);
    }
  });

  return pages;
}

function pageFilename(pageNumber: number): string {
  return `page-${String(pageNumber).padStart(3, '0')}.xhtml`;
}

function imageFilename(pageNumber: number): string {
  return `page-${String(pageNumber).padStart(3, '0')}.jpg`;
}

function createPageXhtml(page: MagazinePage): string {
  const image = imageFilename(page.pageNumber);

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml"
      xmlns:epub="http://www.idpf.org/2007/ops"
      xml:lang="en">
<head>
  <title>Page ${page.pageNumber}</title>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=${PAGE_WIDTH},height=${PAGE_HEIGHT}"/>
  <link rel="stylesheet" type="text/css" href="../styles.css"/>
</head>
<body>
  <div class="page">
    <img src="../images/${image}" alt="Magazine page ${page.pageNumber}"/>
  </div>
</body>
</html>`;
}

function createNavigation(metadata: MagazineMetadata, pages: MagazinePage[]): string {
  const pageLinks = pages
    .map((page) => {
      return `<li><a href="pages/${pageFilename(page.pageNumber)}">${page.pageNumber}</a></li>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml"
      xmlns:epub="http://www.idpf.org/2007/ops"
      xml:lang="en">
<head>
  <title>${escapeXml(metadata.title)}</title>
  <meta charset="UTF-8"/>
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>${escapeXml(metadata.title)}</h1>
    <ol>
      <li><a href="pages/page-001.xhtml">Cover</a></li>
    </ol>
  </nav>
  <nav epub:type="page-list" id="page-list">
    <h2>Pages</h2>
    <ol>
      ${pageLinks}
    </ol>
  </nav>
  <nav epub:type="landmarks">
    <h2>Guide</h2>
    <ol>
      <li><a epub:type="cover" href="pages/page-001.xhtml">Cover</a></li>
      <li><a epub:type="toc" href="nav.xhtml">Table of Contents</a></li>
    </ol>
  </nav>
</body>
</html>`;
}

function createPackage(
  metadata: MagazineMetadata,
  pages: MagazinePage[],
  modified: string,
  identifier: string
): string {
  const imageItems = pages
    .map((page) => {
      const properties = page.pageNumber === 1 ? ' properties="cover-image"' : '';

      return `<item id="image-${page.pageNumber}" href="images/${imageFilename(page.pageNumber)}" media-type="image/jpeg"${properties}/>`;
    })
    .join('\n');

  const pageItems = pages
    .map((page) => {
      return `<item id="page-${page.pageNumber}" href="pages/${pageFilename(page.pageNumber)}" media-type="application/xhtml+xml"/>`;
    })
    .join('\n');

  const spineItems = pages
    .map((page) => {
      // Put the cover on the right, then alternate left/right pages.
      const spread = page.pageNumber % 2 === 1 ? 'page-spread-right' : 'page-spread-left';

      return `<itemref idref="page-${page.pageNumber}" properties="${spread}"/>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf"
         xmlns:dc="http://purl.org/dc/elements/1.1/"
         version="3.0"
         unique-identifier="pub-id"
         prefix="rendition: http://www.idpf.org/vocab/rendition/# schema: https://schema.org/">
  <metadata>
    <dc:identifier id="pub-id">${identifier}</dc:identifier>
    <dc:title>${escapeXml(metadata.title)}</dc:title>
    <dc:creator>${escapeXml(metadata.creator)}</dc:creator>
    <dc:publisher>${escapeXml(metadata.publisher)}</dc:publisher>
    ${metadata.issueDate ? `<dc:date>${escapeXml(normalizeIssueDate(metadata.issueDate))}</dc:date>` : ''}
    <dc:language>en</dc:language>
    <dc:type>Magazine</dc:type>
    ${metadata.volume ? `<meta property="schema:volume">${escapeXml(metadata.volume)}</meta>` : ''}
    ${metadata.issueNumber ? `<meta property="schema:issueNumber">${escapeXml(metadata.issueNumber)}</meta>` : ''}
    <dc:description>${escapeXml(metadata.description)}</dc:description>
    <meta property="dcterms:modified">${modified}</meta>
    <meta property="rendition:layout">pre-paginated</meta>
    <meta property="rendition:spread">auto</meta>
    <meta property="rendition:orientation">auto</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml"
          media-type="application/xhtml+xml"
          properties="nav"/>
    <item id="styles" href="styles.css" media-type="text/css"/>
    ${imageItems}
    ${pageItems}
  </manifest>
  <spine page-progression-direction="ltr">
    ${spineItems}
  </spine>
</package>`;
}

function createStylesheet(): string {
  return `
html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  background: #000;
  overflow: hidden;
}

.page {
  display: flex;
  width: 100%;
  height: 100%;
  justify-content: center;
  align-items: center;
}

.page img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
`;
}

function addZipFile(zip: Zip, filename: string, contents: Uint8Array): void {
  const entry = new ZipPassThrough(filename);
  zip.add(entry);
  entry.push(contents, true);
}

async function downloadMagazine(
  pages: MagazinePage[],
  metadata: MagazineMetadata,
  onProgress: (message: string) => void
): Promise<Blob> {
  const chunks: BlobPart[] = [];

  let resolveZip!: (blob: Blob) => void;
  let rejectZip!: (error: Error) => void;

  const completed = new Promise<Blob>((resolve, reject) => {
    resolveZip = resolve;
    rejectZip = reject;
  });

  const zip = new Zip((error, chunk, final) => {
    if (error) {
      rejectZip(error);
      return;
    }

    if (chunk.length > 0) {
      chunks.push(chunk as BlobPart);
    }

    if (final) {
      resolveZip(new Blob(chunks, { type: 'application/epub+zip' }));
    }
  });

  try {
    // EPUB requires this to be the first ZIP entry and uncompressed.
    addZipFile(zip, 'mimetype', strToU8('application/epub+zip'));

    addZipFile(
      zip,
      'META-INF/container.xml',
      strToU8(`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0"
           xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="EPUB/package.opf"
              media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`)
    );

    addZipFile(zip, 'EPUB/styles.css', strToU8(createStylesheet()));

    onProgress(`Downloading page 1 of ${pages.length}...`);

    for (const page of pages) {
      const imageUrl = new URL(`/pages/${encodeURIComponent(page.id)}.jpg`, location.origin);

      const response = await fetch(imageUrl.href, {
        credentials: 'include',
        cache: 'force-cache',
      });

      if (!response.ok) {
        throw new Error(`Page ${page.pageNumber} failed to download (HTTP ${response.status}).`);
      }

      const imageData = new Uint8Array(await response.arrayBuffer());

      // Verify the response really contains a JPEG.
      if (
        imageData.length < 3 ||
        imageData[0] !== 0xff ||
        imageData[1] !== 0xd8 ||
        imageData[2] !== 0xff
      ) {
        throw new Error(`Page ${page.pageNumber} did not return a valid JPEG image.`);
      }

      const imageEntry = new ZipPassThrough(`EPUB/images/${imageFilename(page.pageNumber)}`);

      zip.add(imageEntry);
      imageEntry.push(imageData, true);

      addZipFile(
        zip,
        `EPUB/pages/${pageFilename(page.pageNumber)}`,
        strToU8(createPageXhtml(page))
      );

      onProgress(`Downloading page ${page.pageNumber} of ${pages.length}...`);
    }

    onProgress('Building EPUB navigation...');

    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    const identifier = `urn:uuid:${crypto.randomUUID()}`;

    addZipFile(zip, 'EPUB/nav.xhtml', strToU8(createNavigation(metadata, pages)));

    addZipFile(zip, 'EPUB/package.opf', strToU8(createPackage(metadata, pages, now, identifier)));

    onProgress('Finishing EPUB file...');

    zip.end();
  } catch (error) {
    rejectZip(error instanceof Error ? error : new Error(String(error)));
  }

  return completed;
}

function normalizeIssueDate(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';

  // Preserve an already machine-readable date.
  if (/^\d{4}(-\d{2}(-\d{2})?)?$/.test(trimmed)) return trimmed;

  // Convert common month/year entries such as "December 2026" to 2026-12.
  const monthMatch = trimmed.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (monthMatch) {
    const months = [
      'january',
      'february',
      'march',
      'april',
      'may',
      'june',
      'july',
      'august',
      'september',
      'october',
      'november',
      'december',
    ];
    const monthIndex = months.indexOf(monthMatch[1].toLowerCase());
    if (monthIndex >= 0) {
      return `${monthMatch[2]}-${String(monthIndex + 1).padStart(2, '0')}`;
    }
  }

  // If the user supplies another date format, retain it rather than guessing.
  return trimmed;
}

function getMagazineMetadata(): MagazineMetadata | null {
  const suggestedPublication = (document.title || 'Magazine')
    .replace(/\s*[-|:]\s*(Libby|OverDrive).*$/i, '')
    .trim();

  const publication = window.prompt('Magazine / publication title:', suggestedPublication);
  if (publication === null) return null;

  const issueDateInput = window.prompt(
    'Issue date (for example: December 2026 or 2026-12). Leave blank if unknown:',
    ''
  );
  if (issueDateInput === null) return null;

  const volume = window.prompt('Volume number (optional):', '');
  if (volume === null) return null;

  const issueNumber = window.prompt('Issue number (optional):', '');
  if (issueNumber === null) return null;

  const creator = window.prompt('Publisher / creator (optional):', publication.trim());
  if (creator === null) return null;

  const cleanPublication = publication.trim() || 'Magazine';
  const cleanDate = issueDateInput.trim();
  const cleanVolume = volume.trim();
  const cleanIssue = issueNumber.trim();
  const cleanCreator = creator.trim();

  const titleParts = [cleanPublication];
  if (cleanDate) titleParts.push(cleanDate);
  if (cleanVolume) titleParts.push(`Vol. ${cleanVolume}`);
  if (cleanIssue) titleParts.push(`No. ${cleanIssue}`);

  const title = titleParts.join(' — ');
  const issueDetails = [
    cleanDate ? `Issue date: ${cleanDate}` : '',
    cleanVolume ? `Volume: ${cleanVolume}` : '',
    cleanIssue ? `Issue number: ${cleanIssue}` : '',
  ]
    .filter(Boolean)
    .join('. ');

  return {
    publication: cleanPublication,
    issueDate: cleanDate,
    volume: cleanVolume,
    issueNumber: cleanIssue,
    creator: cleanCreator || cleanPublication,
    publisher: cleanCreator || cleanPublication,
    title,
    description: `${cleanPublication}${issueDetails ? `. ${issueDetails}` : ''}. Magazine issue presented as full-page images.`,
  };
}

function downloadBlob(blob: Blob, title: string): void {
  const safeName =
    title
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120) || 'Libby Magazine';

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = `${safeName}.epub`;
  anchor.style.display = 'none';

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60_000);
}

function createDownloadButton(): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.className = 'nav-action-item';
  wrapper.id = BUTTON_ID;

  const button = document.createElement('button');
  button.className = 'nav-action-item-button halo';
  button.type = 'button';
  button.setAttribute('aria-label', 'Download Magazine');

  const iconContainer = document.createElement('div');
  iconContainer.className = 'nav-action-item-icon';

  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');

  icon.setAttribute('viewBox', '0 0 64 64');
  icon.setAttribute('class', 'shibui-graphic icon');
  icon.setAttribute('aria-hidden', 'true');

  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');

  path.setAttribute('d', 'M32 8v32m-13-13 13 13 13-13M12 45v9h40v-9');

  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '4');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');

  icon.appendChild(path);
  iconContainer.appendChild(icon);

  const label = document.createElement('div');
  label.className = 'nav-action-item-label';
  label.textContent = 'Download Magazine';

  const description = document.createElement('div');
  description.className = 'nav-action-item-description';

  const appendix = document.createElement('div');
  appendix.className = 'nav-action-item-appendix';

  button.append(iconContainer, label, description, appendix);
  wrapper.appendChild(button);

  button.addEventListener('click', async () => {
    if (button.disabled) return;

    const pages = getMagazinePages();

    console.log('[Libby Magazine] Reader:', document.title);
    console.log('[Libby Magazine] Pages discovered:', pages.length);

    if (pages.length === 0) {
      alert(
        'No magazine pages were found. Please wait for the reader to finish loading and try again.'
      );
      return;
    }

    if (pages.length < 10) {
      alert(
        `Only ${pages.length} pages were detected. The magazine may not have loaded completely.`
      );
      return;
    }

    const metadata = getMagazineMetadata();
    if (!metadata) return;

    button.disabled = true;

    try {
      const blob = await downloadMagazine(pages, metadata, (message) => {
        label.textContent = message;
      });

      downloadBlob(blob, metadata.title);

      label.textContent = 'Download Magazine';

      alert(
        `Your EPUB is ready!\n\n` +
          `Magazine: ${metadata.title}\n` +
          `Pages: ${pages.length}\n\n` +
          'Check your browser downloads.'
      );
    } catch (error) {
      console.error('[Libby Magazine] EPUB creation failed:', error);

      label.textContent = 'Download Magazine';

      alert(
        'The magazine download failed:\n\n' +
          (error instanceof Error ? error.message : String(error)) +
          '\n\nPlease check the browser console for details.'
      );
    } finally {
      button.disabled = false;
    }
  });

  return wrapper;
}

function installMagazineButton(): void {
  if (!location.hostname.endsWith('.read.libbyapp.com')) return;

  const actionBar = document.querySelector('.nav-action-bar-right');

  if (!actionBar || document.getElementById(BUTTON_ID)) return;

  actionBar.appendChild(createDownloadButton());

  console.log('[Libby Magazine] Download button installed.');
}

function start(): void {
  installMagazineButton();

  const observer = new MutationObserver(() => {
    installMagazineButton();
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}

start();
