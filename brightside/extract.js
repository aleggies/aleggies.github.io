/* Brightside text extraction for syllabi: PDF (pdf.js from cdnjs), Word .docx (built-in unzip), HTML and plain text. */
(function (root) {
  'use strict';
  var BS = root.BS || (root.BS = {});
  var PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';

  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
  function inflateRaw(bytes) {
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  // Read one file out of a zip (enough for .docx)
  BS.unzipFile = function (buf, wanted) {
    var b = new Uint8Array(buf), eocd = -1;
    for (var i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) if (u32(b, i) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return Promise.reject(new Error('not a zip'));
    var n = u16(b, eocd + 10), off = u32(b, eocd + 16);
    for (var k = 0; k < n; k++) {
      if (u32(b, off) !== 0x02014b50) break;
      var method = u16(b, off + 10), csize = u32(b, off + 20), nlen = u16(b, off + 28), elen = u16(b, off + 30), clen = u16(b, off + 32), lho = u32(b, off + 42);
      var name = new TextDecoder().decode(b.subarray(off + 46, off + 46 + nlen));
      if (name === wanted) {
        var start = lho + 30 + u16(b, lho + 26) + u16(b, lho + 28), data = b.subarray(start, start + csize);
        if (method === 0) return Promise.resolve(data);
        if (method === 8) return inflateRaw(data);
        return Promise.reject(new Error('zip method ' + method));
      }
      off += 46 + nlen + elen + clen;
    }
    return Promise.reject(new Error(wanted + ' not found'));
  };
  function decodeEntities(s) {
    return s.replace(/&#x([0-9a-f]+);/gi, function (m, h) { return String.fromCharCode(parseInt(h, 16)); }).replace(/&#(\d+);/g, function (m, d) { return String.fromCharCode(+d); })
      .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&amp;/g, '&');
  }
  BS.htmlToText = function (html) {
    return decodeEntities(String(html || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|tr|h\d|table|ul|ol)>/gi, '\n').replace(/<\/t[dh]>/gi, ' | ').replace(/<[^>]+>/g, ' '))
      .replace(/[ \t]+/g, ' ').replace(/\n\s+/g, '\n');
  };
  BS.docxToText = function (buf) {
    return BS.unzipFile(buf, 'word/document.xml').then(function (x) {
      var xml = new TextDecoder().decode(x);
      return decodeEntities(xml.replace(/<w:tab\/>/g, '\t').replace(/<\/w:tc>/g, ' | ').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, ''));
    });
  };
  var pdfLoading = null;
  function loadPdfJs() {
    if (root.pdfjsLib) return Promise.resolve(root.pdfjsLib);
    if (pdfLoading) return pdfLoading;
    pdfLoading = new Promise(function (res, rej) {
      if (typeof document === 'undefined') return rej(new Error('no document'));
      var s = document.createElement('script'); s.src = PDFJS + 'pdf.min.js';
      s.onload = function () { if (!root.pdfjsLib) return rej(new Error('pdf.js missing')); root.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; res(root.pdfjsLib); };
      s.onerror = function () { rej(new Error('could not load PDF reader (blocked by this site)')); };
      (document.head || document.documentElement).appendChild(s);
    });
    pdfLoading.catch(function () { pdfLoading = null; });
    return pdfLoading;
  }
  BS.pdfToText = function (buf, maxPages) {
    return loadPdfJs().then(function (lib) { return lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise; }).then(function (pdf) {
      var n = Math.min(pdf.numPages, maxPages || 15), out = [], p = Promise.resolve();
      for (var i = 1; i <= n; i++) (function (i) {
        p = p.then(function () { return pdf.getPage(i); }).then(function (pg) { return pg.getTextContent(); }).then(function (tc) {
          var line = ''; tc.items.forEach(function (it) { line += it.str + (it.hasEOL ? '\n' : ' '); }); out.push(line);
        });
      })(i);
      return p.then(function () { return out.join('\n'); });
    });
  };
  // Detect file type from bytes + content type, return text.
  BS.fileToText = function (buf, contentType, name) {
    var b = new Uint8Array(buf.slice(0, 8)); contentType = String(contentType || ''); name = String(name || '');
    if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return BS.pdfToText(buf);            // %PDF
    if (b[0] === 0x50 && b[1] === 0x4b) return BS.docxToText(buf);                                                // PK (docx)
    var txt = new TextDecoder().decode(buf);
    if (/html/i.test(contentType) || /\.html?$/i.test(name) || /<html|<body|<p[ >]/i.test(txt.slice(0, 3000))) return Promise.resolve(BS.htmlToText(txt));
    if (/text|json|xml/i.test(contentType) || /\.txt$/i.test(name)) return Promise.resolve(txt);
    return Promise.reject(new Error('unsupported file type ' + (contentType || name)));
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = BS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
