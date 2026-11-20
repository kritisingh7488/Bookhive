import test from 'node:test';
import assert from 'node:assert';
import AdmZip from 'adm-zip';
import fs from 'fs';
import path from 'path';
import { cleanHtmlForXhtml, generateEpub } from '../src/utils/epubHelper.js';

test('EPUB 3 Generator & XHTML Compliance Suite', async (t) => {
  await t.test('cleanHtmlForXhtml properly self-closes void tags and fixes tag mismatches', () => {
    // 1. Unclosed <br> inside <p> (Exact issue from user screenshot)
    const rawBr = '<p>The story begins here.<br>This is a second line of the story.</p>';
    const cleanBr = cleanHtmlForXhtml(rawBr);
    assert.strictEqual(
      cleanBr,
      '<p>The story begins here.<br/>This is a second line of the story.</p>',
      'Unclosed <br> must be converted to self-closing <br/>'
    );

    // 2. TipTap trailing break: <p><br class="ProseMirror-trailingBreak"></p>
    const tipTapBr = '<p><br class="ProseMirror-trailingBreak"></p>';
    const cleanTipTap = cleanHtmlForXhtml(tipTapBr);
    assert.strictEqual(
      cleanTipTap,
      '<p><br class="ProseMirror-trailingBreak"/></p>',
      'TipTap trailing break must be self-closing'
    );

    // 3. <hr> and <img> void tags
    const rawHrImg = '<p>Before</p><hr><p><img src="cover.jpg" alt="Cover"></p>';
    const cleanHrImg = cleanHtmlForXhtml(rawHrImg);
    assert.strictEqual(
      cleanHrImg,
      '<p>Before</p><hr/><p><img src="cover.jpg" alt="Cover"/></p>',
      'hr and img tags must be self-closing'
    );

    // 4. HTML entities conversion to XML entities
    const rawEntities = '<p>Word &nbsp; &mdash; &ndash; &copy; &bull; &euro; &pound;</p>';
    const cleanEntities = cleanHtmlForXhtml(rawEntities);
    assert.ok(!cleanEntities.includes('&nbsp;'), 'Named entity &nbsp; must not remain in XML');
    assert.ok(cleanEntities.includes('&#160;'), 'Named entity &nbsp; must become numeric &#160;');
    assert.ok(cleanEntities.includes('&#8212;'), '&mdash; must become numeric &#8212;');

    // 5. Bare ampersands
    const rawAmp = '<p>Jack & Jill and Rock & Roll</p>';
    const cleanAmp = cleanHtmlForXhtml(rawAmp);
    assert.strictEqual(
      cleanAmp,
      '<p>Jack &amp; Jill and Rock &amp; Roll</p>',
      'Bare ampersands must be escaped to &amp;'
    );

    // 6. Tag rebalancing
    const unclosed = '<p><b>Bold <i>italic</p>';
    const rebalanced = cleanHtmlForXhtml(unclosed);
    assert.strictEqual(
      rebalanced,
      '<p><b>Bold <i>italic</i></b></p>',
      'Nested tags must be closed in proper reverse order'
    );
  });

  await t.test('generateEpub creates valid EPUB 3 archive with compliant XHTML chapters', async () => {
    const tempDir = path.resolve('storage/test_epub');
    const outputPath = path.join(tempDir, `test_output_${Date.now()}.epub`);

    const mockBook = {
      _id: 'test-book-xml-compliance',
      title: 'XML Compliance Test Volume',
      authorName: 'Test Author',
      description: 'Testing that generated XHTML has no unclosed tags or XML errors.',
      language: 'en',
    };

    const mockChapters = [
      {
        chapterNumber: 1,
        title: 'Chapter 1: The Beginning',
        content: '<p>The story begins here.<br>This is a second line of the story.</p><blockquote><p>Quote with <br> break</p></blockquote>',
      },
      {
        chapterNumber: 2,
        title: 'Chapter 2: The Next Step',
        content: '<p>Paragraph with bare & symbol &nbsp; and an entity.</p><hr><p><img src="inline.png" alt="Test"></p>',
      },
    ];

    const result = await generateEpub(mockBook, mockChapters, outputPath);
    assert.strictEqual(result.success, true);
    assert.ok(fs.existsSync(outputPath), 'Output EPUB file must exist on disk');

    const zip = new AdmZip(outputPath);
    const ch1Text = zip.readAsText('OEBPS/chapter_1.xhtml');
    const ch2Text = zip.readAsText('OEBPS/chapter_2.xhtml');

    // Verify Chapter 1
    assert.ok(!ch1Text.includes('<br>'), 'Chapter 1 must NOT contain unclosed <br>');
    assert.ok(ch1Text.includes('<br/>'), 'Chapter 1 must contain self-closed <br/>');

    // Verify Chapter 2
    assert.ok(!ch2Text.includes('<hr>'), 'Chapter 2 must NOT contain unclosed <hr>');
    assert.ok(ch2Text.includes('<hr/>'), 'Chapter 2 must contain self-closed <hr/>');
    assert.ok(!ch2Text.includes('<img src="inline.png" alt="Test">'), 'Chapter 2 must NOT contain unclosed <img>');
    assert.ok(ch2Text.includes('<img src="inline.png" alt="Test"/>'), 'Chapter 2 must contain self-closed <img/>');
    assert.ok(ch2Text.includes('&amp;'), 'Bare & must be escaped in Chapter 2');

    // Clean up test file
    fs.unlinkSync(outputPath);
    if (fs.existsSync(tempDir)) {
      try { fs.rmdirSync(tempDir); } catch (e) {}
    }
  });
});
