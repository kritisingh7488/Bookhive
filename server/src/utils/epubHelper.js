import AdmZip from 'adm-zip';
import fs from 'fs';
import path from 'path';

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr'
]);

const HTML_ENTITY_MAP = {
  '&nbsp;': '&#160;',
  '&copy;': '&#169;',
  '&reg;': '&#174;',
  '&trade;': '&#8482;',
  '&mdash;': '&#8212;',
  '&ndash;': '&#8211;',
  '&hellip;': '&#8230;',
  '&lsquo;': '&#8216;',
  '&rsquo;': '&#8217;',
  '&sbquo;': '&#8218;',
  '&ldquo;': '&#8220;',
  '&rdquo;': '&#8221;',
  '&bdquo;': '&#8222;',
  '&bull;': '&#8226;',
  '&prime;': '&#8242;',
  '&Prime;': '&#8243;',
  '&oline;': '&#8254;',
  '&frasl;': '&#8260;',
  '&euro;': '&#8364;',
  '&pound;': '&#163;',
  '&yen;': '&#165;',
  '&cent;': '&#162;',
  '&deg;': '&#176;',
  '&plusmn;': '&#177;',
  '&times;': '&#215;',
  '&divide;': '&#247;',
  '&laquo;': '&#171;',
  '&raquo;': '&#187;',
  '&sect;': '&#167;',
  '&para;': '&#182;',
  '&middot;': '&#183;',
};

