(function(){var f=Uint8Array,I=Uint16Array,V=Int32Array,Y=new f([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),W=new f([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),Ee=new f([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),B=function(t,e){for(var n=new I(31),r=0;r<31;++r)n[r]=e+=1<<t[r-1];for(var o=new V(n[30]),r=1;r<30;++r)for(var i=n[r];i<n[r+1];++i)o[i]=i-n[r]<<5|r;return{b:n,r:o}},S=B(Y,2),X=S.b,J=S.r;X[28]=258,J[258]=28;for(var L=B(W,0),ze=L.b,Ne=L.r,K=new I(32768),p=0;p<32768;++p){var E=(p&43690)>>1|(p&21845)<<1;E=(E&52428)>>2|(E&13107)<<2,E=(E&61680)>>4|(E&3855)<<4,K[p]=((E&65280)>>8|(E&255)<<8)>>1}for(var T=new f(288),p=0;p<144;++p)T[p]=8;for(var p=144;p<256;++p)T[p]=9;for(var p=256;p<280;++p)T[p]=7;for(var p=280;p<288;++p)T[p]=8;for(var Q=new f(32),p=0;p<32;++p)Q[p]=5;var _=function(t,e,n){return(e==null||e<0)&&(e=0),(n==null||n>t.length)&&(n=t.length),new f(t.subarray(e,n))},ee=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","invalid extra field","date not in range 1980-2099","filename too long","stream finishing","invalid zip data","comment too long"],y=function(t,e,n){var r=new Error(e||ee[t]);if(r.code=t,Error.captureStackTrace&&Error.captureStackTrace(r,y),!n)throw r;return r},te=new f(0),ne=(function(){for(var t=new Int32Array(256),e=0;e<256;++e){for(var n=e,r=9;--r;)n=(n&1&&-306674912)^n>>>1;t[e]=n}return t})(),re=function(){var t=-1;return{p:function(e){for(var n=t,r=0;r<e.length;++r)n=ne[n&255^e[r]]^n>>>8;t=n},d:function(){return~t}}},j=function(t,e){var n={};for(var r in t)n[r]=t[r];for(var r in e)n[r]=e[r];return n},m=function(t,e,n){for(;n;++e)t[e]=n,n>>>=8},b=function(t,e,n){for(;n;++e)n-=t[e]=n%256,n/=256},F=typeof TextEncoder<"u"&&new TextEncoder,ae=typeof TextDecoder<"u"&&new TextDecoder,ie=0;try{ae.decode(te,{stream:!0}),ie=1}catch{}function z(t,e){if(e){for(var n=new f(t.length),r=0;r<t.length;++r)n[r]=t.charCodeAt(r);return n}if(F)return F.encode(t);for(var o=t.length,i=new f(t.length+(t.length>>1)),u=0,a=function(c){i[u++]=c},r=0;r<o;++r){if(u+5>i.length){var l=new f(u+8+(o-r<<1));l.set(i),i=l}var s=t.charCodeAt(r);s<128||e?a(s):s<2048?(a(192|s>>6),a(128|s&63)):s>55295&&s<57344?(s=65536+((s&1023)<<10)|t.charCodeAt(++r)&1023,a(240|s>>18),a(128|s>>12&63),a(128|s>>6&63),a(128|s&63)):(a(224|s>>12),a(128|s>>6&63),a(128|s&63))}return _(i,0,u)}var A=function(t){var e=0;if(t)for(var n in t){var r=t[n].length;e+=r+4}return e>65535&&y(9),e},O=function(t,e,n){return Math.max(t,e,n)>4294967295?n<0?20:28:0},Z=function(t,e,n,r,o,i,u,a){var l=r.length,s=a&&a.length,c=n.extra,h=n.size;c&&c[1]&&y(9),m(t,e,u>=0?33639248:67324752),e+=4,u>=0&&(t[e++]=20,t[e++]=n.os),t[e]=20,e+=2,t[e++]=n.flag<<1|(i<0&&8),t[e++]=o&&8,t[e++]=n.compression,t[e++]=n.compression>>8;var g=new Date(n.mtime==null?Date.now():n.mtime),d=g.getFullYear()-1980;if((d<0||d>119)&&y(10),m(t,e,d<<25|g.getMonth()+1<<21|g.getDate()<<16|g.getHours()<<11|g.getMinutes()<<5|g.getSeconds()>>1),e+=4,i>=0){var U=O(h,i,u);if(U){var w=new f(U-4);c=j(c||{},{1:w}),b(w,0,h),b(w,8,i),u>=0&&(b(w,16,u),u=4294967295),h=i=4294967295}m(t,e,n.crc),m(t,e+4,i),m(t,e+8,h)}m(t,e+12,l),m(t,e+14,A(c)),e+=16,u>=0&&(m(t,e,s),m(t,e+6,n.attrs),m(t,e+10,u),e+=14),t.set(r,e),e+=l;for(var N in c){var v=c[N],x=v.length;m(t,e,+N),m(t,e+2,x),t.set(v,e+4),e+=4+x}return s&&(t.set(a,e),e+=s),e},oe=function(t,e){return t>65535||e>4294967295?98:22},se=function(t,e,n,r,o,i){(r>65535||i>4294967295)&&(m(t,e,101075792),t[e+4]=44,t[e+12]=t[e+14]=45,b(t,e+24,r),b(t,e+32,r),b(t,e+40,o),b(t,e+48,i),m(t,e+56,117853008),b(t,e+64,e+n),t[e+72]=1,r=65535,o=i=4294967295,e+=76),m(t,e,101010256),m(t,e+8,r),m(t,e+10,r),m(t,e+12,o),m(t,e+16,i)},R=(function(){function t(e){this.filename=e,this.c=re(),this.size=0,this.compression=0}return t.prototype.process=function(e,n){this.ondata(null,e,n)},t.prototype.push=function(e,n){this.ondata||y(5),this.c.p(e),this.size+=e.length,n&&(this.crc=this.c.d()),this.process(e,n||!1)},t})(),le=(function(){function t(e){this.ondata=e,this.u=[],this.d=1}return t.prototype.add=function(e){var n=this;this.ondata||y(5);try{this.d&2&&y(4+(this.d&1)*8);var r=z(e.filename),o=r.length,i=e.comment,u=i&&z(i),a=u?u.length:0,l=o!=e.filename.length||u&&i.length!=a,s=o+A(e.extra)+30;o>65535&&y(11),a>65535&&y(15);var c=new f(s);Z(c,0,e,r,l,-1,-1);var h=[c],g=function(){for(var v=0,x=h;v<x.length;v++){var D=x[v];n.ondata(null,D,!1)}h=[]},d=this.d;this.d=0;var U=this.u.length,w=j(e,{f:r,u:l,o:u,t:function(){e.terminate&&e.terminate()},r:function(){if(g(),d){var v=n.u[U+1];v?ue(v.r):n.d=1}d=1}}),N=0;e.ondata=function(v,x,D){if(v)n.ondata(v,x,D),n.terminate();else if(N+=x.length,h.push(x),D){var H=Math.max(N,e.size)>4294967295,P=new f(H?24:16);m(P,0,134695760),m(P,4,e.crc),b(P,8,N),b(P,H?16:12,e.size),h.push(P),w.c=N,w.b=s+N+P.length,w.crc=e.crc,w.size=e.size,d&&w.r(),d=1}else d&&g()},this.u.push(w)}catch(v){this.ondata(v,null,null)}},t.prototype.end=function(){var e=this;if(this.d&2){this.ondata(y(4+(this.d&1)*8,0,1),null,null);return}this.d?this.e():this.u.push({r:function(){e.d&1&&(e.u.splice(-1,1),e.e())},t:function(){}}),this.d=3},t.prototype.e=function(){for(var e=0,n=0,r=0,o=0,i=0,u=this.u;i<u.length;i++){var a=u[i];r+=46+a.f.length+A(a.extra)+O(a.size,a.c,o)+(a.o?a.o.length:0),o+=a.b}for(var l=new f(r+oe(this.u.length,o)),s=0,c=this.u;s<c.length;s++){var a=c[s];e=Z(l,e,a,a.f,a.u,a.c,n,a.o),n+=a.b}se(l,e,o,this.u.length,r,n),this.ondata(null,l,!0),this.d=2},t.prototype.terminate=function(){for(var e=0,n=this.u;e<n.length;e++)n[e].t();this.d=2},t})(),ue=typeof queueMicrotask=="function"?queueMicrotask:typeof setTimeout=="function"?setTimeout:function(t){t()},q="libby-magazine-download-button",ce=1417,pe=2062;function $(t){return t.replace(/[<>&"']/g,e=>({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;","'":"&apos;"})[e])}function me(){const t=document.querySelectorAll(".seekometer-page"),e=[],n=new Set;return t.forEach(r=>{const o=r.querySelector("img");if(!o)return;const i=o.getAttribute("data-thumbnail")||o.getAttribute("src");if(i)try{const u=new URL(i,location.href),a=u.pathname.match(/\/(?:thumbnails|pages)\/([^/]+)\.jpg$/i);if(!a)return;const l=a[1];if(n.has(l))return;n.add(l),e.push({id:l,thumbnailUrl:u.href,pageNumber:e.length+1})}catch{console.warn("[Libby Magazine] Could not parse page image:",i)}}),e}function C(t){return`page-${String(t).padStart(3,"0")}.xhtml`}function k(t){return`page-${String(t).padStart(3,"0")}.jpg`}function de(t){const e=k(t.pageNumber);return`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml"
      xmlns:epub="http://www.idpf.org/2007/ops"
      xml:lang="en">
<head>
  <title>Page ${t.pageNumber}</title>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=${ce},height=${pe}"/>
  <link rel="stylesheet" type="text/css" href="../styles.css"/>
</head>
<body>
  <div class="page">
    <img src="../images/${e}" alt="Magazine page ${t.pageNumber}"/>
  </div>
</body>
</html>`}function he(t,e){const n=e.map(r=>`<li><a href="pages/${C(r.pageNumber)}">${r.pageNumber}</a></li>`).join(`
`);return`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml"
      xmlns:epub="http://www.idpf.org/2007/ops"
      xml:lang="en">
<head>
  <title>${$(t.title)}</title>
  <meta charset="UTF-8"/>
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>${$(t.title)}</h1>
    <ol>
      <li><a href="pages/page-001.xhtml">Cover</a></li>
    </ol>
  </nav>
  <nav epub:type="page-list" id="page-list">
    <h2>Pages</h2>
    <ol>
      ${n}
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
</html>`}function ge(t,e,n,r){const o=e.map(a=>{const l=a.pageNumber===1?' properties="cover-image"':"";return`<item id="image-${a.pageNumber}" href="images/${k(a.pageNumber)}" media-type="image/jpeg"${l}/>`}).join(`
`),i=e.map(a=>`<item id="page-${a.pageNumber}" href="pages/${C(a.pageNumber)}" media-type="application/xhtml+xml"/>`).join(`
`),u=e.map(a=>{const l=a.pageNumber%2===1?"page-spread-right":"page-spread-left";return`<itemref idref="page-${a.pageNumber}" properties="${l}"/>`}).join(`
`);return`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf"
         xmlns:dc="http://purl.org/dc/elements/1.1/"
         version="3.0"
         unique-identifier="pub-id"
         prefix="rendition: http://www.idpf.org/vocab/rendition/# schema: https://schema.org/">
  <metadata>
    <dc:identifier id="pub-id">${r}</dc:identifier>
    <dc:title>${$(t.title)}</dc:title>
    <dc:creator>${$(t.creator)}</dc:creator>
    <dc:publisher>${$(t.publisher)}</dc:publisher>
    ${t.issueDate?`<dc:date>${$(we(t.issueDate))}</dc:date>`:""}
    <dc:language>en</dc:language>
    <dc:type>Magazine</dc:type>
    ${t.volume?`<meta property="schema:volume">${$(t.volume)}</meta>`:""}
    ${t.issueNumber?`<meta property="schema:issueNumber">${$(t.issueNumber)}</meta>`:""}
    <dc:description>${$(t.description)}</dc:description>
    <meta property="dcterms:modified">${n}</meta>
    <meta property="rendition:layout">pre-paginated</meta>
    <meta property="rendition:spread">auto</meta>
    <meta property="rendition:orientation">auto</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml"
          media-type="application/xhtml+xml"
          properties="nav"/>
    <item id="styles" href="styles.css" media-type="text/css"/>
    ${o}
    ${i}
  </manifest>
  <spine page-progression-direction="ltr">
    ${u}
  </spine>
</package>`}function fe(){return`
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
`}function M(t,e,n){const r=new R(e);t.add(r),r.push(n,!0)}async function ve(t,e,n){const r=[];let o,i;const u=new Promise((l,s)=>{o=l,i=s}),a=new le((l,s,c)=>{if(l){i(l);return}s.length>0&&r.push(s),c&&o(new Blob(r,{type:"application/epub+zip"}))});try{M(a,"mimetype",z("application/epub+zip")),M(a,"META-INF/container.xml",z(`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0"
           xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="EPUB/package.opf"
              media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`)),M(a,"EPUB/styles.css",z(fe())),n(`Downloading page 1 of ${t.length}...`);for(const c of t){const h=new URL(`/pages/${encodeURIComponent(c.id)}.jpg`,location.origin),g=await fetch(h.href,{credentials:"include",cache:"force-cache"});if(!g.ok)throw new Error(`Page ${c.pageNumber} failed to download (HTTP ${g.status}).`);const d=new Uint8Array(await g.arrayBuffer());if(d.length<3||d[0]!==255||d[1]!==216||d[2]!==255)throw new Error(`Page ${c.pageNumber} did not return a valid JPEG image.`);const U=new R(`EPUB/images/${k(c.pageNumber)}`);a.add(U),U.push(d,!0),M(a,`EPUB/pages/${C(c.pageNumber)}`,z(de(c))),n(`Downloading page ${c.pageNumber} of ${t.length}...`)}n("Building EPUB navigation...");const l=new Date().toISOString().replace(/\.\d{3}Z$/,"Z"),s=`urn:uuid:${crypto.randomUUID()}`;M(a,"EPUB/nav.xhtml",z(he(e,t))),M(a,"EPUB/package.opf",z(ge(e,t,l,s))),n("Finishing EPUB file..."),a.end()}catch(l){i(l instanceof Error?l:new Error(String(l)))}return u}function we(t){const e=t.trim();if(!e)return"";if(/^\d{4}(-\d{2}(-\d{2})?)?$/.test(e))return e;const n=e.match(/^([A-Za-z]+)\s+(\d{4})$/);if(n){const r=["january","february","march","april","may","june","july","august","september","october","november","december"].indexOf(n[1].toLowerCase());if(r>=0)return`${n[2]}-${String(r+1).padStart(2,"0")}`}return e}function ye(){const t=(document.title||"Magazine").replace(/\s*[-|:]\s*(Libby|OverDrive).*$/i,"").trim(),e=window.prompt("Magazine / publication title:",t);if(e===null)return null;const n=window.prompt("Issue date (for example: December 2026 or 2026-12). Leave blank if unknown:","");if(n===null)return null;const r=window.prompt("Volume number (optional):","");if(r===null)return null;const o=window.prompt("Issue number (optional):","");if(o===null)return null;const i=window.prompt("Publisher / creator (optional):",e.trim());if(i===null)return null;const u=e.trim()||"Magazine",a=n.trim(),l=r.trim(),s=o.trim(),c=i.trim(),h=[u];a&&h.push(a),l&&h.push(`Vol. ${l}`),s&&h.push(`No. ${s}`);const g=h.join(" — "),d=[a?`Issue date: ${a}`:"",l?`Volume: ${l}`:"",s?`Issue number: ${s}`:""].filter(Boolean).join(". ");return{publication:u,issueDate:a,volume:l,issueNumber:s,creator:c||u,publisher:c||u,title:g,description:`${u}${d?`. ${d}`:""}. Magazine issue presented as full-page images.`}}function be(t,e){const n=e.replace(/[<>:"/\\|?*\x00-\x1f]/g,"").replace(/\s+/g," ").trim().slice(0,120)||"Libby Magazine",r=URL.createObjectURL(t),o=document.createElement("a");o.href=r,o.download=`${n}.epub`,o.style.display="none",document.body.appendChild(o),o.click(),o.remove(),window.setTimeout(()=>{URL.revokeObjectURL(r)},6e4)}function $e(){const t=document.createElement("div");t.className="nav-action-item",t.id=q;const e=document.createElement("button");e.className="nav-action-item-button halo",e.type="button",e.setAttribute("aria-label","Download Magazine");const n=document.createElement("div");n.className="nav-action-item-icon";const r=document.createElementNS("http://www.w3.org/2000/svg","svg");r.setAttribute("viewBox","0 0 64 64"),r.setAttribute("class","shibui-graphic icon"),r.setAttribute("aria-hidden","true");const o=document.createElementNS("http://www.w3.org/2000/svg","path");o.setAttribute("d","M32 8v32m-13-13 13 13 13-13M12 45v9h40v-9"),o.setAttribute("fill","none"),o.setAttribute("stroke","currentColor"),o.setAttribute("stroke-width","4"),o.setAttribute("stroke-linecap","round"),o.setAttribute("stroke-linejoin","round"),r.appendChild(o),n.appendChild(r);const i=document.createElement("div");i.className="nav-action-item-label",i.textContent="Download Magazine";const u=document.createElement("div");u.className="nav-action-item-description";const a=document.createElement("div");return a.className="nav-action-item-appendix",e.append(n,i,u,a),t.appendChild(e),e.addEventListener("click",async()=>{if(e.disabled)return;const l=me();if(console.log("[Libby Magazine] Reader:",document.title),console.log("[Libby Magazine] Pages discovered:",l.length),l.length===0){alert("No magazine pages were found. Please wait for the reader to finish loading and try again.");return}if(l.length<10){alert(`Only ${l.length} pages were detected. The magazine may not have loaded completely.`);return}const s=ye();if(s){e.disabled=!0;try{be(await ve(l,s,c=>{i.textContent=c}),s.title),i.textContent="Download Magazine",alert(`Your EPUB is ready!

Magazine: ${s.title}
Pages: ${l.length}

Check your browser downloads.`)}catch(c){console.error("[Libby Magazine] EPUB creation failed:",c),i.textContent="Download Magazine",alert(`The magazine download failed:

`+(c instanceof Error?c.message:String(c))+`

Please check the browser console for details.`)}finally{e.disabled=!1}}}),t}function G(){if(!location.hostname.endsWith(".read.libbyapp.com"))return;const t=document.querySelector(".nav-action-bar-right");!t||document.getElementById(q)||(t.appendChild($e()),console.log("[Libby Magazine] Download button installed."))}function xe(){G(),new MutationObserver(()=>{G()}).observe(document.documentElement,{childList:!0,subtree:!0})}xe()})();
