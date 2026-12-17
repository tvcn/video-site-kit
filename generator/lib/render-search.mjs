// Static full-library search view, extracted from render.mjs (V4-36).
export function createSearchView({ esc, iconArrow }) {
function searchView(lang, prefix, index) {
  const zh = lang === 'zh';
  const langPrefix = zh ? '' : 'en/';
  const siteName = {
    main: zh ? '主站' : 'Main', story: zh ? '故事' : 'Story', shoot: zh ? '拍摄' : 'Shoot',
    post: zh ? '后期' : 'Post', ai: 'AI', animation: zh ? '动画' : 'Animation',
    formats: zh ? '片型' : 'Formats', tools: zh ? '工具' : 'Tools', context: zh ? '影像史' : 'History'
  };
  const searchUi = {
    hint: zh ? '输入关键词开始搜索。' : 'Type a keyword to start.',
    loading: zh ? '正在加载搜索索引…' : 'Loading the search index…',
    failed: zh ? '搜索索引未能加载。请刷新重试，或' : 'The search index failed to load. Refresh to retry, or',
    browse: zh ? '浏览全部文章' : 'browse all articles',
    none: zh ? '没有匹配的文章。换个更短的关键词，或试试：' : 'No matching guides. Try a shorter keyword, or one of these:',
    count: zh ? '条结果' : 'results',
    first24: zh ? '（显示前 24 条，可用方向键选择）' : ' (first 24, use arrow keys)',
    keyHint: zh ? '按 / 或 Ctrl+K 聚焦搜索' : 'Press / or Ctrl+K to search',
    popular: zh ? ['构图', '曝光', '录音', '调色', '剪辑', 'LUT', '分镜', '器材'] : ['composition', 'exposure', 'sound', 'color', 'editing', 'LUT', 'storyboard', 'gear']
  };
  const defaultPicks = ['logline', 'exposure-check', 'sound', 'primary-correction', 'prompt-structure', 'copyright'];
  const defaultCards = defaultPicks.map((id) => index[lang].find((x) => x.id === id)).filter(Boolean).map((x) => `<a class="search-result" href="${x.url}"><span class="result-type">${esc(siteName[x.site] || x.site)}</span><span><span class="result-title">${esc(x.title)}</span><span class="result-summary">${esc(x.summary)}</span></span></a>`).join('');
  const indexUrl = `${prefix}search-index-global-${lang}.json`;
  const siteOrder = ['main', 'story', 'shoot', 'post', 'ai', 'animation', 'formats', 'tools', 'context'];
  const availableSites = siteOrder.filter((id) => id === 'ai' || index[lang].some((x) => x.site === id));
  const filterChips = `<button type="button" class="search-filter is-active" data-site="" aria-pressed="true">${zh ? '全部站点' : 'All sites'}</button>${availableSites.map((id) => `<button type="button" class="search-filter" data-site="${id}" aria-pressed="false">${esc(siteName[id] || id)}</button>`).join('')}`;
  return `<div class="wrap"><div class="page-head"><p class="eyebrow">SEARCH</p><h1>${zh ? '搜索全站' : 'Search the library'}</h1></div>
    <div class="search-shell"><label class="search-box"><input id="staticSearchInput" type="search" placeholder="${zh ? '例如：三幕、手持、LUT、录音' : 'e.g. three acts, handheld, LUT, sound'}" aria-label="${zh ? '搜索全站' : 'Search the library'}" aria-describedby="searchStatus" autocomplete="off" spellcheck="false"><span class="search-kbd" aria-hidden="true">/</span></label><div class="search-filters" id="searchFilters" role="group" aria-label="${zh ? '按站点筛选' : 'Filter by site'}">${filterChips}</div><p class="search-status" id="searchStatus" role="status"></p><div id="staticSearchResults" aria-live="polite" aria-atomic="false"><p class="search-hint">${esc(searchUi.hint)}</p></div></div>
    <div class="search-suggest"><p class="eyebrow">${zh ? '常搜 / POPULAR' : 'POPULAR / 常搜'}</p><div class="search-chips">${searchUi.popular.map((word) => `<a href="?q=${encodeURIComponent(word)}">${esc(word)}</a>`).join('')}</div></div>
    <div class="search-default" id="searchDefault"><div class="home-block-head"><div><p class="eyebrow">START / 06</p><h2>${zh ? '先读这几篇' : 'Start with these'}</h2></div><a href="${prefix}${langPrefix}articles/">${zh ? '全部文章' : 'All guides'} ${iconArrow}</a></div><div class="search-default-grid">${defaultCards}</div></div>
    <noscript><p class="search-hint">${zh ? '需要开启 JavaScript 才能搜索；也可以直接' : 'JavaScript is required to search; you can also'} <a href="${prefix}${langPrefix}articles/">${zh ? '浏览全部文章' : 'browse all articles'}</a>${zh ? '。' : '.'}</p></noscript>
  </div>
  <script>
  (function(){
    var INDEX_URL=${JSON.stringify(indexUrl)};
    var siteName=${JSON.stringify(siteName)};
    var UI=${JSON.stringify(searchUi)};
    var articlesUrl=${JSON.stringify(`${prefix}${langPrefix}articles/`)};
    var input=document.getElementById('staticSearchInput');
    var out=document.getElementById('staticSearchResults');
    var statusEl=document.getElementById('searchStatus');
    var defaultBox=document.getElementById('searchDefault');
    var filterBox=document.getElementById('searchFilters');
    var activeSite='', index=[], ready=false, pending=false, activeIdx=-1, hits=[];
    if(filterBox){
      filterBox.addEventListener('click',function(e){
        var b=e.target.closest('[data-site]'); if(!b)return;
        activeSite=b.getAttribute('data-site')||'';
        Array.prototype.forEach.call(filterBox.querySelectorAll('[data-site]'),function(x){var on=x===b;x.classList.toggle('is-active',on);x.setAttribute('aria-pressed',on?'true':'false')});
        render();
      });
    }
    function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
    function escRe(s){return String(s).replace(/[.*+?^\${}()|[\\]\\\\]/g,'\\\\$&')}
    function syncQuery(){
      var params=new URLSearchParams(location.search);
      var value=input.value.trim();
      if(value) params.set('q',value); else params.delete('q');
      if(activeSite) params.set('site',activeSite); else params.delete('site');
      var query=params.toString();
      try{history.replaceState(null,'',location.pathname+(query?'?'+query:''))}catch(e){}
    }
    function rawTerms(q){return q.toLowerCase().split(/\\s+/).filter(Boolean)}
    function expand(terms){
      var seen={}, out=[];
      function add(t){if(t&&!seen[t]){seen[t]=true;out.push(t)}}
      terms.forEach(function(t){
        add(t);
        if(/[\\u4e00-\\u9fff]/.test(t)&&t.length>=2){
          for(var i=0;i<t.length-1;i++){
            var seg=t.slice(i,i+2);
            if(/^[\\u4e00-\\u9fff]{2}$/.test(seg)) add(seg);
          }
        }
      });
      return out;
    }
    function highlight(text, toks){
      var s=esc(text);
      var sorted=toks.filter(function(t){return t.length>=1}).slice().sort(function(a,b){return b.length-a.length}).slice(0,12);
      if(!sorted.length) return s;
      try{
        var re=new RegExp('('+sorted.map(escRe).join('|')+')','gi');
        return s.replace(re,'<mark class="search-hit">$1</mark>');
      }catch(e){return s}
    }
    function scoreDoc(x, terms, expanded){
      var title=(x.title||'').toLowerCase(), summary=(x.summary||'').toLowerCase();
      var headings=(x.headings||[]).join(' ').toLowerCase(), keywords=(x.keywords||[]).join(' ').toLowerCase(), excerpt=(x.excerpt||'').toLowerCase();
      var score=0, direct=0;
      terms.forEach(function(t){
        var hit=title.indexOf(t)>=0||summary.indexOf(t)>=0||headings.indexOf(t)>=0||keywords.indexOf(t)>=0||excerpt.indexOf(t)>=0;
        if(hit){direct++;score+=5}
      });
      expanded.forEach(function(t){
        if(t.length<2) return;
        if(title.indexOf(t)>=0) score+=6;
        if(headings.indexOf(t)>=0) score+=3;
        if(keywords.indexOf(t)>=0) score+=2.5;
        if(summary.indexOf(t)>=0) score+=2;
        if(excerpt.indexOf(t)>=0) score+=0.7;
      });
      if(terms.length>1 && direct===terms.length) score+=8;
      if(title.indexOf(terms.join(' '))>=0) score+=6;
      return score>0?score+direct:0;
    }
    function updateDefault(){if(defaultBox) defaultBox.style.display=(input.value.trim()||activeSite)?'none':''}
    function setStatus(text){if(statusEl) statusEl.textContent=text||''}
    function render(){
      updateDefault();
      var q=input.value.trim();
      if(!q&&!activeSite){out.innerHTML='<p class="search-hint">'+esc(UI.hint)+'</p>';setStatus('');hits=[];activeIdx=-1;return}
      if(!ready){out.innerHTML='<p class="search-hint">'+esc(UI.loading)+'</p>';pending=true;return}
      var lower=q.toLowerCase();
      var terms=rawTerms(lower);
      if(terms.length){try{var rk='tvcn.v3.recentSearches';var rs=JSON.parse(localStorage.getItem(rk)||'[]');if(!Array.isArray(rs))rs=[];rs=[q].concat(rs.filter(function(x){return x!==q})).slice(0,6);localStorage.setItem(rk,JSON.stringify(rs))}catch(e){}}
      var expanded=expand(terms);
      var pool=index.filter(function(x){return !activeSite||x.site===activeSite});
      var scored=[];
      if(terms.length){
        pool.forEach(function(x){var s=scoreDoc(x,terms,expanded);if(s>0)scored.push([s,x])});
        scored.sort(function(a,b){return b[0]-a[0]||a[1].title.localeCompare(b[1].title)});
      } else {
        pool.forEach(function(x){scored.push([1,x])});
      }
      hits=scored.slice(0,24).map(function(p){return p[1]});
      activeIdx=-1;
      if(!hits.length){
        out.innerHTML='<div class="empty"><p class="search-hint">'+esc(UI.none)+'</p><div class="search-empty-suggest">'+UI.popular.map(function(w){return '<a href="?q='+encodeURIComponent(w)+'">'+esc(w)+'</a>'}).join('')+'<a href="'+articlesUrl+'">'+esc(UI.browse)+'</a></div></div>';
        setStatus('0 '+UI.count);
        return;
      }
      var hlToks=expanded.filter(function(t){return t.length>=2}).concat(terms).filter(function(t,i,a){return a.indexOf(t)===i});
      var html='<p class="search-count">'+scored.length+' '+esc(UI.count)+(scored.length>24?' '+esc(UI.first24):'')+'</p><div class="search-results" role="list">';
      html+=hits.map(function(x,i){
        return '<a class="search-result" role="listitem" data-idx="'+i+'" href="'+x.url+'"><span class="result-type">'+esc(siteName[x.site]||x.site)+'</span><span><span class="result-title">'+highlight(x.title,hlToks)+'</span><span class="result-summary">'+highlight(x.summary,hlToks)+'</span>'+(x.headings&&x.headings.length?'<span class="search-meta">'+highlight(x.headings.slice(0,3).join(' · '),hlToks)+'</span>':'')+'</span></a>';
      }).join('');
      html+='</div>';
      out.innerHTML=html;
      setStatus(scored.length+' '+UI.count);
    }
    function update(){render();syncQuery()}
    function moveActive(delta){
      if(!hits.length) return;
      if(activeIdx<0) activeIdx=delta>0?0:0; else activeIdx=(activeIdx+delta+hits.length)%hits.length;
      var nodes=out.querySelectorAll('.search-result');
      Array.prototype.forEach.call(nodes,function(n,i){n.classList.toggle('is-active',i===activeIdx);if(i===activeIdx&&n.scrollIntoView)n.scrollIntoView({block:'nearest'})});
    }
    input.addEventListener('input',update);
    input.addEventListener('keydown',function(e){
      if(e.key==='ArrowDown'){e.preventDefault();moveActive(1)}
      else if(e.key==='ArrowUp'){e.preventDefault();moveActive(-1)}
      else if(e.key==='Enter'){
        var target=hits.length?hits[activeIdx>=0?activeIdx:0]:null;
        if(target){e.preventDefault();location.href=target.url}
      } else if(e.key==='Escape'){
        if(input.value){input.value='';update()}else{input.blur()}
      }
    });
    document.addEventListener('keydown',function(e){
      var tag=(e.target&&e.target.tagName)||'';var typing=/^(INPUT|TEXTAREA|SELECT)$/.test(tag);
      if(e.key==='/'&&!typing&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();input.focus();input.select()}
      else if((e.key==='k'||e.key==='K')&&(e.metaKey||e.ctrlKey)){e.preventDefault();input.focus();input.select()}
    });
    function applyInitial(){
      var params0=new URLSearchParams(location.search);
      var initial=params0.get('q');
      var initialSite=params0.get('site');
      if(initialSite&&filterBox){var btn=filterBox.querySelector('[data-site="'+initialSite.replace(/"/g,'')+'"]');if(btn){btn.click();return}}
      if(initial){input.value=initial;render()}
      else if(initialSite){render()}
    }
    input.disabled=true;
    fetch(INDEX_URL,{cache:'force-cache'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(d){
      index=Array.isArray(d)?d:[];ready=true;input.disabled=false;
      if(document.activeElement!==input&&document.body.contains(input)){/* keep page usable */ }
      applyInitial();
      if(pending&&input.value.trim())render();
    }).catch(function(){
      input.disabled=false;
      out.innerHTML='<div class="empty"><p class="search-hint">'+esc(UI.failed)+' <a href="'+articlesUrl+'">'+esc(UI.browse)+'</a>.</p></div>';
    });
  })();
  </script>`;
}

  return searchView;
}
