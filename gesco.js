// Lecture d'une sauvegarde .gesco dans le navigateur et calcul des totaux d'une boutique.
// Le .gesco : ligne "GESCO-BACKUP-1", ligne JSON (meta), puis base SQLite compressée en gzip.
// Les mêmes requêtes que l'application PC, vérifiées identiques à ses rapports.

export async function gunzip(bytes) {
  const ds = new DecompressionStream('gzip')
  const stream = new Blob([bytes]).stream().pipeThrough(ds)
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

export async function parseGesco(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer)
  const nl1 = bytes.indexOf(10)
  const nl2 = nl1 >= 0 ? bytes.indexOf(10, nl1 + 1) : -1
  if (nl1 < 0 || nl2 < 0) throw new Error('Fichier .gesco invalide (en-tête manquant).')
  const dec = new TextDecoder()
  if (dec.decode(bytes.subarray(0, nl1)) !== 'GESCO-BACKUP-1') {
    throw new Error("Ce fichier n'est pas une sauvegarde GestPro.")
  }
  let meta = {}
  try {
    meta = JSON.parse(dec.decode(bytes.subarray(nl1 + 1, nl2)))
  } catch {
    meta = {}
  }
  const raw = await gunzip(bytes.subarray(nl2 + 1))
  return { meta, raw }
}

// --- aides pour sql.js ---
function q1(db, sql) {
  const r = db.exec(sql)
  if (!r.length) return {}
  const { columns, values } = r[0]
  const o = {}
  columns.forEach((c, i) => (o[c] = values[0] ? values[0][i] : null))
  return o
}
function qAll(db, sql) {
  const r = db.exec(sql)
  if (!r.length) return []
  const { columns, values } = r[0]
  return values.map((v) => {
    const o = {}
    columns.forEach((c, i) => (o[c] = v[i]))
    return o
  })
}
const esc = (s) => String(s).replace(/'/g, "''")

// Calcule les totaux d'une boutique pour la période [du, au] (dates 'AAAA-MM-JJ').
// db : une base sql.js (new SQL.Database(raw)).
export function computeShop(db, du, au) {
  const d = esc(du)
  const a = esc(au)
  let ent = {}
  try {
    const row = q1(db, "SELECT value FROM settings WHERE key='entreprise'")
    ent = row.value ? JSON.parse(row.value) : {}
  } catch {
    ent = {}
  }
  const cb = q1(
    db,
    `SELECT
       COALESCE(SUM(CASE WHEN type='facture' THEN total ELSE -total END),0) AS ca,
       COALESCE(SUM(CASE WHEN type='facture' THEN (total_ht - cout_total) ELSE -(total_ht - cout_total) END),0) AS benefice,
       COALESCE(SUM(CASE WHEN type='facture' THEN 1 ELSE 0 END),0) AS factures
     FROM documents WHERE type IN ('facture','avoir') AND statut!='annule' AND date BETWEEN '${d}' AND '${a}'`
  )
  const recette = q1(db, `SELECT COALESCE(SUM(montant),0) AS r FROM paiements WHERE annule=0 AND date BETWEEN '${d}' AND '${a}'`).r
  const depenses = q1(db, `SELECT COALESCE(-SUM(montant),0) AS x FROM mouvements_tresorerie WHERE annule=0 AND type='decaissement' AND date BETWEEN '${d}' AND '${a}'`).x
  // Valeurs "état actuel" (indépendantes de la période) — protégées pour les anciennes sauvegardes
  const safe = (sql) => { try { return q1(db, sql).s } catch { return 0 } }
  const credits = safe("SELECT COALESCE(SUM(reste),0) AS s FROM dettes WHERE sens='client' AND annule=0")
  const credits_fournisseurs = safe("SELECT COALESCE(SUM(reste),0) AS s FROM dettes WHERE sens='fournisseur' AND annule=0")
  const stock = safe('SELECT COALESCE(SUM(s.quantite * p.prix_achat),0) AS s FROM produits p JOIN stock s ON s.produit_id=p.id WHERE p.actif=1')
  const tresorerie = safe("SELECT COALESCE(SUM(c.solde_initial + COALESCE((SELECT SUM(m.montant) FROM mouvements_tresorerie m WHERE m.compte_id=c.id AND m.annule=0),0)),0) AS s FROM comptes c WHERE c.actif=1")
  const top = qAll(
    db,
    `SELECT COALESCE(p.nom, l.designation) AS nom,
            SUM(CASE d.type WHEN 'avoir' THEN -l.montant ELSE l.montant END) AS montant
     FROM document_lignes l JOIN documents d ON d.id=l.document_id
     LEFT JOIN produits p ON p.id=l.produit_id
     WHERE d.type IN ('facture','avoir') AND d.statut!='annule' AND d.date BETWEEN '${d}' AND '${a}'
     GROUP BY COALESCE(CAST(l.produit_id AS TEXT), l.designation) HAVING montant!=0 ORDER BY montant DESC LIMIT 8`
  )
  const n = (v) => Math.round(Number(v) || 0)
  const tresor = n(tresorerie)
  const stk = n(stock)
  const cred = n(credits)
  const credF = n(credits_fournisseurs)
  return {
    nom: ent.nom || 'Boutique',
    devise: ent.devise || 'FCFA',
    ca: n(cb.ca),
    benefice: n(cb.benefice),
    factures: n(cb.factures),
    recette: n(recette),
    depenses: n(depenses),
    benefice_net: n(cb.benefice) - n(depenses),
    credits: cred,
    credits_fournisseurs: credF,
    stock: stk,
    tresorerie: tresor,
    // Situation nette : ce que vaut la boutique (argent + stock + ce qu'on vous doit - ce que vous devez)
    situation_nette: tresor + stk + cred - credF,
    top: top.map((t) => ({ nom: t.nom, montant: n(t.montant) }))
  }
}

// Bornes de période
export function bornes(periode, date = new Date()) {
  const p = (x) => String(x).padStart(2, '0')
  const y = date.getFullYear()
  if (periode === 'annee') return { du: `${y}-01-01`, au: `${y}-12-31` }
  if (periode === 'tout') return { du: '0000-01-01', au: '9999-12-31' }
  const m = date.getMonth() + 1
  const fin = new Date(y, m, 0).getDate()
  return { du: `${y}-${p(m)}-01`, au: `${y}-${p(m)}-${p(fin)}` }
}
