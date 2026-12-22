/**
 * @vitest-environment-options {"url": "https://libbyapp.com"}
 */

import type { BookData } from '../../types/extension-book';
import {
  bookFolderName,
  isTrustedParentMessage,
  sanitizeFilename,
  validateBookData,
  validateOrigin,
} from '../../shared/validators';

describe('isTrustedParentMessage', () => {
  const parent = {} as Window;

  it('accepts a message from the parent on a Libby origin', () => {
    expect(isTrustedParentMessage({ origin: 'https://libbyapp.com', source: parent }, parent)).toBe(
      true
    );
  });

  it('rejects a message from another window, even on a Libby origin', () => {
    const other = {} as Window;
    expect(isTrustedParentMessage({ origin: 'https://libbyapp.com', source: other }, parent)).toBe(
      false
    );
  });

  it('rejects a message from the parent on a non-Libby origin', () => {
    for (const origin of [
      'https://evil.com',
      'https://libbyapp.com.evil.com',
      'http://libbyapp.com',
    ]) {
      expect(isTrustedParentMessage({ origin, source: parent }, parent)).toBe(false);
    }
  });
});

describe('validateOrigin', () => {
  it('should accept current window origin', () => {
    expect(validateOrigin('https://libbyapp.com')).toBe(true);
  });

  it('should accept valid listen.libbyapp.com origin', () => {
    expect(validateOrigin('https://listen.libbyapp.com')).toBe(true);
  });

  it('should accept listen.libbyapp.com with subdomain', () => {
    expect(validateOrigin('https://dewey-abc123.listen.libbyapp.com')).toBe(true);
  });

  it('should accept valid thunder.libbyapp.com origin', () => {
    expect(validateOrigin('https://thunder.libbyapp.com')).toBe(true);
  });

  it('should accept thunder.libbyapp.com with subdomain', () => {
    expect(validateOrigin('https://test-123.thunder.libbyapp.com')).toBe(true);
  });

  it('should reject invalid origins', () => {
    expect(validateOrigin('https://evil.com')).toBe(false);
    expect(validateOrigin('https://libbyapp.com.evil.com')).toBe(false);
    expect(validateOrigin('http://listen.libbyapp.com')).toBe(false); // http not https
  });
});

describe('validateBookData', () => {
  const validBookData: BookData = {
    metadata: {
      title: 'Test Book',
      authors: ['Test Author'],
      narrators: ['Test Narrator'],
      duration: 3600,
      coverUrl: 'https://example.com/cover.jpg',
    },
    chapters: [
      {
        index: 0,
        title: 'Chapter 1',
        url: 'https://example.com/chapter1.mp3',
        duration: 1800,
        startTime: 0,
      },
    ],
  };

  it('should accept valid book data', () => {
    expect(validateBookData(validBookData)).toBe(true);
  });

  it('should reject null or undefined', () => {
    expect(validateBookData(null)).toBe(false);
    expect(validateBookData(undefined)).toBe(false);
  });

  it('should reject non-object data', () => {
    expect(validateBookData('string')).toBe(false);
    expect(validateBookData(123)).toBe(false);
  });

  it('should reject data without metadata', () => {
    expect(validateBookData({ chapters: [] })).toBe(false);
  });

  it('should reject data with invalid metadata', () => {
    expect(validateBookData({ metadata: 'string', chapters: [] })).toBe(false);
  });

  it('should reject metadata without title', () => {
    expect(
      validateBookData({
        metadata: { authors: ['Author'] },
        chapters: [],
      })
    ).toBe(false);
  });

  it('should reject metadata without authors field', () => {
    expect(
      validateBookData({
        metadata: { title: 'Book' },
        chapters: [{ index: 0, title: 'Ch1', url: 'http://test.com/1.mp3', duration: 100 }],
      })
    ).toBe(false);
  });

  it('should reject metadata with non-array authors', () => {
    expect(
      validateBookData({
        metadata: { title: 'Book', authors: 'Single Author' },
        chapters: [{ index: 0, title: 'Ch1', url: 'http://test.com/1.mp3', duration: 100 }],
      })
    ).toBe(false);
  });

  it('should accept metadata with empty authors array', () => {
    expect(
      validateBookData({
        metadata: { title: 'Book', authors: [] },
        chapters: [{ index: 0, title: 'Ch1', url: 'http://test.com/1.mp3', duration: 100 }],
      })
    ).toBe(true);
  });

  it('should reject data without chapters', () => {
    expect(
      validateBookData({
        metadata: { title: 'Book', authors: ['Author'] },
      })
    ).toBe(false);
  });

  it('should reject data with empty chapters array', () => {
    expect(
      validateBookData({
        metadata: { title: 'Book', authors: ['Author'] },
        chapters: [],
      })
    ).toBe(false);
  });

  it('should reject chapters without required fields', () => {
    expect(
      validateBookData({
        metadata: { title: 'Book', authors: ['Author'] },
        chapters: [{ index: 0 }],
      })
    ).toBe(false);
  });

  it('should accept minimal valid book data', () => {
    const minimalData: BookData = {
      metadata: {
        title: 'Test',
        authors: ['Author'],
      },
      chapters: [
        {
          index: 0,
          title: 'Ch1',
          url: 'http://test.com/1.mp3',
          duration: 100,
        },
      ],
    };
    expect(validateBookData(minimalData)).toBe(true);
  });
});

describe('sanitizeFilename', () => {
  it('should remove invalid characters', () => {
    expect(sanitizeFilename('file/name')).toBe('file-name');
    expect(sanitizeFilename('file\\name')).toBe('file-name');
    expect(sanitizeFilename('file?name')).toBe('file-name');
    expect(sanitizeFilename('file*name')).toBe('file-name');
    expect(sanitizeFilename('file:name')).toBe('file-name');
    expect(sanitizeFilename('file|name')).toBe('file-name');
    expect(sanitizeFilename('file"name')).toBe('file-name');
    expect(sanitizeFilename('file<name>')).toBe('file-name-');
  });

  it('should truncate long filenames', () => {
    const longName = 'a'.repeat(300);
    expect(sanitizeFilename(longName).length).toBe(200);
  });

  it('should handle already valid filenames', () => {
    expect(sanitizeFilename('valid-filename.txt')).toBe('valid-filename.txt');
  });

  it('should handle empty strings', () => {
    expect(sanitizeFilename('')).toBe('');
  });
});

describe('bookFolderName', () => {
  it('keeps books whose titles sanitize to the same name in separate folders', () => {
    expect(bookFolderName({ title: 'A:B', libbyTitleId: '111' })).toBe('A-B (111)');
    expect(bookFolderName({ title: 'A?B', libbyTitleId: '222' })).toBe('A-B (222)');
  });

  it('keeps the title ID when a long title is shortened', () => {
    expect(bookFolderName({ title: 'x'.repeat(300), libbyTitleId: '123' })).toBe(
      'x'.repeat(180) + ' (123)'
    );
  });

  it('uses the title alone when the ID is missing or not numeric', () => {
    expect(bookFolderName({ title: 'Book' })).toBe('Book');
    expect(bookFolderName({ title: 'Book', libbyTitleId: '../x' })).toBe('Book');
  });
});
