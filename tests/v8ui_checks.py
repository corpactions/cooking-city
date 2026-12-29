BROKEN = "() => [...document.images].filter(i => i.getClientRects().length && i.complete && !i.naturalWidth).map(i => i.getAttribute('src'))"
CUT = """() => { const k = document.getElementById('stage').getBoundingClientRect(); return [...document.querySelectorAll('.meet .sheet, .card .sheet, .news, .sheet.top, .sheet.clip, .dock')]
  .filter(e => { const r = e.getBoundingClientRect(); return r.height && (r.top < k.top - 2 || r.bottom > k.bottom + 2 || e.scrollHeight > e.clientHeight + 4); }).map(e => e.className); }"""
