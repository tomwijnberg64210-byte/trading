// Everything that talks to Supabase: sign-in, the journal's rows and the screenshots.
// The last copy of the rows is kept on the phone, so the app opens at once and can be read without a connection.
window.cloud = (() => {
  const KINDS = ['trades', 'pnl', 'accounts', 'money', 'settings'], CACHE = 'journal-rows-v1', NEWS = 'journal-news-v1', PAGE = 1000;
  const {url, key} = window.JOURNAL || {};
  const sb = url && key ? supabase.createClient(url, key) : null;
  let uid = '', rows = null, listener = () => {}, writes = 0, running = null;
  const keep = () => { try { localStorage.setItem(CACHE, JSON.stringify({uid, rows})) } catch {} };
  const forget = () => { uid = ''; rows = null; try { localStorage.removeItem(CACHE); localStorage.removeItem(NEWS) } catch {} };
  const tell = () => listener(rows);
  const fail = e => { throw {code: e?.status === 401 || e?.code === 'PGRST301' || e?.code === 'PGRST303' ? 'signed_out' : e?.code === '42P01' || e?.code === 'PGRST205' ? 'no_table' : 'offline', cause: e} };

  async function fetchAll() {
    const got = Object.fromEntries(KINDS.map(k => [k, {}]));
    for (let from = 0; ; from += PAGE) {
      const {data, error, status} = await sb.from('journal').select('kind,id,data').order('kind').order('id').range(from, from + PAGE - 1);
      if (error) fail({...error, status});
      for (const r of data) if (got[r.kind]) got[r.kind][r.id] = r.data;
      if (data.length < PAGE) return got;
    }
  }
  function refresh() {
    return running ||= (async () => {
      for (;;) { // a save that lands during the read makes that read stale, so read again
        const before = writes, who = uid, got = await fetchAll();
        if (who !== uid) return;
        if (before === writes) { rows = got; keep(); return tell() }
      }
    })().finally(() => running = null);
  }
  const doc = (kind, id) => ({
    async set(data) {
      const {error, status} = await sb.from('journal').upsert({user_id: uid, kind, id, data}, {onConflict: 'user_id,kind,id'});
      if (error) fail({...error, status});
      writes++; rows[kind][id] = data; keep(); tell();
    },
    async delete() {
      const {error, status} = await sb.from('journal').delete().match({user_id: uid, kind, id});
      if (error) fail({...error, status});
      writes++; delete rows[kind][id]; keep(); tell();
    }
  });
  const shots = () => sb.storage.from('shots'), path = id => `${uid}/${id}.jpg`;
  return {
    ready: !!sb,
    // 'in' with a checked sign-in, 'cached' when only the copy on the phone can be shown, 'out' when a sign-in is needed
    peek() { try { const c = JSON.parse(localStorage.getItem(CACHE)); if (c?.uid && KINDS.every(k => c.rows?.[k])) { ({uid, rows} = c); return true } } catch {} return false },
    async session() {
      const {data, error} = await sb.auth.getSession(), id = data?.session?.user.id;
      if (id) { if (uid && uid !== id) forget(); uid = id; return 'in' }
      if (uid && rows && (error?.name === 'AuthRetryableFetchError' || !navigator.onLine)) return 'cached';
      forget(); return 'out';
    },
    async signIn(email, password) {
      const {data, error} = await sb.auth.signInWithPassword({email, password});
      if (error) throw error;
      if (uid !== data.user.id) forget();
      uid = data.user.id;
    },
    async signOut() { await sb.auth.signOut({scope: 'local'}).catch(() => {}); forget() },
    // The last briefs, newest first: one in the morning and one before the US open. The app can only read them.
    async news() {
      const read = t => sb.from(t).select('date,data,updated_at').order('date', {ascending: false}).limit(8);
      const [am, pm] = await Promise.all([read('news'), read('news_afternoon')]), error = am.error || pm.error;
      if (error) fail({...error, status: am.error ? am.status : pm.status});
      const data = [...pm.data.map(r => ({...r, slot: 'afternoon'})), ...am.data].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0); // same day: afternoon first
      try { localStorage.setItem(NEWS, JSON.stringify(data)) } catch {}
      return data;
    },
    oldNews() { try { return JSON.parse(localStorage.getItem(NEWS)) } catch { return null } },
    listen(f) { listener = f; if (rows) tell() },
    refresh,
    collection: kind => ({doc: id => doc(kind, id)}),
    newId: () => crypto.randomUUID(),
    shots: {
      async upload(blob) { const id = crypto.randomUUID(), {error} = await shots().upload(path(id), blob, {contentType: 'image/jpeg'}); if (error) fail(error); return {id} },
      async delete(id) { const {error} = await shots().remove([path(id)]); if (error) fail(error) },
      async open(id) { const {data, error} = await shots().download(path(id)); if (error) fail(error); return URL.createObjectURL(data) }
    }
  };
})();
