/**
 * @jest-environment-options {"url": "https://dewey-abc.read.libbyapp.com/"}
 */

import { Zip, unzipSync, strFromU8 } from 'fflate';
let mutationCallback: MutationCallback | undefined;
describe('Libby magazine downloader', () => {
  beforeAll(async () => {
    jest.spyOn(global, 'MutationObserver').mockImplementation((callback: MutationCallback) => {
      mutationCallback = callback;
      return {
        observe: jest.fn(),
        disconnect: jest.fn(),
        takeRecords: jest.fn(),
      } as unknown as MutationObserver;
    });
    document.body.innerHTML = '<div class="nav-action-bar-right"></div>';
    await import('../../magazine');
  });

  beforeEach(() => {
    document.querySelectorAll('.seekometer-page').forEach((element) => element.remove());
    jest.spyOn(window, 'alert').mockImplementation(() => {});
    jest.spyOn(window, 'prompt').mockReturnValue(null);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    delete (global as any).fetch;
  });

  function addPages(count: number): void {
    for (let i = 1; i <= count; i++) {
      const page = document.createElement('div');
      page.className = 'seekometer-page';
      page.innerHTML = `<img src="/thumbnails/page-${i}.jpg">`;
      document.body.appendChild(page);
    }
  }

  function getDownloadButton(): HTMLButtonElement {
    const button = document.querySelector<HTMLButtonElement>(
      '#libby-magazine-download-button button'
    );

    if (!button) throw new Error('Magazine download button was not installed');

    return button;
  }

  it('installs the magazine download button', () => {
    expect(getDownloadButton()).toBeTruthy();
    expect(getDownloadButton().getAttribute('aria-label')).toBe('Download Magazine');
  });

  it('does not install duplicate download buttons', () => {
    expect(document.querySelectorAll('#libby-magazine-download-button')).toHaveLength(1);
  });

  it('reinstalls the download button when the navigation bar changes', () => {
    document.querySelector('#libby-magazine-download-button')?.remove();
    document.querySelector('.nav-action-bar-right')?.remove();

    const newNavigationBar = document.createElement('div');
    newNavigationBar.className = 'nav-action-bar-right';
    document.body.appendChild(newNavigationBar);

    expect(mutationCallback).toBeDefined();
    mutationCallback?.([], {} as MutationObserver);
    expect(getDownloadButton()).toBeTruthy();
  });

  it('warns when no magazine pages are found', async () => {
    getDownloadButton().click();

    expect(window.alert).toHaveBeenCalledWith(
      'No magazine pages were found. Please wait for the reader to finish loading and try again.'
    );
  });

  it('warns when fewer than ten pages are detected', () => {
    addPages(9);

    getDownloadButton().click();

    expect(window.alert).toHaveBeenCalledWith(
      'Only 9 pages were detected. The magazine may not have loaded completely.'
    );
  });

  it('ignores duplicate page IDs when counting magazine pages', () => {
    addPages(9);

    const duplicate = document.createElement('div');
    duplicate.className = 'seekometer-page';
    duplicate.innerHTML = '<img src="/thumbnails/page-1.jpg">';
    document.body.appendChild(duplicate);

    getDownloadButton().click();

    expect(window.alert).toHaveBeenCalledWith(
      'Only 9 pages were detected. The magazine may not have loaded completely.'
    );
  });

  it('skips pages with invalid image URLs', () => {
    addPages(10);

    const firstImage = document.querySelector('.seekometer-page img') as HTMLImageElement;
    firstImage.setAttribute('src', 'http://[');

    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    getDownloadButton().click();

    expect(warn).toHaveBeenCalledWith('[Libby Magazine] Could not parse page image:', 'http://[');

    expect(window.alert).toHaveBeenCalledWith(
      'Only 9 pages were detected. The magazine may not have loaded completely.'
    );
  });
  it('stops when the user cancels the publication prompt', () => {
    addPages(10);

    getDownloadButton().click();

    expect(window.prompt).toHaveBeenCalledWith('Magazine / publication title:', expect.any(String));
  });

  it('reports an HTTP error when a magazine page cannot be downloaded', async () => {
    addPages(10);

    (window.prompt as jest.Mock)
      .mockReturnValueOnce('Test & <Magazine>')
      .mockReturnValueOnce('December 2026')
      .mockReturnValueOnce('')
      .mockReturnValueOnce('')
      .mockReturnValueOnce(`Publisher's "Best"`);

    Object.defineProperty(global, 'fetch', {
      configurable: true,
      value: jest.fn().mockResolvedValue({
        ok: false,
        status: 403,
      } as Response),
    });

    getDownloadButton().click();

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(window.alert).toHaveBeenCalledWith(
      expect.stringContaining('Page 1 failed to download (HTTP 403).')
    );

    expect(getDownloadButton().disabled).toBe(false);
  });

  it('rejects downloaded data that is not a valid JPEG', async () => {
    addPages(10);

    (window.prompt as jest.Mock)
      .mockReturnValueOnce('Test & <Magazine>')
      .mockReturnValueOnce('December 2026')
      .mockReturnValueOnce('')
      .mockReturnValueOnce('')
      .mockReturnValueOnce(`Publisher's "Best"`);

    Object.defineProperty(global, 'fetch', {
      configurable: true,
      value: jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
      } as Response),
    });

    getDownloadButton().click();

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(window.alert).toHaveBeenCalledWith(
      expect.stringContaining('Page 1 did not return a valid JPEG image.')
    );

    expect(getDownloadButton().disabled).toBe(false);
  });
  it('preserves unrecognized issue date formats', async () => {
    addPages(10);

    (window.prompt as jest.Mock)
      .mockReturnValueOnce('Date Test Magazine')
      .mockReturnValueOnce('Winter 2026')
      .mockReturnValueOnce('')
      .mockReturnValueOnce('')
      .mockReturnValueOnce('Test Publisher');

    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0x00]);

    Object.defineProperty(global, 'fetch', {
      configurable: true,
      value: jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        arrayBuffer: async () => jpeg.buffer,
      } as Response),
    });

    const createObjectURL = jest.fn().mockReturnValue('blob:date-test');

    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: createObjectURL,
    });

    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    getDownloadButton().click();

    for (let i = 0; i < 50 && createObjectURL.mock.calls.length === 0; i++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }

    expect(createObjectURL).toHaveBeenCalledTimes(1);

    const epubBlob = createObjectURL.mock.calls[0][0] as Blob;

    const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(epubBlob);
    });

    const archive = unzipSync(new Uint8Array(buffer));
    const packageFile = strFromU8(archive['EPUB/package.opf']!);

    expect(packageFile).toContain('Winter 2026');
  });
  it('reports an error when the ZIP writer fails', async () => {
    addPages(10);

    (window.prompt as jest.Mock)
      .mockReturnValueOnce('Test Magazine')
      .mockReturnValueOnce('December 2026')
      .mockReturnValueOnce('')
      .mockReturnValueOnce('')
      .mockReturnValueOnce('Test Publisher');

    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0x00]);

    Object.defineProperty(global, 'fetch', {
      configurable: true,
      value: jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        arrayBuffer: async () => jpeg.buffer,
      } as Response),
    });

    jest.spyOn(Zip.prototype, 'end').mockImplementation(function (this: Zip) {
      this.ondata(
        Object.assign(new Error('ZIP generation failed'), { code: 0 }),
        new Uint8Array(),
        false
      );
    });

    getDownloadButton().click();

    for (let i = 0; i < 100 && (window.alert as jest.Mock).mock.calls.length === 0; i++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }

    expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('ZIP generation failed'));
    expect(getDownloadButton().disabled).toBe(false);
  });

  it('creates a valid EPUB containing all magazine pages', async () => {
    addPages(10);

    (window.prompt as jest.Mock)
      .mockReturnValueOnce('Test & <Magazine>')
      .mockReturnValueOnce('December 2026')
      .mockReturnValueOnce('2')
      .mockReturnValueOnce('3')
      .mockReturnValueOnce(`Publisher's "Best"`);

    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0x00]);

    Object.defineProperty(global, 'fetch', {
      configurable: true,
      value: jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        arrayBuffer: async () => jpeg.buffer,
      } as Response),
    });

    const createObjectURL = jest.fn().mockReturnValue('blob:magazine-test');
    const revokeObjectURL = jest.fn();
    let revokeCallback: TimerHandler | undefined;
    const originalSetTimeout = window.setTimeout.bind(window);

    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeObjectURL,
    });

    jest.spyOn(window, 'setTimeout').mockImplementation(((
      handler: TimerHandler,
      timeout?: number,
      ...args: unknown[]
    ) => {
      if (timeout === 60_000) {
        revokeCallback = handler;
        return 0 as unknown as number;
      }
      return originalSetTimeout(handler, timeout, ...args);
    }) as typeof window.setTimeout);

    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: createObjectURL,
    });

    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    getDownloadButton().click();

    // Wait for the asynchronous download and EPUB generation to finish.
    for (let i = 0; i < 50 && createObjectURL.mock.calls.length === 0; i++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(typeof revokeCallback).toBe('function');

    if (typeof revokeCallback === 'function') {
      revokeCallback();
    }

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:magazine-test');

    const epubBlob = createObjectURL.mock.calls[0][0] as Blob;
    const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(epubBlob);
    });

    const archive = unzipSync(new Uint8Array(buffer));

    const readFile = (name: string): string => strFromU8(archive[name]!);

    expect(readFile('mimetype')).toBe('application/epub+zip');
    expect(archive['META-INF/container.xml']).toBeDefined();
    expect(archive['EPUB/styles.css']).toBeDefined();
    expect(archive['EPUB/nav.xhtml']).toBeDefined();
    expect(archive['EPUB/package.opf']).toBeDefined();

    for (let page = 1; page <= 10; page++) {
      const number = String(page).padStart(3, '0');

      expect(archive[`EPUB/pages/page-${number}.xhtml`]).toBeDefined();
      expect(archive[`EPUB/images/page-${number}.jpg`]).toBeDefined();
    }

    const packageFile = readFile('EPUB/package.opf');

    expect(packageFile).toContain('Test &amp; &lt;Magazine&gt;');
    expect(packageFile).toContain('2026-12');
    expect(packageFile).toContain('Publisher&apos;s &quot;Best&quot;');

    expect(global.fetch).toHaveBeenCalledTimes(10);

    expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('Your EPUB is ready!'));

    expect(getDownloadButton().disabled).toBe(false);
  });
});