function normalizeAttributes(attrStr) {
  const attrRegex = /([a-zA-Z0-9:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  const parts = [];
  let m;
  while ((m = attrRegex.exec(attrStr)) !== null) {
    const name = m[1];
    let val = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : m[4]);
    if (val === undefined) {
      val = name;
    }
    const safeVal = val
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
    parts.push(`${name}="${safeVal}"`);
  }
  return parts.join(' ');
}

/**
 * Convert arbitrary HTML string into strictly valid, well-formed XHTML for EPUB 3.
 * Enforces self-closing void elements (<br/>, <hr/>, <img .../>), converts HTML entities,
 * balances open/close tags, and normalizes attributes.
 *
 * @param {string} html
 * @returns {string} valid XHTML fragment
 */
export function cleanHtmlForXhtml(html) {
  if (!html) return '';

  let str = String(html);

  // 1. Convert known HTML entities to numeric XML entities
  for (const [entity, replacement] of Object.entries(HTML_ENTITY_MAP)) {
    str = str.replaceAll(entity, replacement);
  }

  // 2. Escape bare ampersands not part of a valid XML entity or numeric entity
  str = str.replace(/&(?!([a-zA-Z]+|#\d+|#[xX][0-9a-fA-F]+);)/g, '&amp;');

  // Replace any unknown &name; that isn't one of the standard XML 5 (amp, lt, gt, quot, apos)
  str = str.replace(/&([a-zA-Z]+);/g, (match, name) => {
    if (['amp', 'lt', 'gt', 'quot', 'apos'].includes(name.toLowerCase())) {
      return `&${name.toLowerCase()};`;
    }
    return `&amp;${name};`;
  });

  // 3. Tokenize and rebalance tags + self-close void elements
  const tagRegex = /<\/?([a-zA-Z0-9:-]+)([^>]*?)(\/?)>/g;
  let result = '';
  let lastIndex = 0;
  const tagStack = [];

  let match;
  while ((match = tagRegex.exec(str)) !== null) {
    const [fullTag, rawTagName, rawAttrs, selfClosingSlash] = match;
    const tagName = rawTagName.toLowerCase();

    // Text prior to this tag
    const textBefore = str.slice(lastIndex, match.index);
    result += textBefore;
    lastIndex = match.index + fullTag.length;

    const isClosing = fullTag.startsWith('</');

    if (isClosing) {
      if (VOID_TAGS.has(tagName)) {
        // Void tags cannot have closing tags in XHTML; omit it
        continue;
      }
      const stackIdx = tagStack.lastIndexOf(tagName);
      if (stackIdx !== -1) {
        // Close all nested tags down to stackIdx in reverse order
        while (tagStack.length > stackIdx) {
          const popped = tagStack.pop();
          result += `</${popped}>`;
        }
      }
    } else {
      let attrs = rawAttrs.trim();
      if (attrs) {
        attrs = ' ' + normalizeAttributes(attrs);
      }

      if (VOID_TAGS.has(tagName)) {
        result += `<${tagName}${attrs}/>`;
      } else if (selfClosingSlash) {
        result += `<${tagName}${attrs}></${tagName}>`;
      } else {
        tagStack.push(tagName);
        result += `<${tagName}${attrs}>`;
      }
    }
  }

  // Append remaining text
  result += str.slice(lastIndex);

  // Close any remaining unclosed tags on the stack
  while (tagStack.length > 0) {
    const popped = tagStack.pop();
    result += `</${popped}>`;
  }

  return result;
}

/**
 * Sanitize plain HTML text for XML/XHTML compliance
 */
function escapeXml(unsafe) {
  if (!unsafe) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generate a valid, standard EPUB 3 file from a Book and its Chapters
 * @param {Object} book - Mongoose Book object or plain object
 * @param {Array} chapters - Array of Chapter objects ordered by chapterNumber
 * @param {String} outputPath - Absolute or relative file path to save the .epub
 * @returns {Promise<Object>} - { success: true, localPath, fileSize }
 */
export async function generateEpub(book, chapters, outputPath) {
  try {
    const zip = new AdmZip();

    // Ensure output directory exists
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // 1. mimetype MUST be the first file and uncompressed
    // AdmZip writeZip handles standard compression; mimetype should be stored
    zip.addFile('mimetype', Buffer.from('application/epub+zip', 'utf-8'), '', 0);

    // 2. META-INF/container.xml
    const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;
    zip.addFile('META-INF/container.xml', Buffer.from(containerXml, 'utf-8'));

    // 3. OEBPS/style.css
    const styleCss = `body {
  font-family: Georgia, Cambria, "Times New Roman", serif;
  line-height: 1.8;
  margin: 5%;
  color: #2D1A22;
  background-color: #FFFDFB;
}
h1, h2, h3 {
  font-family: Merriweather, Georgia, serif;
  color: #641E35;
  text-align: center;
  margin-top: 1.5em;
  margin-bottom: 0.8em;
}
h1 { font-size: 1.8em; }
h2 { font-size: 1.4em; }
p {
  margin-bottom: 1.2em;
  text-indent: 1.5em;
  text-align: justify;
}
p:first-of-type {
  text-indent: 0;
}
blockquote {
  font-style: italic;
  margin: 1.5em 2em;
  padding-left: 1em;
  border-left: 3px solid #D9A0AD;
  color: #5A3543;
}
hr {
  border: 0;
  height: 1px;
  background-color: #D9A0AD;
  margin: 2em auto;
  width: 40%;
}`;
    zip.addFile('OEBPS/style.css', Buffer.from(styleCss, 'utf-8'));

    // 4. Generate Chapter XHTML files
    const chapterFiles = [];
    const validChapters = chapters && chapters.length > 0 ? chapters : [
      {
        chapterNumber: 1,
        title: 'Chapter 1',
        content: '<p>The story begins here.</p>',
      }
    ];

    validChapters.forEach((ch, idx) => {
      const fileName = `chapter_${idx + 1}.xhtml`;
      chapterFiles.push({
        id: `chap_${idx + 1}`,
        fileName,
        title: ch.title || `Chapter ${idx + 1}`,
        chapterNumber: ch.chapterNumber || idx + 1,
      });

      // Prepare clean XHTML content
      let rawContent = ch.content || '';
      // Ensure basic paragraph wrapping if plain text
      if (
        !rawContent.includes('<p>') &&
        !rawContent.includes('<div>') &&
        !rawContent.includes('<h1>') &&
        !rawContent.includes('<h2>') &&
        !rawContent.includes('<h3>')
      ) {
        rawContent = rawContent
          .split(/\n+/)
          .map((line) => `<p>${escapeXml(line.trim())}</p>`)
          .join('\n');
      }

      // Convert HTML into strictly compliant, well-formed XHTML
      const bodyHtml = cleanHtmlForXhtml(rawContent);

      const chapterXhtml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${escapeXml(book.language || 'en')}">
<head>
  <meta charset="UTF-8"/>
  <title>${escapeXml(ch.title || `Chapter ${idx + 1}`)}</title>
  <link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body>
  <h1>${escapeXml(ch.title || `Chapter ${idx + 1}`)}</h1>
  ${bodyHtml}
</body>
</html>`;
      zip.addFile(`OEBPS/${fileName}`, Buffer.from(chapterXhtml, 'utf-8'));
    });

    // 5. OEBPS/toc.ncx (EPUB 2 / EPUB.js fallback compatibility)
    const navPoints = chapterFiles
      .map(
        (cf, i) => `    <navPoint id="navPoint-${i + 1}" playOrder="${i + 1}">
      <navLabel><text>${escapeXml(cf.title)}</text></navLabel>
      <content src="${cf.fileName}"/>
    </navPoint>`
      )
      .join('\n');

    const tocNcx = `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="urn:uuid:${book._id || 'bookhive-manuscript'}"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle>
    <text>${escapeXml(book.title)}</text>
  </docTitle>
  <navMap>
${navPoints}
  </navMap>
</ncx>`;
    zip.addFile('OEBPS/toc.ncx', Buffer.from(tocNcx, 'utf-8'));

    // 6. OEBPS/nav.xhtml (EPUB 3 navigation document)
    const tocList = chapterFiles
      .map((cf) => `        <li><a href="${cf.fileName}">${escapeXml(cf.title)}</a></li>`)
      .join('\n');

    const navXhtml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${escapeXml(book.language || 'en')}">
<head>
  <meta charset="UTF-8"/>
  <title>Table of Contents</title>
  <link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>Table of Contents</h1>
    <ol>
${tocList}
    </ol>
  </nav>
</body>
</html>`;
    zip.addFile('OEBPS/nav.xhtml', Buffer.from(navXhtml, 'utf-8'));

    // 7. OEBPS/content.opf (Package metadata, manifest, and spine)
    const manifestItems = chapterFiles
      .map(
        (cf) =>
          `    <item id="${cf.id}" href="${cf.fileName}" media-type="application/xhtml+xml"/>`
      )
      .join('\n');

    const spineItems = chapterFiles
      .map((cf) => `    <itemref idref="${cf.id}"/>`)
      .join('\n');

    const contentOpf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="pub-id">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="pub-id">urn:uuid:${book._id || 'bookhive-manuscript'}</dc:identifier>
    <dc:title>${escapeXml(book.title)}</dc:title>
    <dc:creator>${escapeXml(book.authorName || 'BookHive Author')}</dc:creator>
    <dc:description>${escapeXml(book.description ? String(book.description).replace(/<[^>]*>/g, '').trim() : '')}</dc:description>
    <dc:language>${escapeXml(book.language || 'en')}</dc:language>
    <dc:publisher>BookHive Publishing</dc:publisher>
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</meta>
  </metadata>
  <manifest>
    <item id="style" href="style.css" media-type="text/css"/>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
${manifestItems}
  </manifest>
  <spine toc="ncx">
${spineItems}
  </spine>
</package>`;
    zip.addFile('OEBPS/content.opf', Buffer.from(contentOpf, 'utf-8'));

    // Write file to disk
    zip.writeZip(outputPath);
    const stats = fs.statSync(outputPath);

    return {
      success: true,
      localPath: outputPath,
      fileSize: stats.size,
    };
  } catch (error) {
    console.error('[EPUB Generator] Failed to build EPUB:', error);
    throw error;
  }
}

/**
 * Parse an uploaded EPUB file, extract metadata and chapters
 * @param {String} filePath - Path to uploaded .epub file on disk
 * @returns {Promise<Object>} - { title, authorName, description, language, chapters }
 */
export async function parseEpub(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      throw new Error('EPUB file not found on disk');
    }

    const zip = new AdmZip(filePath);
    const entries = zip.getEntries();

    // 1. Find rootfile from META-INF/container.xml
    let opfPath = 'OEBPS/content.opf';
    const containerEntry = entries.find((e) => e.entryName === 'META-INF/container.xml');
    if (containerEntry) {
      const containerText = containerEntry.getData().toString('utf-8');
      const match = containerText.match(/full-path=["']([^"']+)["']/i);
      if (match && match[1]) {
        opfPath = match[1];
      }
    }

    const opfEntry = entries.find((e) => e.entryName === opfPath);
    if (!opfEntry) {
      throw new Error('Invalid EPUB: package OPF file missing.');
    }

    const opfText = opfEntry.getData().toString('utf-8');
    const opfDir = path.dirname(opfPath);

    // Extract metadata
    const titleMatch = opfText.match(/<dc:title[^>]*>([^<]+)<\/dc:title>/i);
    const title = titleMatch ? titleMatch[1].trim() : path.basename(filePath, '.epub');

    const creatorMatch = opfText.match(/<dc:creator[^>]*>([^<]+)<\/dc:creator>/i);
    const authorName = creatorMatch ? creatorMatch[1].trim() : 'Unknown Author';

    const descMatch = opfText.match(/<dc:description[^>]*>([\s\S]*?)<\/dc:description>/i);
    const description = descMatch ? descMatch[1].replace(/<[^>]*>/g, '').trim() : '';

    const langMatch = opfText.match(/<dc:language[^>]*>([^<]+)<\/dc:language>/i);
    const language = langMatch ? langMatch[1].trim() : 'en';

    // Parse manifest items: id -> href
    const manifestMap = new Map();
    const itemRegex = /<item\s+[^>]*id=["']([^"']+)["'][^>]*href=["']([^"']+)["'][^>]*\/?>(?:<\/item>)?/gi;
    let itemMatch;
    while ((itemMatch = itemRegex.exec(opfText)) !== null) {
      manifestMap.set(itemMatch[1], itemMatch[2]);
    }
    // Also try reversed attribute order (href before id)
    const itemRegexAlt = /<item\s+[^>]*href=["']([^"']+)["'][^>]*id=["']([^"']+)["'][^>]*\/?>(?:<\/item>)?/gi;
    while ((itemMatch = itemRegexAlt.exec(opfText)) !== null) {
      manifestMap.set(itemMatch[2], itemMatch[1]);
    }

    // Parse spine items (order of reading)
    const spineItemIds = [];
    const spineRegex = /<itemref\s+[^>]*idref=["']([^"']+)["'][^>]*\/?>(?:<\/itemref>)?/gi;
    let spineMatch;
    while ((spineMatch = spineRegex.exec(opfText)) !== null) {
      spineItemIds.push(spineMatch[1]);
    }

    // Extract chapter contents
    const chapters = [];
    let chapIndex = 1;

    for (const idref of spineItemIds) {
      const relHref = manifestMap.get(idref);
      if (!relHref) continue;

      // Filter out non-chapter files (cover, nav, toc)
      if (relHref.toLowerCase().includes('nav.xhtml') || relHref.toLowerCase().includes('toc.')) {
        continue;
      }

      const fullEntryPath = opfDir === '.' || !opfDir ? relHref : `${opfDir}/${relHref}`.replace(/\\/g, '/');
      const entry = entries.find(
        (e) => e.entryName === fullEntryPath || e.entryName.endsWith(relHref)
      );

      if (entry) {
        const xhtmlText = entry.getData().toString('utf-8');

        // Extract Title from <title> or <h1> or <h2>
        let chapterTitle = `Chapter ${chapIndex}`;
        const h1Match = xhtmlText.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        const h2Match = xhtmlText.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
        const titleTagMatch = xhtmlText.match(/<title[^>]*>([\s\S]*?)<\/title>/i);

        if (h1Match) {
          chapterTitle = h1Match[1].replace(/<[^>]*>/g, '').trim();
        } else if (h2Match) {
          chapterTitle = h2Match[1].replace(/<[^>]*>/g, '').trim();
        } else if (titleTagMatch && !titleTagMatch[1].toLowerCase().includes('untitled')) {
          chapterTitle = titleTagMatch[1].replace(/<[^>]*>/g, '').trim();
        }

        // Extract Body Content
        let bodyContent = xhtmlText;
        const bodyMatch = xhtmlText.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        if (bodyMatch) {
          bodyContent = bodyMatch[1].trim();
        }

        // Clean out inline styles or script tags if any
        bodyContent = bodyContent.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');

        // Word count
        const plainText = bodyContent.replace(/<[^>]*>/g, ' ').trim();
        const words = plainText.split(/\s+/).filter(Boolean);
        const wordCount = words.length;

        // Skip completely empty files
        if (wordCount > 5 || bodyContent.length > 50) {
          chapters.push({
            chapterNumber: chapIndex,
            title: chapterTitle || `Chapter ${chapIndex}`,
            content: bodyContent,
            wordCount,
          });
          chapIndex++;
        }
      }
    }

    return {
      title,
      authorName,
      description: description || `Imported manuscript: ${title}`,
      language,
      chapters,
    };
  } catch (error) {
    console.error('[EPUB Parser] Failed to parse EPUB:', error);
    throw error;
  }
}
