// Everything that talks to Supabase: sign-in, the journal's rows and the screenshots.
// The last copy of the rows is kept on the phone, so the app opens at once and can be read without a connection.
window.cloud = (() => {
  const KINDS = ['trades', 'pnl', 'accounts', 'money', 'settings'], CACHE = 'journal-rows-v1', NEWS = 'journal-news-v1', PAGE = 1000;
  const {url, key} = window.JOURNAL || {};
  // Opened with a view-only link, '#view=<code>': reads what the link's code opens, without a login, and never touches a login or journal saved on this phone.
  const viewing = location.hash.startsWith('#view='), code = /^#view=([0-9a-f]{48})(?:\/|$)/.exec(location.hash)?.[1];
  const sb = url && key ? supabase.createClient(url, key, viewing ? {auth: {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false}} : {}) : null;
  let uid = '', rows = null, listener = () => {}, writes = 0, running = null;
  const keep = () => { try { localStorage.setItem(CACHE, JSON.stringify({uid, rows})) } catch {} };
  const forget = () => { uid = ''; rows = null; try { localStorage.removeItem(CACHE); localStorage.removeItem(NEWS) } catch {} };
  const tell = () => listener(rows);
  const fail = e => { throw {code: e?.status === 401 || e?.code === 'PGRST301' || e?.code === 'PGRST303' ? 'signed_out' : e?.code === '42P01' || e?.code === 'PGRST205' ? 'no_table' : 'offline', cause: e} };

  const both = (pm, am) => [...pm.map(r => ({...r, slot: 'afternoon'})), ...am].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0); // same day: afternoon first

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
  // Your own view-only link. The database makes the code, and deleting the row switches the link off.
  const link = {
    async get() { const {data, error, status} = await sb.from('share_links').select('code').eq('user_id', uid); if (error) fail({...error, status}); return data[0]?.code || '' },
    async off() { const {error, status} = await sb.from('share_links').delete().match({user_id: uid}); if (error) fail({...error, status}) },
    async make() { const {error, status} = await sb.from('share_links').insert({user_id: uid}); if (error) fail({...error, status}); return link.get() }
  };
  if (viewing) {
    let news = null;
    const no = async () => { throw {code: 'view_only'} };
    return {
      ready: !!sb, viewing, base: 'view=' + (code || '') + '/',
      peek: () => false, session: async () => 'in', signIn: no, signOut: no,
      listen(f) { listener = f },
      refresh() {
        return running ||= (async () => {
          const {data, error} = code ? await sb.rpc('read_share', {link_code: code}) : {data: null};
          if (error) throw {code: 'offline', cause: error};
          if (!data) { rows = news = null; throw {code: 'link_off'} }
          rows = Object.fromEntries(KINDS.map(k => [k, {}]));
          for (const x of data.journal) if (rows[x.kind]) rows[x.kind][x.id] = x.data;
          news = both(data.afternoon, data.news); tell();
        })().finally(() => running = null);
      },
      async news() { if (!news) throw {code: 'offline'}; return news },
      oldNews: () => news,
      collection: () => ({doc: () => ({set: no, delete: no})}),
      newId: () => crypto.randomUUID(),
      shots: {upload: no, delete: no, async open(shot) {
        const r = await fetch(url + '/functions/v1/shared-shot', {method: 'POST', headers: {apikey: key, 'content-type': 'application/json'}, body: JSON.stringify({code, shot})});
        if (!r.ok) throw {code: 'offline'}; return URL.createObjectURL(await r.blob()) }}
    };
  }
  return {
    ready: !!sb, viewing, base: '', link,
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
      const data = both(pm.data, am.data);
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
