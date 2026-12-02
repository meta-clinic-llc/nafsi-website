export function allEnglishTherapists(document) {
  if (!document.includes('id="therapists-results"') || !document.includes('window.changePage = loadTherapists;')) return document;
  const old = /        let lastUrl = '';[\s\S]*?(?=        function renderTherapists\(data\) \{)/;
  if (!old.test(document)) throw new Error('Archived English directory script changed');
  document = document.replace('const pageSize = window.innerWidth <= 767 ? 10 : 20;', 'const pageSize = 20;');
  document = document.replace(old, `        let inFlight = false;
        let pending = null;
        let latestUrl = '';
        function loadTherapists() {
            selectedState.page = 1;
            const url = buildUrl(1);
            latestUrl = url;
            pending = url;
            $('#therapists-results').css('opacity', '0.5');
            drainTherapists();
        }
        async function drainTherapists() {
            if (inFlight || !pending) return;
            const url = pending;
            pending = null;
            const display = res => {
                if (url !== latestUrl) return;
                renderTherapists(res.data);
                $('#pagination-container').html('');
                $('#therapists-results').css('opacity', '1');
            };
            if (cache[url]) { display(cache[url]); drainTherapists(); return; }
            inFlight = true;
            try {
                let data = [], page = 1, totalPages = 1;
                do {
                    const next = new URL(url, window.location.href);
                    next.searchParams.set('page', String(page));
                    const res = await window.nafsiDirectoryRequest(next.pathname + next.search);
                    if (!Array.isArray(res.data) || !Number.isInteger(res.meta?.totalPages) || res.meta.totalPages < 0 || (res.meta.totalPages === 0 && res.data.length !== 0) || res.meta.totalPages > 100) throw new Error('Invalid directory response');
                    data.push(...res.data);
                    totalPages = res.meta.totalPages;
                    page++;
                } while (url === latestUrl && page <= totalPages);
                if (url === latestUrl) { cache[url] = {data}; display(cache[url]); }
            } catch (_) {
                if (url === latestUrl) $('#therapists-results').html('<p role="status" style="width:100%; text-align:center; padding:50px; color:#999;">Unable to load all therapists. Please retry.</p><button type="button" onclick="window.changePage(1)">Retry</button>').css('opacity','1');
            } finally { inFlight = false; drainTherapists(); }
        }

`);
  return document.replace('        window.changePage = loadTherapists;', '        window.changePage = loadTherapists;\n        loadTherapists();');
}
